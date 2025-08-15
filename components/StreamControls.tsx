import React from 'react';
import type { Stream, MediaFile } from '../types';
import { PlayIcon } from './icons/PlayIcon';
import { StopIcon } from './icons/StopIcon';
import { Spinner } from './icons/Spinner';

interface StreamControlsProps {
    stream: Stream;
    allMedia: MediaFile[];
    onRtmpUrlChange: (url: string) => void;
    onStreamKeyChange: (key: string) => void;
}

const StatusIndicator: React.FC<{ status: Stream['status'] }> = ({ status }) => {
    const statusConfig = {
        LIVE: { text: 'ĐANG PHÁT', color: 'bg-green-500', textColor: 'text-green-300' },
        OFFLINE: { text: 'NGOẠI TUYẾN', color: 'bg-red-500', textColor: 'text-red-300' },
        LOADING: { text: 'ĐANG TẢI...', color: 'bg-yellow-500', textColor: 'text-yellow-300' },
        ERROR: { text: 'LỖI', color: 'bg-gray-700', textColor: 'text-gray-400' },
    };
    const { text, color, textColor } = statusConfig[status];
    const isLive = status === 'LIVE';

    return (
        <div className="flex items-center space-x-2">
            <span className={`relative flex h-3 w-3`}>
                {isLive && <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${color} opacity-75`}></span>}
                <span className={`relative inline-flex rounded-full h-3 w-3 ${color}`}></span>
            </span>
            <span className={`font-semibold text-xs ${textColor}`}>{text}</span>
        </div>
    );
};


const StreamControls: React.FC<StreamControlsProps> = ({
    stream, allMedia, onRtmpUrlChange, onStreamKeyChange
}) => {
    const { rtmpUrl, streamKey, streamMode, currentVideoId, currentAudioId } = stream;
    
    const currentVideo = allMedia.find(m => m.id === currentVideoId);
    const currentAudio = allMedia.find(m => m.id === currentAudioId);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Control Panel */}
            <div className="lg:col-span-2 bg-gray-800/50 p-4 rounded-lg">
                <h3 className="text-lg font-bold mb-3">Cài đặt luồng</h3>
                <div className="space-y-4">
                    <div>
                        <label htmlFor={`rtmpUrl-${stream.id}`} className="block text-sm font-medium text-gray-400 mb-1">URL RTMP</label>
                        <input
                            type="text"
                            id={`rtmpUrl-${stream.id}`}
                            value={rtmpUrl}
                            onChange={(e) => onRtmpUrlChange(e.target.value)}
                            placeholder="rtmp://a.rtmp.youtube.com/live2"
                            className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
                        />
                    </div>
                    <div>
                        <label htmlFor={`streamKey-${stream.id}`} className="block text-sm font-medium text-gray-400 mb-1">Khóa luồng (Stream Key)</label>
                        <input
                            type="password"
                            id={`streamKey-${stream.id}`}
                            value={streamKey}
                            onChange={(e) => onStreamKeyChange(e.target.value)}
                            placeholder="••••••••••••••••••••"
                            className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
                        />
                    </div>
                </div>
            </div>
            {/* Status Panel */}
            <div className="bg-gray-800/50 p-4 rounded-lg flex flex-col justify-between">
                <div>
                    <h3 className="text-lg font-bold mb-3">Thông tin</h3>
                    <div className="space-y-2 text-sm">
                        <div className="pl-2">
                             {streamMode === 'audio_with_bg' ? (
                                <>
                                    <p className="text-gray-400 truncate">
                                        <span className="font-medium text-gray-200">Video Nền:</span> {currentVideo ? currentVideo.name : 'Không có'}
                                    </p>
                                    <p className="text-gray-400 truncate">
                                        <span className="font-medium text-gray-200">Audio:</span> {currentAudio ? currentAudio.name : 'Không có'}
                                    </p>
                                </>
                             ) : (
                                <p className="text-gray-400 truncate">
                                    <span className="font-medium text-gray-200">Video:</span> {currentVideo ? currentVideo.name : 'Không có'}
                                </p>
                             )}
                        </div>
                    </div>
                </div>
                 <div className="mt-3 text-xs text-gray-500">
                    <p>Hệ thống sẽ tự động chuyển bài khi hết file theo cài đặt lặp lại.</p>
                </div>
            </div>
        </div>
    );
};

export default StreamControls;
export { StatusIndicator };