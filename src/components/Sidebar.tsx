import React, { useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { v4 as uuidv4 } from 'uuid';
import { FileNode } from '../types';
import { 
  Folder, 
  FileText, 
  FolderPlus, 
  Upload, 
  Trash2, 
  ChevronRight, 
  ChevronDown,
  Moon,
  Sun,
  X,
  Edit2
} from 'lucide-react';
import { clsx } from 'clsx';

interface SidebarProps {
  currentFileId: string | null;
  onSelectFile: (id: string) => void;
  isDark: boolean;
  toggleDark: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const TreeNode: React.FC<{
  node: FileNode;
  level: number;
  currentFileId: string | null;
  onSelectFile: (id: string) => void;
  expandedFolders: Set<string>;
  toggleFolder: (id: string) => void;
  createItem: (isFolder: boolean, parentId?: string) => Promise<void>;
}> = ({ node, level, currentFileId, onSelectFile, expandedFolders, toggleFolder, createItem }) => {
  const isExpanded = expandedFolders.has(node.id);
  const children = useLiveQuery(() => db.files.where('parentId').equals(node.id).toArray()) || [];
  
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);

  const handleRename = async () => {
    if (editName.trim() && editName !== node.name) {
      await db.files.update(node.id, { name: editName.trim(), updatedAt: Date.now() });
    }
    setIsEditing(false);
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Delete ${node.name}?`)) {
      if (node.isFolder) {
        // Simple recursive delete is needed here ideally, but for now just delete the folder
        // In a real app we'd recursively delete children
        const deleteChildren = async (parentId: string) => {
           const kids = await db.files.where('parentId').equals(parentId).toArray();
           for (const kid of kids) {
             if (kid.isFolder) await deleteChildren(kid.id);
             await db.files.delete(kid.id);
           }
        };
        await deleteChildren(node.id);
      }
      await db.files.delete(node.id);
      if (currentFileId === node.id) {
        onSelectFile('');
      }
    }
  };

  return (
    <div>
      <div 
        className={clsx(
          "flex items-center justify-between group cursor-pointer px-2 py-1 border-l-2 border-transparent hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-none",
          currentFileId === node.id && !node.isFolder ? "bg-zinc-200 dark:bg-zinc-800 border-l-blue-600 dark:border-l-blue-500 font-bold" : ""
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={() => node.isFolder ? toggleFolder(node.id) : onSelectFile(node.id)}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1">
          {node.isFolder ? (
            isExpanded ? <ChevronDown size={14} className="shrink-0" /> : <ChevronRight size={14} className="shrink-0" />
          ) : (
            <span className="w-3.5 shrink-0" />
          )}
          {node.isFolder ? <Folder size={14} className="shrink-0 text-blue-600 dark:text-blue-400" /> : <FileText size={14} className="shrink-0 text-zinc-500 dark:text-zinc-400" />}
          
          {isEditing ? (
            <input 
              autoFocus
              className="bg-white dark:bg-zinc-950 border border-zinc-400 dark:border-zinc-600 px-1 text-sm flex-1 min-w-0 outline-none"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              onBlur={handleRename}
              onKeyDown={e => e.key === 'Enter' && handleRename()}
              onClick={e => e.stopPropagation()}
            />
          ) : (
            <span className="text-sm truncate select-none">{node.name}</span>
          )}
        </div>

        <div className="flex items-center opacity-0 group-hover:opacity-100 transition-none pl-2">
          {node.isFolder && (
            <>
              <button 
                onClick={(e) => { e.stopPropagation(); createItem(true, node.id); }}
                className="p-1 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-500"
                title="New Folder Here"
              >
                <FolderPlus size={12} />
              </button>
            </>
          )}
          <button 
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
            className="p-1 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-500"
            title="Rename"
          >
            <Edit2 size={12} />
          </button>
          <button 
            onClick={handleDelete}
            className="p-1 hover:bg-red-500 hover:text-white text-zinc-500"
            title="Delete"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
      
      {node.isFolder && isExpanded && children.map(child => (
        <TreeNode 
          key={child.id} 
          node={child} 
          level={level + 1} 
          currentFileId={currentFileId} 
          onSelectFile={onSelectFile}
          expandedFolders={expandedFolders}
          toggleFolder={toggleFolder}
          createItem={createItem}
        />
      ))}
    </div>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ currentFileId, onSelectFile, isDark, toggleDark, isOpen, setIsOpen }) => {
  const rootNodes = useLiveQuery(() => db.files.where('parentId').equals('root').toArray()) || [];
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleFolder = (id: string) => {
    const newSet = new Set(expandedFolders);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setExpandedFolders(newSet);
  };

  const createItem = async (isFolder: boolean, parentId: string = 'root') => {
    if (!isFolder) return;
    const name = prompt(`Enter folder name:`);
    if (!name) return;

    const newItem: FileNode = {
      id: uuidv4(),
      name,
      content: '',
      parentId,
      isFolder,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await db.files.add(newItem);
    
    if (parentId !== 'root' && !expandedFolders.has(parentId)) {
       toggleFolder(parentId);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const text = await file.text();
      const newItem: FileNode = {
        id: uuidv4(),
        name: file.name,
        content: text,
        parentId: 'root',
        isFolder: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await db.files.add(newItem);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={clsx(
        "fixed md:relative inset-y-0 left-0 z-50 bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 flex flex-col transition-all duration-200 ease-in-out shrink-0 h-full overflow-hidden",
        isOpen ? "w-72 border-r-2 translate-x-0" : "w-72 -translate-x-full border-r-2 md:border-r-0 md:w-0 md:translate-x-0"
      )}>
        <div className="w-72 flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b-2 border-zinc-300 dark:border-zinc-700 flex items-center justify-between">
            <h1 className="font-bold text-lg tracking-tight uppercase">Explorer</h1>
            <button className="md:hidden p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800" onClick={() => setIsOpen(false)}>
              <X size={18} />
            </button>
          </div>

          <div className="flex p-2 gap-1 border-b-2 border-zinc-300 dark:border-zinc-700">
            <button 
              onClick={() => createItem(true)}
              className="flex-1 flex items-center justify-center gap-1 p-1.5 bg-zinc-200 dark:bg-zinc-800 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-500 transition-none font-medium text-xs"
              title="New Folder"
            >
              <FolderPlus size={14} /> Folder
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-1 p-1.5 bg-zinc-200 dark:bg-zinc-800 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-500 transition-none font-medium text-xs"
              title="Upload Files"
            >
              <Upload size={14} /> Upload
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleUpload} 
              multiple 
              accept=".md,.markdown,.txt" 
              className="hidden" 
            />
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {rootNodes.map(node => (
              <TreeNode 
                key={node.id} 
                node={node} 
                level={0} 
                currentFileId={currentFileId} 
                onSelectFile={(id) => {
                  onSelectFile(id);
                  if (window.innerWidth < 768) setIsOpen(false);
                }}
                expandedFolders={expandedFolders}
                toggleFolder={toggleFolder}
                createItem={createItem}
              />
            ))}
            {rootNodes.length === 0 && (
              <div className="text-center p-4 text-zinc-500 text-sm">
                No files yet. Upload a file to read.
              </div>
            )}
          </div>

          <div className="p-4 border-t-2 border-zinc-300 dark:border-zinc-700">
            <button 
              onClick={toggleDark}
              className="w-full flex items-center justify-center gap-2 p-2 border-2 border-zinc-800 dark:border-zinc-200 hover:bg-zinc-800 hover:text-white dark:hover:bg-zinc-200 dark:hover:text-black transition-none font-bold uppercase text-sm"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
