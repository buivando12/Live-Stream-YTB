import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { media, streams, writeDb } from './db.js';
import { StreamManager } from './stream-manager.js';
import type { Stream, MediaFile } from './types.js';

const app = express();
const PORT = process.env.PORT || 4000;
const MEDIA_BASE_PATH = '/opt/vps-streamer/media';

// Ensure media directory exists
if (!fs.existsSync(MEDIA_BASE_PATH)) {
    fs.mkdirSync(MEDIA_BASE_PATH, { recursive: true });
}

app.use(cors());
app.use(express.json());

// Multer setup for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, MEDIA_BASE_PATH);
    },
    filename: function (req, file, cb) {
        // Use originalname to avoid issues with special characters
        cb(null, file.originalname);
    }
});
const upload = multer({ storage: storage });


const streamManager = new StreamManager();

// Sync stream status on startup if any streams were LIVE
const syncInitialStreamStatus = () => {
    const runningProcesses = streamManager.getRunningProcesses();
    streams.forEach(stream => {
        if (stream.status === 'LIVE' && !runningProcesses.includes(stream.id)) {
            stream.status = 'OFFLINE';
        }
    });
    writeDb();
};

streamManager.on('error', ({ streamId, error }: { streamId: string, error: string }) => {
    console.error(`Error on stream ${streamId}: ${error}`);
    const stream = streams.find(s => s.id === streamId);
    if (stream) {
        stream.status = 'ERROR';
        writeDb();
    }
});

// --- API ROUTES ---

// Get all initial data
app.get('/api/data', (req, res) => {
    res.json({ streams, media });
});

// --- STREAMS ---

// Add a new stream
app.post('/api/streams', (req, res) => {
    const { name } = req.body;
    if (!name) {
        return res.status(400).json({ message: "Stream name is required" });
    }
    const newStream: Stream = {
        id: `stream-${uuidv4()}`,
        name,
        status: 'OFFLINE',
        rtmpUrl: 'rtmp://a.rtmp.youtube.com/live2',
        streamKey: '',
        videoPlaylist: [],
        audioPlaylist: [],
        currentAudioId: null,
        currentVideoId: null,
        streamMode: 'video_only',
        backgroundVideoId: null,
        loop: true,
    };
    streams.push(newStream);
    writeDb();
    res.status(201).json(streams);
});


// Remove a stream
app.delete('/api/streams/:id', (req, res) => {
    const { id } = req.params;
    const streamIndex = streams.findIndex(s => s.id === id);
    if (streamIndex === -1) {
        return res.status(404).json({ message: "Stream not found" });
    }
    if (streams[streamIndex].status === 'LIVE') {
        return res.status(400).json({ message: "Cannot delete a live stream. Stop it first." });
    }
    streams.splice(streamIndex, 1);
    writeDb();
    res.json(streams);
});

// Update a stream
app.patch('/api/streams/:id', (req, res) => {
    const { id } = req.params;
    const data = req.body;
    const stream = streams.find(s => s.id === id);
    if (!stream) {
        return res.status(404).json({ message: "Stream not found" });
    }
    Object.assign(stream, data);
    writeDb();
    res.json(stream);
});

// Start a stream
app.post('/api/streams/:id/start', async (req, res) => {
    const { id } = req.params;
    const stream = streams.find(s => s.id === id);
    if (!stream) return res.status(404).json({ message: 'Stream not found' });

    try {
        await streamManager.start(stream);
        stream.status = 'LIVE';
        writeDb();
        res.json(stream);
    } catch (error) {
        stream.status = 'ERROR';
        writeDb();
        res.status(500).json({ message: (error as Error).message });
    }
});

// Stop a stream
app.post('/api/streams/:id/stop', (req, res) => {
    const { id } = req.params;
    const stream = streams.find(s => s.id === id);
    if (!stream) return res.status(404).json({ message: 'Stream not found' });

    streamManager.stop(id);
    stream.status = 'OFFLINE';
    stream.currentAudioId = null;
    stream.currentVideoId = null;
    writeDb();
    res.json(stream);
});


// --- MEDIA ---

app.post('/api/media/upload', upload.single('file'), (req: Request, res: Response) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded.' });
    }

    const { name, type, videoPurpose } = req.body;
    const file = req.file;

    const newMedia: MediaFile = {
        id: `${type.slice(0,3)}-${uuidv4()}`,
        name: name || file.originalname,
        type,
        sourceUrl: file.path,
        size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
        duration: 'N/A', // Could use ffprobe for duration later
        videoPurpose: type === 'video' ? videoPurpose : undefined,
    };
    media.unshift(newMedia); // Add to the beginning of the list
    writeDb();
    res.status(201).json(media);
});


app.delete('/api/media/:id', (req, res) => {
    const { id } = req.params;
    const mediaIndex = media.findIndex(m => m.id === id);
    if (mediaIndex === -1) {
        return res.status(404).json({ message: 'Media not found' });
    }

    const fileToDelete = media[mediaIndex];
    
    // Remove file from filesystem
    if (fs.existsSync(fileToDelete.sourceUrl)) {
        fs.unlink(fileToDelete.sourceUrl, (err) => {
            if (err) {
                console.error("Error deleting file from disk:", err);
                // Decide if you want to stop the process or just log the error
            }
        });
    }

    // Remove from media list
    media.splice(mediaIndex, 1);
    
    // Remove from any stream playlists
    streams.forEach(s => {
        s.videoPlaylist = s.videoPlaylist.filter(mediaId => mediaId !== id);
        s.audioPlaylist = s.audioPlaylist.filter(mediaId => mediaId !== id);
        if (s.backgroundVideoId === id) {
            s.backgroundVideoId = null;
        }
    });

    writeDb();
    res.json({ updatedMedia: media, updatedStreams: streams });
});


app.patch('/api/media/:id', (req, res) => {
    const { id } = req.params;
    const { newName } = req.body;
    const mediaFile = media.find(m => m.id === id);
    if (!mediaFile) {
        return res.status(404).json({ message: 'Media not found' });
    }
    mediaFile.name = newName;
    writeDb();
    res.json(media);
});


app.listen(PORT, () => {
    console.log(`Backend server is running on http://localhost:${PORT}`);
    syncInitialStreamStatus();
});