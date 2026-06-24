export interface FileNode {
  id: string;
  name: string;
  content: string;
  parentId: string | null;
  isFolder: boolean;
  createdAt: number;
  updatedAt: number;
}
