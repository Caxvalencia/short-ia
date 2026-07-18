import { v4 as uuidv4 } from 'uuid';
import { getDb } from './schema';

export interface MediaItem {
  id: string;
  type: 'video' | 'image';
  text_key: string;
  provider: string;
  file_path: string;
  created_at: string;
}

export const libraryRepository = {
  findBroll(description: string): MediaItem | null {
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM media_library WHERE text_key = ? LIMIT 1')
      .get(description.trim()) as unknown as MediaItem | undefined;
    return row || null;
  },

  save(item: Omit<MediaItem, 'id' | 'created_at'>): MediaItem {
    const db = getDb();
    const id = uuidv4();
    db.prepare(
      `
      INSERT INTO media_library (id, type, text_key, provider, file_path)
      VALUES (?, ?, ?, ?, ?)
    `,
    ).run(id, item.type, item.text_key.trim(), item.provider, item.file_path);

    return db.prepare('SELECT * FROM media_library WHERE id = ?').get(id) as unknown as MediaItem;
  },
};
