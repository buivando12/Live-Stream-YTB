import type { Stream, MediaFile, VideoPurpose } from './types';

// QUAN TRỌNG: Thay đổi URL này thành địa chỉ IP của VPS khi triển khai
const API_BASE_URL = 'http://localhost:4000';

interface ApiData {
    streams: Stream[];
    media: MediaFile[];
}

interface RemoveMediaResponse {
    updatedMedia: MediaFile[];
    updatedStreams: Stream[];
}

/**
 * Helper function to make requests to the backend API.
 * Throws an error if the network response is not OK.
 */
async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: response.statusText }));
            throw new Error(errorData.message || `Lỗi máy chủ: ${response.status}`);
        }

        // Handle responses with no content
        if (response.status === 204) {
            return undefined as T;
        }

        return response.json();

    } catch (error) {
        if (error instanceof TypeError) { // Network error
            throw new Error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại backend.');
        }
        throw error; // Re-throw other errors (e.g., from the server)
    }
}


export const api = {
    /**
     * Lấy tất cả dữ liệu stream và media ban đầu từ server.
     */
    getInitialData: (): Promise<ApiData> => {
        return request<ApiData>('/api/data');
    },

    /**
     * Bắt đầu một luồng phát.
     */
    startStream: (streamId: string): Promise<Stream> => {
        return request<Stream>(`/api/streams/${streamId}/start`, { method: 'POST' });
    },

    /**
     * Dừng một luồng phát.
     */
    stopStream: (streamId: string): Promise<Stream> => {
        return request<Stream>(`/api/streams/${streamId}/stop`, { method: 'POST' });
    },
    
    /**
     * Thêm một luồng mới.
     */
    addStream: (name: string): Promise<Stream[]> => {
        return request<Stream[]>('/api/streams', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
        });
    },
    
    /**
     * Xóa một luồng.
     */
    removeStream: (streamId: string): Promise<Stream[]> => {
         return request<Stream[]>(`/api/streams/${streamId}`, { method: 'DELETE' });
    },
    
    /**
     * Cập nhật thông tin của một luồng.
     */
    updateStream: (streamId: string, data: Partial<Omit<Stream, 'id'>>): Promise<Stream> => {
        return request<Stream>(`/api/streams/${streamId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
    },
    
    /**
     * Tải một file media lên server.
     */
    uploadFile: (
        file: File, 
        options: { name: string; type: 'video' | 'audio'; videoPurpose?: VideoPurpose }
    ): Promise<MediaFile[]> => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', options.name || file.name);
        formData.append('type', options.type);
        if (options.type === 'video' && options.videoPurpose) {
            formData.append('videoPurpose', options.videoPurpose);
        }

        return request<MediaFile[]>('/api/media/upload', {
            method: 'POST',
            body: formData,
            // Don't set 'Content-Type' header, browser does it for FormData
        });
    },

    /**
     * Xóa một file media.
     */
    removeMedia: (mediaId: string): Promise<RemoveMediaResponse> => {
         return request<RemoveMediaResponse>(`/api/media/${mediaId}`, { method: 'DELETE' });
    },
    
    /**
     * Đổi tên một file media.
     */
    renameMedia: (mediaId: string, newName: string): Promise<MediaFile[]> => {
        return request<MediaFile[]>(`/api/media/${mediaId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ newName }),
        });
    }
};