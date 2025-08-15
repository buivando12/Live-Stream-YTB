import React, { useState, useEffect, useCallback } from 'react';
import type { Stream, MediaFile, NotificationMessage } from './types';
import { api } from './services/api';
import Header from './components/Header';
import Notification from './components/Notification';
import StreamsDashboard from './components/StreamsDashboard';
import FileManager from './components/FileManager';
import { Spinner } from './components/icons/Spinner';

type View = 'streams' | 'media';

const App: React.FC = () => {
    const [streams, setStreams] = useState<Stream[]>([]);
    const [media, setMedia] = useState<MediaFile[]>([]);
    const [view, setView] = useState<View>('streams');
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [notification, setNotification] = useState<NotificationMessage | null>(null);

    const showNotification = (message: string, type: 'success' | 'error') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 5000);
    };

    const loadInitialData = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await api.getInitialData();
            setStreams(data.streams);
            setMedia(data.media);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Lỗi không xác định.';
            showNotification(`Lỗi khi tải dữ liệu: ${errorMessage}`, 'error');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadInitialData();
    }, [loadInitialData]);

    // --- Data Mutation Handlers ---

    const handleUpdateStream = (streamId: string, data: Partial<Omit<Stream, 'id'>>) => {
        // Optimistic update
        setStreams(prev => prev.map(s => s.id === streamId ? { ...s, ...data } : s));
        
        // Sync with server
        api.updateStream(streamId, data).catch(() => {
            showNotification('Lỗi đồng bộ với server.', 'error');
            loadInitialData(); // Re-fetch to get the true state
        });
    };

    const handleAddStream = async () => {
        const newStreamName = `Luồng ${streams.length + 1}`;
        try {
            const newStreams = await api.addStream(newStreamName);
            setStreams(newStreams);
            showNotification(`Đã tạo ${newStreamName}`, 'success');
        } catch (error) {
            showNotification('Lỗi khi tạo luồng mới.', 'error');
        }
    };
    
    const handleRemoveStream = async (streamId: string) => {
        const stream = streams.find(s => s.id === streamId);
        if (stream && stream.status === 'LIVE') {
            showNotification('Không thể xóa một luồng đang phát. Vui lòng dừng luồng trước.', 'error');
            return Promise.reject(new Error("Stream is live"));
        }

        try {
            const updatedStreams = await api.removeStream(streamId);
            setStreams(updatedStreams);
            showNotification('Đã xóa luồng.', 'success');
        } catch(e) {
             showNotification('Lỗi khi xóa luồng.', 'error');
             throw e;
        }
    };
    
    const handleUploadsComplete = (updatedMedia: MediaFile[]) => {
        setMedia(updatedMedia);
        showNotification('Tải lên hoàn tất và thư viện đã được cập nhật.', 'success');
    };

    const handleRemoveMedia = async (mediaId: string) => {
        try {
            const { updatedMedia, updatedStreams } = await api.removeMedia(mediaId);
            setMedia(updatedMedia);
            setStreams(updatedStreams);
            showNotification('Đã xóa file và cập nhật các luồng.', 'success');
        } catch (error) {
            showNotification(`Lỗi khi xóa file.`, 'error');
            throw error;
        }
    };

    const handleRenameMedia = async (mediaId: string, newName: string) => {
        const newMediaList = await api.renameMedia(mediaId, newName);
        setMedia(newMediaList);
    };


    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-screen text-white bg-gray-900">
                <Spinner />
                <p className="mt-4 text-lg">Đang tải bảng điều khiển...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col">
            <Header 
                currentView={view} 
                setView={setView}
            />
            <main className="flex-grow p-4 sm:p-6 lg:p-8">
                {view === 'streams' ? (
                    <StreamsDashboard 
                        streams={streams}
                        allMedia={media}
                        onAddStream={handleAddStream}
                        onRemoveStream={handleRemoveStream}
                        onUpdateStream={handleUpdateStream}
                        showNotification={showNotification}
                    />
                ) : (
                    <FileManager 
                        media={media}
                        onUploadsComplete={handleUploadsComplete}
                        onRemoveMedia={handleRemoveMedia}
                        onRenameMedia={handleRenameMedia}
                        showNotification={showNotification}
                    />
                )}
            </main>

            {notification && (
                <Notification
                    message={notification.message}
                    type={notification.type}
                    onClose={() => setNotification(null)}
                />
            )}
        </div>
    );
};

export default App;