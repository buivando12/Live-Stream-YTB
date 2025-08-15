import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { MediaFile, VideoPurpose } from '../types';
import { api } from '../services/api';
import { TrashIcon } from './icons/TrashIcon';
import { YoutubeIcon } from './icons/YoutubeIcon';
import { VideoIcon } from './icons/VideoIcon';
import { Spinner } from './icons/Spinner';
import { EditIcon } from './icons/EditIcon';
import { UploadIcon } from './icons/UploadIcon';
import ConfirmModal from './ConfirmModal';

interface FileManagerProps {
    media: MediaFile[];
    onUploadsComplete: (updatedMedia: MediaFile[]) => void;
    onRemoveMedia: (mediaId: string) => Promise<void>;
    onRenameMedia: (mediaId: string, newName: string) => Promise<void>;
    showNotification: (message: string, type: 'success' | 'error') => void;
}

// --- Upload Queue Types ---
interface QueueFile {
    id: string;
    file: File;
    status: 'pending' | 'uploading' | 'success' | 'error';
    error?: string;
    // Metadata for upload
    displayName: string;
    type: 'video' | 'audio';
    videoPurpose: VideoPurpose;
}

const FileManager: React.FC<FileManagerProps> = ({ media, onUploadsComplete, onRemoveMedia, onRenameMedia, showNotification }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [queue, setQueue] = useState<QueueFile[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    
    // Media List State
    const [actionState, setActionState] = useState<{ type: 'rename' | 'delete', id?: string } | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState('');
    const [confirmState, setConfirmState] = useState<{isOpen: boolean, mediaId: string | null}>({isOpen: false, mediaId: null});
    const fileInputRef = useRef<HTMLInputElement>(null);

    // --- File Upload Logic ---

    const handleFilesSelected = (files: FileList | null) => {
        if (!files) return;
        const newQueueFiles: QueueFile[] = Array.from(files).map(file => {
            const fileType = file.type.startsWith('video') ? 'video' : 'audio';
            return {
                id: `${file.name}-${file.lastModified}`,
                file,
                status: 'pending',
                displayName: file.name.replace(/\.[^/.]+$/, ""), // remove extension
                type: fileType,
                videoPurpose: 'playlist', // Default for new videos
            };
        });
        setQueue(prev => [...prev, ...newQueueFiles]);
    };

    const updateQueueItem = (id: string, updates: Partial<QueueFile>) => {
        setQueue(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
    };

    const processQueue = useCallback(async () => {
        if (isUploading || queue.length === 0) return;

        const nextFile = queue.find(f => f.status === 'pending');
        if (!nextFile) {
            // All done or have errors, check if any succeeded
            if (queue.some(f => f.status === 'success')) {
                // We don't call onUploadsComplete here because it's called after each success
            }
            setIsUploading(false);
            return;
        }

        setIsUploading(true);
        updateQueueItem(nextFile.id, { status: 'uploading' });

        try {
            const updatedMedia = await api.uploadFile(nextFile.file, {
                name: nextFile.displayName,
                type: nextFile.type,
                videoPurpose: nextFile.videoPurpose,
            });
            updateQueueItem(nextFile.id, { status: 'success' });
            onUploadsComplete(updatedMedia); // Refresh list after each success
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Lỗi không xác định';
            updateQueueItem(nextFile.id, { status: 'error', error: errorMessage });
            showNotification(`Lỗi khi tải lên ${nextFile.file.name}: ${errorMessage}`, 'error');
        } finally {
            setIsUploading(false); // Allow next item to be processed
        }
    }, [queue, isUploading, showNotification, onUploadsComplete]);

    useEffect(() => {
        processQueue();
    }, [queue, isUploading, processQueue]);


    // --- Drag and Drop Handlers ---
    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        handleFilesSelected(e.dataTransfer.files);
    };

    // --- Media List Logic ---
    const handleRemoveClick = (mediaId: string) => {
        setConfirmState({ isOpen: true, mediaId });
    };

    const confirmRemove = async () => {
        if (!confirmState.mediaId) return;
        setActionState({ type: 'delete', id: confirmState.mediaId });
        try {
            await onRemoveMedia(confirmState.mediaId);
        } finally {
            setActionState(null);
            setConfirmState({ isOpen: false, mediaId: null });
        }
    };
    
    const handleRename = (mediaItem: MediaFile) => {
        setEditingId(mediaItem.id);
        setEditingName(mediaItem.name);
    };

    const handleSaveRename = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!editingId || !editingName.trim()) {
            setEditingId(null);
            return;
        };
        setActionState({ type: 'rename', id: editingId });
        try {
            await onRenameMedia(editingId, editingName);
            showNotification('Đã đổi tên file.', 'success');
        } catch (error) {
            showNotification('Lỗi khi đổi tên file.', 'error');
        } finally {
            setActionState(null);
            setEditingId(null);
            setEditingName('');
        }
    };
    
    // --- Render Functions ---

    const renderMediaList = (list: MediaFile[], title: string, icon: React.ReactNode) => (
        <div>
            <h3 className="text-xl font-bold flex items-center gap-2 mb-4">{icon} {title}</h3>
            {list.length === 0 ? (
                <p className="text-gray-500 text-center py-8 bg-gray-900/50 rounded-lg">Chưa có file nào trong mục này.</p>
            ) : (
                <div className="space-y-3">
                    {list.map(item => {
                        const isRenaming = actionState?.type === 'rename' && actionState?.id === item.id;
                        const isDeleting = actionState?.type === 'delete' && actionState?.id === item.id;
                        const isBusy = !!actionState && actionState?.id !== item.id;

                        return (
                            <div key={item.id} className="bg-gray-700 p-3 rounded-md flex items-center gap-4">
                                <div className="flex-grow min-w-0">
                                    {editingId === item.id ? (
                                        <form onSubmit={handleSaveRename}>
                                            <input type="text" value={editingName} onChange={(e) => setEditingName(e.target.value)} className="bg-gray-600 border border-gray-500 rounded-md px-2 py-1 text-sm w-full" autoFocus onBlur={() => handleSaveRename()} disabled={isRenaming} />
                                        </form>
                                    ) : (
                                        <p className="font-semibold truncate" title={item.name}>{item.name}</p>
                                    )}
                                    <p className="text-xs text-gray-400 truncate" title={item.sourceUrl}>
                                        {item.sourceUrl.split('/').pop()} &bull; {item.size}
                                    </p>
                                </div>
                                <div className="flex gap-2 flex-shrink-0">
                                    <button onClick={() => handleRename(item)} className="text-gray-400 hover:text-blue-400 disabled:text-gray-600 disabled:cursor-not-allowed" disabled={isBusy || isDeleting || isRenaming}>{isRenaming ? <Spinner /> : <EditIcon />}</button>
                                    <button onClick={() => handleRemoveClick(item.id)} className="text-gray-400 hover:text-red-500 disabled:text-gray-600 disabled:cursor-not-allowed" disabled={isBusy || isDeleting || isRenaming}>{isDeleting ? <Spinner /> : <TrashIcon />}</button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    );

    const renderQueue = () => (
        <div className="space-y-3 mt-4">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Hàng đợi tải lên ({queue.filter(f => f.status !== 'success').length})</h3>
                <button onClick={() => setQueue([])} className="text-sm text-gray-400 hover:text-red-400">&times; Xóa tất cả</button>
            </div>
            {queue.map(item => (
                <div key={item.id} className={`p-3 rounded-md transition-colors ${item.status === 'success' ? 'bg-green-900/50' : 'bg-gray-700'}`}>
                    <div className="flex items-center gap-4">
                         <div className="flex-shrink-0">
                            {item.status === 'pending' && <div className="w-6 h-6 rounded-full bg-gray-500" title="Đang chờ"></div>}
                            {item.status === 'uploading' && <Spinner />}
                            {item.status === 'success' && <div className="w-6 h-6 text-green-400" title="Thành công">✓</div>}
                            {item.status === 'error' && <div className="w-6 h-6 text-red-400 font-bold" title={item.error}>!</div>}
                        </div>
                        <div className="flex-grow min-w-0">
                            <input
                                type="text"
                                value={item.displayName}
                                onChange={(e) => updateQueueItem(item.id, { displayName: e.target.value })}
                                className="bg-transparent font-semibold w-full border-b border-gray-600 focus:border-blue-500 outline-none pb-1"
                                disabled={item.status !== 'pending'}
                            />
                            <p className="text-xs text-gray-400 truncate">{item.file.name}</p>
                        </div>
                    </div>
                    {item.type === 'video' && item.status === 'pending' && (
                        <div className="mt-2 pl-10">
                            <span className="text-sm font-medium text-gray-300">Mục đích:</span>
                            <div className="mt-1 flex items-center gap-4">
                                <label className="flex items-center text-sm cursor-pointer"><input type="radio" value="playlist" name={`purpose-${item.id}`} checked={item.videoPurpose === 'playlist'} onChange={() => updateQueueItem(item.id, { videoPurpose: 'playlist' })} className="h-4 w-4 mr-2 bg-gray-600 border-gray-500 text-blue-500 focus:ring-blue-500" /> Video Playlist</label>
                                <label className="flex items-center text-sm cursor-pointer"><input type="radio" value="background" name={`purpose-${item.id}`} checked={item.videoPurpose === 'background'} onChange={() => updateQueueItem(item.id, { videoPurpose: 'background' })} className="h-4 w-4 mr-2 bg-gray-600 border-gray-500 text-blue-500 focus:ring-blue-500" /> Video Nền</label>
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
    
    const videoPlaylistFiles = media.filter(m => m.type === 'video' && m.videoPurpose === 'playlist');
    const backgroundVideoFiles = media.filter(m => m.type === 'video' && m.videoPurpose === 'background');
    const audioFiles = media.filter(m => m.type === 'audio');

    return (
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Uploader and Queue */}
            <div className="lg:col-span-1">
                <div className="bg-gray-800 p-6 rounded-xl shadow-lg sticky top-8">
                     <h2 className="text-2xl font-bold mb-4">Quản lý Media</h2>
                     <div
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${isDragging ? 'border-blue-500 bg-gray-700/50' : 'border-gray-600 hover:border-gray-500'}`}
                     >
                        <input type="file" multiple ref={fileInputRef} onChange={e => handleFilesSelected(e.target.files)} className="hidden" accept="video/*,audio/*" />
                        <UploadIcon />
                        <p className="mt-2 font-semibold">Kéo & Thả file vào đây</p>
                        <p className="text-sm text-gray-400">hoặc nhấn để chọn file</p>
                     </div>
                     {queue.length > 0 && renderQueue()}
                </div>
            </div>

            {/* Media lists */}
            <div className="lg:col-span-2 space-y-8">
                {renderMediaList(videoPlaylistFiles, 'Video Playlist', <VideoIcon />)}
                {renderMediaList(backgroundVideoFiles, 'Video Nền', <VideoIcon />)}
                {renderMediaList(audioFiles, 'Audio', <YoutubeIcon />)}
            </div>

            <ConfirmModal
                isOpen={confirmState.isOpen}
                title="Xác nhận Xóa File"
                message="Xóa file này khỏi thư viện sẽ xóa nó khỏi tất cả các luồng, danh sách phát, và xóa vĩnh viễn file trên VPS. Bạn có chắc không?"
                onCancel={() => setConfirmState({ isOpen: false, mediaId: null })}
                onConfirm={confirmRemove}
                isConfirming={actionState?.type === 'delete' && actionState?.id === confirmState.mediaId}
            />
        </div>
    );
};

export default FileManager;