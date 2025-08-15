import React from 'react';
import type { MediaFile } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { YoutubeIcon } from './icons/YoutubeIcon';
import { VideoIcon } from './icons/VideoIcon';

interface PlaylistManagerProps {
    videoPlaylist: MediaFile[];
    audioPlaylist: MediaFile[];
    onAddMedia: (type: 'video' | 'audio') => void;
    onRemoveFromPlaylist: (mediaId: string, type: 'video' | 'audio') => void;
    isLoading: boolean;
    visibleLists: ('video' | 'audio')[];
}

const PlaylistManager: React.FC<PlaylistManagerProps> = ({
    videoPlaylist, audioPlaylist, onAddMedia, onRemoveFromPlaylist, isLoading, visibleLists
}) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Video Playlist */}
            {visibleLists.includes('video') && (
                <div className="bg-gray-800/50 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-lg font-bold flex items-center"><VideoIcon /><span className="ml-2">DS Video</span></h3>
                        <button onClick={() => onAddMedia('video')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded-md inline-flex items-center text-sm disabled:bg-gray-500 transition-colors" disabled={isLoading}>
                            <PlusIcon /> <span className="ml-1 hidden sm:inline">Thêm</span>
                        </button>
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {videoPlaylist.map(video => (
                            <div key={video.id} className="bg-gray-700/70 p-2 rounded-md flex items-center justify-between">
                                <p className="truncate text-sm" title={video.name}>{video.name}</p>
                                <button onClick={() => onRemoveFromPlaylist(video.id, 'video')} className="text-gray-400 hover:text-red-500 disabled:text-gray-600 flex-shrink-0 ml-2" disabled={isLoading}>
                                    <TrashIcon />
                                </button>
                            </div>
                        ))}
                        {videoPlaylist.length === 0 && <p className="text-gray-500 text-center py-4 text-sm">Chưa có video.</p>}
                    </div>
                </div>
            )}

            {/* Audio Playlist */}
            {visibleLists.includes('audio') && (
                 <div className="bg-gray-800/50 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-lg font-bold flex items-center"><YoutubeIcon /><span className="ml-2">DS Audio</span></h3>
                        <button onClick={() => onAddMedia('audio')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded-md inline-flex items-center text-sm disabled:bg-gray-500 transition-colors" disabled={isLoading}>
                             <PlusIcon /> <span className="ml-1 hidden sm:inline">Thêm</span>
                        </button>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {audioPlaylist.map(audio => (
                            <div key={audio.id} className="bg-gray-700/70 p-2 rounded-md flex items-center justify-between gap-2">
                                <p className="flex-grow truncate text-sm" title={audio.name}>{audio.name}</p>
                                <button onClick={() => onRemoveFromPlaylist(audio.id, 'audio')} className="text-gray-400 hover:text-red-500 disabled:text-gray-600 flex-shrink-0 ml-2" disabled={isLoading}>
                                    <TrashIcon />
                                </button>
                            </div>
                        ))}
                        {audioPlaylist.length === 0 && <p className="text-gray-500 text-center py-4 text-sm">Chưa có audio.</p>}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PlaylistManager;