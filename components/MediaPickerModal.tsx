import React, { useState } from 'react';
import type { MediaFile, VideoPurpose } from '../types';

interface MediaPickerModalProps {
    mediaType: 'video' | 'audio';
    allMedia: MediaFile[];
    existingPlaylistIds: string[];
    onClose: () => void;
    onSave: (selectedIds: string[]) => void;
    selectionMode?: 'single' | 'multiple';
    videoPurpose?: VideoPurpose;
}

const MediaPickerModal: React.FC<MediaPickerModalProps> = ({ 
    mediaType, 
    allMedia, 
    existingPlaylistIds, 
    onClose, 
    onSave, 
    selectionMode = 'multiple',
    videoPurpose
}) => {
    const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
       const initial = selectionMode === 'single' && existingPlaylistIds.length > 0
            ? [existingPlaylistIds[0]]
            : existingPlaylistIds;
       return new Set(initial);
    });

    const handleSelect = (id: string) => {
        const newSelection = new Set(selectedIds);
        if (selectionMode === 'single') {
            newSelection.clear();
            newSelection.add(id);
        } else {
            if (newSelection.has(id)) {
                newSelection.delete(id);
            } else {
                newSelection.add(id);
            }
        }
        setSelectedIds(newSelection);
    };

    const handleSave = () => {
        onSave(Array.from(selectedIds));
    };

    const availableMedia = allMedia.filter(m => 
        m.type === mediaType &&
        (m.type === 'audio' || !videoPurpose || m.videoPurpose === videoPurpose)
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
                <div className="p-5 border-b border-gray-700">
                    <h2 className="text-xl font-bold text-white">Chọn {mediaType === 'video' ? 'Video' : 'Audio'} từ thư viện</h2>
                    <p className="text-sm text-gray-400">
                        {selectionMode === 'single' ? 'Chọn một mục.' : 'Chọn các mục để thêm vào danh sách phát của bạn.'}
                    </p>
                </div>
                
                <div className="p-5 flex-grow overflow-y-auto">
                    <div className="space-y-3">
                        {availableMedia.length > 0 ? availableMedia.map(item => (
                             <div 
                                key={item.id} 
                                onClick={() => handleSelect(item.id)}
                                className={`p-3 rounded-md flex items-center gap-4 cursor-pointer transition-colors ${selectedIds.has(item.id) ? 'bg-blue-900 ring-2 ring-blue-500' : 'bg-gray-700 hover:bg-gray-600'}`}
                             >
                                <input
                                    type={selectionMode === 'single' ? 'radio' : 'checkbox'}
                                    name={selectionMode === 'single' ? 'media-selection' : item.id}
                                    checked={selectedIds.has(item.id)}
                                    onChange={() => handleSelect(item.id)}
                                    className={`h-5 w-5 bg-gray-600 border-gray-500 text-blue-500 focus:ring-blue-500 ${selectionMode === 'single' ? 'rounded-full' : 'rounded'}`}
                                />
                                <div className="flex-grow min-w-0">
                                    <p className="font-semibold truncate" title={item.name}>{item.name}</p>
                                    <p className="text-xs text-gray-400">{item.duration} &bull; {item.size}</p>
                                </div>
                            </div>
                        )) : (
                           <p className="text-gray-500 text-center py-8">Không có {mediaType} {videoPurpose ? `(${videoPurpose})` : ''} nào trong thư viện. Vui lòng thêm trong tab "Thư viện Media".</p>
                        )}
                    </div>
                </div>

                <div className="p-5 border-t border-gray-700 flex justify-end gap-4">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white font-medium rounded-md transition-colors">
                        Hủy
                    </button>
                    <button onClick={handleSave} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md transition-colors">
                        Lưu lựa chọn
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MediaPickerModal;