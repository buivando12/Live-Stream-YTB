import React from 'react';
import type { Stream, MediaFile } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import StreamRow from './StreamRow';

interface StreamsDashboardProps {
    streams: Stream[];
    allMedia: MediaFile[];
    onAddStream: () => void;
    onRemoveStream: (streamId: string) => Promise<void>;
    onUpdateStream: (streamId: string, data: Partial<Omit<Stream, 'id'>>) => void;
    showNotification: (message: string, type: 'success' | 'error') => void;
}

const StreamsDashboard: React.FC<StreamsDashboardProps> = ({ streams, allMedia, onAddStream, onRemoveStream, onUpdateStream, showNotification }) => {
    
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">Bảng điều khiển Stream</h1>
                <button 
                    onClick={onAddStream}
                    className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 focus:ring-offset-gray-900"
                >
                    <PlusIcon />
                    <span className="ml-2">Tạo luồng mới</span>
                </button>
            </div>
            <div className="space-y-4">
                {streams.length > 0 ? (
                    streams.map(stream => (
                        <StreamRow
                            key={stream.id}
                            stream={stream}
                            allMedia={allMedia}
                            onUpdateStream={onUpdateStream}
                            onRemoveStream={onRemoveStream}
                            showNotification={showNotification}
                        />
                    ))
                ) : (
                    <div className="text-center py-16 px-6 bg-gray-800 rounded-lg">
                        <h2 className="text-2xl font-semibold text-gray-300">Chào mừng bạn!</h2>
                        <p className="text-gray-500 mt-2">Chưa có luồng nào được tạo.</p>
                        <p className="text-gray-500">Hãy bắt đầu bằng cách nhấn nút "Tạo luồng mới" ở trên.</p>
                    </div>
                )}
            </div>
        </div>
    )
}

export default StreamsDashboard;