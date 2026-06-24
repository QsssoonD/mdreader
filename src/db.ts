import Dexie, { Table } from 'dexie';
import { FileNode } from './types';

export class AppDB extends Dexie {
  files!: Table<FileNode, string>;

  constructor() {
    super('MarkdownReaderDB');
    this.version(1).stores({
      files: 'id, parentId, isFolder, name, createdAt, updatedAt'
    });
  }
}

export const db = new AppDB();
