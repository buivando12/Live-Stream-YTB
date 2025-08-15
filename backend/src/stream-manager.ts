import { spawn, ChildProcessWithoutNullStreams } from 'child_process';
import { Stream, MediaFile } from './types.js';
import { media as allMedia } from './db.js';
import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';
import process from 'process';

const TEMP_DIR = path.join(process.cwd(), 'temp');

export class StreamManager extends EventEmitter {
    private processes: Map<string, ChildProcessWithoutNullStreams> = new Map();

    constructor() {
        super();
        this.initTempDir();
    }

    private async initTempDir() {
        try {
            await fs.mkdir(TEMP_DIR, { recursive: true });
        } catch (error) {
            console.error('Failed to create temp directory:', error);
        }
    }
    
    public getRunningProcesses(): string[] {
        return Array.from(this.processes.keys());
    }

    public async start(stream: Stream): Promise<void> {
        if (this.processes.has(stream.id)) {
            throw new Error('Stream is already running.');
        }

        const args = await this.buildFFmpegArgs(stream);
        if (!args) {
            const errorMsg = 'Lỗi tạo lệnh FFmpeg. Kiểm tra lại danh sách phát và video nền.';
            this.emit('error', { streamId: stream.id, error: errorMsg });
            throw new Error(errorMsg);
        }

        console.log(`Starting FFmpeg for stream ${stream.id} with command: ffmpeg ${args.join(' ')}`);

        const ffmpegProcess = spawn('ffmpeg', args, { stdio: 'pipe' });
        this.processes.set(stream.id, ffmpegProcess);

        ffmpegProcess.stderr.on('data', (data: Buffer) => {
            // FFMPEG logs progress to stderr
             console.log(`[FFMPEG - ${stream.id}]: ${data.toString()}`);
        });

        ffmpegProcess.on('close', async (code) => {
            console.log(`FFmpeg process for stream ${stream.id} exited with code ${code}.`);
            this.processes.delete(stream.id);
            // Cleanup playlist files if they exist
            const videoPlaylistPath = path.join(TEMP_DIR, `${stream.id}_video.txt`);
            const audioPlaylistPath = path.join(TEMP_DIR, `${stream.id}_audio.txt`);
            try { await fs.unlink(videoPlaylistPath); } catch (e) {}
            try { await fs.unlink(audioPlaylistPath); } catch (e) {}

            if (code !== 0 && code !== 255) { // 255 is normal exit via SIGKILL
                this.emit('error', { streamId: stream.id, error: `FFmpeg đã thoát đột ngột với mã lỗi ${code}.` });
            }
        });
        
        ffmpegProcess.on('error', (err) => {
            console.error(`Failed to start FFmpeg for stream ${stream.id}:`, err);
            this.emit('error', { streamId: stream.id, error: err.message });
            this.processes.delete(stream.id);
        });
    }

    public stop(streamId: string): void {
        const process = this.processes.get(streamId);
        if (process) {
            console.log(`Stopping stream ${streamId}...`);
            process.kill('SIGKILL');
            this.processes.delete(streamId);
        }
    }
    
    private async createPlaylistFile(streamId: string, type: 'video' | 'audio', items: MediaFile[]): Promise<string> {
        const playlistPath = path.join(TEMP_DIR, `${streamId}_${type}.txt`);
        const content = items.map(item => `file '${item.sourceUrl}'`).join('\n');
        await fs.writeFile(playlistPath, content);
        return playlistPath;
    }

    private async buildFFmpegArgs(stream: Stream): Promise<string[] | null> {
        const rtmpDestination = `${stream.rtmpUrl}/${stream.streamKey}`;
        const baseArgs = ['-hide_banner', '-loglevel', 'error'];

        if (stream.streamMode === 'video_only') {
            if (stream.videoPlaylist.length === 0) return null;
            
            const playlistItems = stream.videoPlaylist
                .map(id => allMedia.find(m => m.id === id && m.type === 'video'))
                .filter((item): item is MediaFile => !!item);

            if (playlistItems.length === 0) return null;

            if (playlistItems.length === 1 && stream.loop) {
                return [
                    ...baseArgs, '-re', '-stream_loop', '-1', '-i', playlistItems[0].sourceUrl,
                    '-c', 'copy', '-f', 'flv', rtmpDestination
                ];
            } else {
                 const playlistPath = await this.createPlaylistFile(stream.id, 'video', playlistItems);
                 const loopOption = stream.loop ? ['-stream_loop', '-1'] : [];
                 return [
                     ...baseArgs, '-re', ...loopOption, '-f', 'concat', '-safe', '0', '-i', playlistPath,
                     '-c', 'copy', '-f', 'flv', rtmpDestination
                 ];
            }
        }
        
        if (stream.streamMode === 'audio_with_bg') {
            const backgroundVideo = allMedia.find(m => m.id === stream.backgroundVideoId);
            if (!backgroundVideo) return null;
            if (stream.audioPlaylist.length === 0) return null;

            const audioPlaylistItems = stream.audioPlaylist
                .map(id => allMedia.find(m => m.id === id && m.type === 'audio'))
                .filter((item): item is MediaFile => !!item);

            if (audioPlaylistItems.length === 0) return null;

            const audioPlaylistPath = await this.createPlaylistFile(stream.id, 'audio', audioPlaylistItems);
            
            const bgLoopOption = ['-stream_loop', '-1']; // Background video always loops
            const audioLoopOption = stream.loop ? ['-stream_loop', '-1'] : [];

            return [
                ...baseArgs,
                ...bgLoopOption, '-i', backgroundVideo.sourceUrl, // Input 0: Video
                '-re', ...audioLoopOption, '-f', 'concat', '-safe', '0', '-i', audioPlaylistPath, // Input 1: Audio
                '-map', '0:v:0',
                '-map', '1:a:0',
                '-c:v', 'copy',
                '-c:a', 'aac', '-b:a', '128k',
                '-shortest',
                '-f', 'flv', rtmpDestination
            ];
        }

        return null;
    }
}