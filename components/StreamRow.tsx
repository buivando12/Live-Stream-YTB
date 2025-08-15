import React, { useState } from 'react';
import type { Stream, MediaFile, StreamMode, VideoPurpose } from '../types';
import { api } from '../services/api';
import StreamControls, { StatusIndicator } from './StreamControls';
import PlaylistManager from './PlaylistManager';
import MediaPickerModal from './MediaPickerModal';
import ToggleSwitch from './ToggleSwitch';
import { TrashIcon } from './icons/TrashIcon';
import { PlayIcon } from './icons/PlayIcon';
import { StopIcon } from './icons/StopIcon';
import { Spinner } from './icons/Spinner';
import { VideoIcon } from './icons/VideoIcon';
import { EditIcon } from './icons/EditIcon';
import ConfirmModal from './ConfirmModal';

interface StreamRowProps {
    stream: Stream;
    allMedia: MediaFile[];
    onUpdateStream: (streamId: string, data: Partial<Omit<Stream, 'id'>>) => void;
    onRemoveStream: (streamId: string) => Promise<void>;
    showNotification: (message: string, type: 'success' | 'error') => void;
}

const StreamRow: React.FC<StreamRowProps> = ({ stream, allMedia, onUpdateStream, onRemoveStream, showNotification }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [actionState, setActionState] = useState<'start' | 'stop' | 'delete' | null>(null);
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const [pickerConfig, setPickerConfig] = useState<{ type: 'video' | 'audio', mode: 'single' | 'multiple', purpose?: VideoPurpose}>({type: 'video', mode: 'multiple', purpose: 'playlist'});
    const [isEditingName, setIsEditingName] = useState(false);
    const [draftName, setDraftName] = useState(stream.name);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

    const handleFieldChange = (field: keyof Omit<Stream, 'id'>, value: any) => {
        onUpdateStream(stream.id, { [field]: value });
    };

    const handleSaveName = () => {
        if (draftName.trim() && draftName.trim() !== stream.name) {
            handleFieldChange('name', draftName.trim());
        }
        setIsEditingName(false);
    };

    const handleStart = async () => {
        if (!stream.rtmpUrl || !stream.streamKey || stream.streamKey.length < 5) {
            showNotification('Vui lòng nhập URL RTMP và một Khóa luồng hợp lệ.', 'error');
            return;
        }
        setActionState('start');
        onUpdateStream(stream.id, { status: 'LOADING' });
        try {
            const updatedStream = await api.startStream(stream.id);
            onUpdateStream(stream.id, updatedStream);
            showNotification(`Luồng "${stream.name}" đã bắt đầu!`, 'success');
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Lỗi không xác định.';
            showNotification(`Lỗi khi bắt đầu luồng: ${errorMessage}`, 'error');
            onUpdateStream(stream.id, { status: 'ERROR' });
        } finally {
            setActionState(null);
        }
    };
    
    const handleStop = async () => {
        setActionState('stop');
        onUpdateStream(stream.id, { status: 'LOADING' });
        try {
            const updatedStream = await api.stopStream(stream.id);
            onUpdateStream(stream.id, updatedStream);
            showNotification(`Luồng "${stream.name}" đã dừng.`, 'success');
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Lỗi không xác định.';
            showNotification(`Lỗi khi dừng luồng: ${errorMessage}`, 'error');
            onUpdateStream(stream.id, { status: 'ERROR' });
        } finally {
            setActionState(null);
        }
    };
    
    const handleDeleteStreamClick = () => {
        if (stream.status === 'LIVE') {
            showNotification('Không thể xóa một luồng đang phát. Vui lòng dừng luồng trước.', 'error');
            return;
        }
        setIsConfirmDeleteOpen(true);
    };

    const confirmDeleteStream = async () => {
        setActionState('delete');
        try {
            await onRemoveStream(stream.id);
            // Notification is shown in App.tsx. Closing modal is handled by finally.
        } catch (error) {
            // Error notification is shown in App.tsx or already handled by onRemoveStream
        } finally {
            setActionState(null);
            setIsConfirmDeleteOpen(false);
        }
    };


    const handleOpenMediaPicker = (type: 'video' | 'audio', mode: 'single' | 'multiple' = 'multiple', purpose?: VideoPurpose) => {
        setPickerConfig({ type, mode, purpose });
        setIsPickerOpen(true);
    };

    const handlePlaylistUpdate = (selectedIds: string[]) => {
        setIsPickerOpen(false);
        
        if (pickerConfig.mode === 'single' && pickerConfig.purpose === 'background') {
            handleFieldChange('backgroundVideoId', selectedIds[0] || null);
        } else {
            const playlistKey = pickerConfig.type === 'video' ? 'videoPlaylist' : 'audioPlaylist';
            handleFieldChange(playlistKey, selectedIds);
        }
        showNotification('Cập nhật danh sách phát thành công.', 'success');
    };
    
    const handleRemoveFromPlaylist = (mediaId: string, type: 'video' | 'audio') => {
        const playlistKey = type === 'video' ? 'videoPlaylist' : 'audioPlaylist';
        const newPlaylist = stream[playlistKey].filter(id => id !== mediaId);
        handleFieldChange(playlistKey, newPlaylist);
        showNotification('Đã xóa khỏi danh sách phát.', 'success');
    };

    const videoPlaylist = stream.videoPlaylist.map(id => allMedia.find(m => m.id === id)).filter(Boolean) as MediaFile[];
    const audioPlaylist = stream.audioPlaylist.map(id => allMedia.find(m => m.id === id)).filter(Boolean) as MediaFile[];
    const backgroundVideo = allMedia.find(m => m.id === stream.backgroundVideoId);

    const isLive = stream.status === 'LIVE';
    const isLoading = stream.status === 'LOADING' || actionState === 'start' || actionState === 'stop';
    const isDeleting = actionState === 'delete';
    const modeButtonClasses = "px-4 py-1.5 text-sm font-medium rounded-md transition-colors w-full";
    const activeModeClasses = "bg-blue-600 text-white";
    const inactiveModeClasses = "bg-gray-700 hover:bg-gray-600 text-gray-300";

    return (
        <div className="bg-gray-800 rounded-lg shadow-md transition-all">
            <div className="flex items-center p-4">
                <div className="flex-1 flex items-center min-w-0">
                    <StatusIndicator status={stream.status} />
                    <div className="ml-4 min-w-0">
                        {isEditingName ? (
                            <input
                                type="text"
                                value={draftName}
                                onChange={(e) => setDraftName(e.target.value)}
                                onBlur={handleSaveName}
                                onKeyDown={(e) => {if (e.key === 'Enter') handleSaveName(); if (e.key === 'Escape') setIsEditingName(false);}}
                                className="bg-gray-700 border border-gray-600 rounded-md px-2 py-1 text-lg font-bold w-full"
                                autoFocus
                            />
                        ) : (
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-bold truncate" title={stream.name}>{stream.name}</h2>
                                <button onClick={() => setIsEditingName(true)} className="text-gray-400 hover:text-white flex-shrink-0" title="Đổi tên luồng">
                                    <EditIcon />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0">
                    <button
                        onClick={isLive ? handleStop : handleStart}
                        disabled={isLoading || isDeleting}
                        className={`w-28 inline-flex items-center justify-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md shadow-sm text-white ${isLive ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'} focus:outline-none focus:ring-2 focus:ring-offset-2 ${isLive ? 'focus:ring-red-500' : 'focus:ring-green-500'} focus:ring-offset-gray-800 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors`}
                    >
                        {isLoading ? <Spinner/> : (isLive ? <StopIcon/> : <PlayIcon/>)}
                        <span className="ml-2">{isLoading ? '...' : (isLive ? 'Dừng' : 'Bắt đầu')}</span>
                    </button>
                    <button onClick={() => setIsExpanded(!isExpanded)} className="p-2 text-gray-400 hover:bg-gray-700 rounded-md">
                         <svg className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </button>
                    <button 
                        onClick={handleDeleteStreamClick}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-gray-700 rounded-md disabled:text-gray-600 disabled:cursor-not-allowed"
                        disabled={isLive || isLoading || isDeleting}
                        title="Xóa luồng"
                    >
                        {isDeleting ? <Spinner /> : <TrashIcon />}
                    </button>
                </div>
            </div>

            {isExpanded && (
                <div className="p-4 border-t border-gray-700/50 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Chế độ phát</label>
                            <div className="flex items-center space-x-2 bg-gray-900/50 p-1 rounded-lg">
                                <button onClick={() => handleFieldChange('streamMode', 'video_only')} className={`${modeButtonClasses} ${stream.streamMode === 'video_only' ? activeModeClasses : inactiveModeClasses}`}>Chỉ phát Video</button>
                                <button onClick={() => handleFieldChange('streamMode', 'audio_with_bg')} className={`${modeButtonClasses} ${stream.streamMode === 'audio_with_bg' ? activeModeClasses : inactiveModeClasses}`}>Audio + Video Nền</button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Tùy chọn lặp</label>
                             <div className="flex items-center space-x-3 p-2 bg-gray-900/50 rounded-lg h-[40px]">
                                <ToggleSwitch checked={stream.loop} onChange={(val) => handleFieldChange('loop', val)} disabled={isLoading} />
                                <span className="text-sm text-gray-300">{stream.loop ? 'Lặp lại vô hạn' : 'Phát hết rồi dừng'}</span>
                            </div>
                        </div>
                    </div>
                    
                    <StreamControls
                        stream={stream}
                        allMedia={allMedia}
                        onRtmpUrlChange={(value) => handleFieldChange('rtmpUrl', value)}
                        onStreamKeyChange={(value) => handleFieldChange('streamKey', value)}
                    />

                    {stream.streamMode === 'video_only' && (
                        <PlaylistManager
                            visibleLists={['video']}
                            videoPlaylist={videoPlaylist}
                            audioPlaylist={audioPlaylist}
                            onAddMedia={() => handleOpenMediaPicker('video', 'multiple', 'playlist')}
                            onRemoveFromPlaylist={handleRemoveFromPlaylist}
                            isLoading={isLoading}
                        />
                    )}
                    {stream.streamMode === 'audio_with_bg' && (
                        <div className="space-y-4">
                            <div className="bg-gray-800/50 p-4 rounded-lg">
                                <div className="flex justify-between items-center mb-2">
                                     <h3 className="text-lg font-bold flex items-center"><VideoIcon /><span className="ml-2">Video Nền</span></h3>
                                     <button onClick={() => handleOpenMediaPicker('video', 'single', 'background')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded-md inline-flex items-center text-sm disabled:bg-gray-500 transition-colors" disabled={isLoading}>
                                        Chọn video khác
                                    </button>
                                </div>
                                {backgroundVideo ? (
                                    <div className="bg-gray-700/70 p-2 rounded-md">
                                        <p className="truncate text-sm" title={backgroundVideo.name}>{backgroundVideo.name}</p>
                                    </div>
                                ) : (
                                    <p className="text-gray-500 text-center py-4 text-sm">Chưa có video nền nào được chọn.</p>
                                )}
                            </div>
                            <PlaylistManager
                                visibleLists={['audio']}
                                videoPlaylist={videoPlaylist}
                                audioPlaylist={audioPlaylist}
                                onAddMedia={(type) => handleOpenMediaPicker(type, 'multiple')}
                                onRemoveFromPlaylist={handleRemoveFromPlaylist}
                                isLoading={isLoading}
                            />
                        </div>
                    )}
                     <div className="text-xs text-gray-500 text-center pt-2">
                        <p><span className="font-bold">Lưu ý:</span> Khi bạn nhấn "Bắt đầu", một lệnh sẽ được gửi tới server VPS để thực thi FFmpeg và bắt đầu luồng phát thực sự.</p>
                    </div>
                </div>
            )}

            {isPickerOpen && (
                <MediaPickerModal
                    mediaType={pickerConfig.type}
                    allMedia={allMedia}
                    existingPlaylistIds={
                        pickerConfig.mode === 'single' ? (stream.backgroundVideoId ? [stream.backgroundVideoId] : [])
                        : (pickerConfig.type === 'video' ? stream.videoPlaylist : stream.audioPlaylist)
                    }
                    selectionMode={pickerConfig.mode}
                    videoPurpose={pickerConfig.purpose}
                    onClose={() => setIsPickerOpen(false)}
                    onSave={handlePlaylistUpdate}
                />
            )}

            <ConfirmModal
                isOpen={isConfirmDeleteOpen}
                title="Xác nhận Xóa Luồng"
                message={`Bạn có chắc chắn muốn xóa vĩnh viễn luồng "${stream.name}"? Hành động này không thể hoàn tác.`}
                onCancel={() => setIsConfirmDeleteOpen(false)}
                onConfirm={confirmDeleteStream}
                isConfirming={actionState === 'delete'}
            />
        </div>
    );
};

export default StreamRow;
