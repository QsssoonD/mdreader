import React, { useEffect, useRef } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import mermaid from 'mermaid';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import {
  vscDarkPlus,
  vs
} from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MarkdownRendererProps {
  content: string;
  isDark: boolean;
}

const MermaidBlock = ({ chart, isDark }: { chart: string, isDark: boolean }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? 'dark' : 'default',
      securityLevel: 'loose',
    });
    
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
      mermaid.render(`mermaid-${Math.random().toString(36).substring(7)}`, chart).then(({ svg }) => {
        if (containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      }).catch(e => {
        console.error('Mermaid render error', e);
        if (containerRef.current) {
          containerRef.current.innerHTML = `<pre class="text-red-500">${e.message}</pre>`;
        }
      });
    }
  }, [chart, isDark]);

  return <div ref={containerRef} className="overflow-x-auto my-4" />;
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, isDark }) => {
  return (
    <div className="markdown-body">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw as any]}
        components={{
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : '';
            const codeString = String(children).replace(/\n$/, '');

            if (!inline && language === 'mermaid') {
              return <MermaidBlock chart={codeString} isDark={isDark} />;
            }

            return !inline ? (
              <SyntaxHighlighter
                {...props}
                children={codeString}
                style={isDark ? vscDarkPlus : vs}
                language={language}
                PreTag="div"
                className="rounded-none border-2 border-black dark:border-white !my-4 !p-4 !bg-zinc-50 dark:!bg-zinc-950"
              />
            ) : (
              <code {...props} className="bg-zinc-200 dark:bg-zinc-800 px-1.5 py-0.5 text-blue-700 dark:text-blue-400 font-mono text-sm border border-zinc-300 dark:border-zinc-700">
                {children}
              </code>
            );
          }
        }}
      >
        {content}
      </Markdown>
    </div>
  );
};
