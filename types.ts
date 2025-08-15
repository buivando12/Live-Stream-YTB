export type StreamStatus = 'LIVE' | 'OFFLINE' | 'LOADING' | 'ERROR';
export type StreamMode = 'video_only' | 'audio_with_bg';
export type VideoPurpose = 'playlist' | 'background';

export interface MediaFile {
  id: string;
  name: string;
  type: 'video' | 'audio';
  sourceUrl: string; // File path on VPS
  size: string; // e.g., "15.4 MB"
  duration: string; // e.g., "03:45"
  videoPurpose?: VideoPurpose;
}

export interface Stream {
  id: string;
  name: string;
  status: StreamStatus;
  rtmpUrl: string;
  streamKey: string;
  videoPlaylist: string[];
  audioPlaylist: string[];
  currentVideoId: string | null;
  currentAudioId: string | null;
  streamMode: StreamMode;
  backgroundVideoId: string | null;
  loop: boolean;
}

export interface NotificationMessage {
  message: string;
  type: 'success' | 'error';
}