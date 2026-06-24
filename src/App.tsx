import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { Sidebar } from './components/Sidebar';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { Menu } from 'lucide-react';

export default function App() {
  const [currentFileId, setCurrentFileId] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);

  const currentFile = useLiveQuery(
    () => currentFileId ? db.files.get(currentFileId) : Promise.resolve(undefined),
    [currentFileId]
  );

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">
      <Sidebar 
        currentFileId={currentFileId} 
        onSelectFile={(id) => {
          setCurrentFileId(id);
        }}
        isDark={isDark}
        toggleDark={() => setIsDark(!isDark)}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="h-14 border-b-2 border-zinc-300 dark:border-zinc-700 flex items-center px-4 justify-between shrink-0 bg-zinc-50 dark:bg-zinc-900">
          <div className="flex items-center gap-2 overflow-hidden">
            <button 
              className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 border-2 border-transparent hover:border-black dark:hover:border-white transition-none"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={20} />
            </button>
            <h2 className="font-bold text-lg truncate">
              {currentFile ? currentFile.name : 'Metro Markdown'}
            </h2>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto bg-white dark:bg-zinc-950">
          {!currentFile ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500">
              <div className="text-6xl font-bold mb-4 opacity-20 uppercase tracking-widest border-4 border-current p-8">Metro</div>
              <p className="text-lg font-bold uppercase tracking-widest">Select or upload a file to start reading</p>
            </div>
          ) : (
            <div className="p-6 md:p-10 max-w-4xl mx-auto">
              <MarkdownRenderer content={currentFile.content} isDark={isDark} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
