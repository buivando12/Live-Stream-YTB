import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Stream, MediaFile } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '..', 'db.json');

interface DbData {
    media: MediaFile[];
    streams: Stream[];
}

let database: DbData = {
    media: [],
    streams: []
};

export const readDb = () => {
    try {
        if (fs.existsSync(dbPath)) {
            const data = fs.readFileSync(dbPath, 'utf-8');
            database = JSON.parse(data);
            console.log('Database loaded successfully.');
        } else {
            console.log('db.json not found, starting with an empty state.');
            writeDb(); // Create the file with default empty state
        }
    } catch (error) {
        console.error('Error reading database file:', error);
        // Fallback to empty state
        database = { media: [], streams: [] };
    }
};

export const writeDb = () => {
    try {
        fs.writeFileSync(dbPath, JSON.stringify(database, null, 2), 'utf-8');
    } catch (error) {
        console.error('Error writing to database file:', error);
    }
};

// Initial load
readDb();

// Export refs to the in-memory data
export const media = database.media;
export const streams = database.streams;
