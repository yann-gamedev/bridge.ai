"use client";

import { isValidElement, type ReactElement } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "./CodeBlock";

const components: Components = {
  p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-link underline underline-offset-2">
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="my-2 list-disc pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal pl-6">{children}</ol>,
  li: ({ children }) => <li className="my-1 pl-1">{children}</li>,
  h1: ({ children }) => <h2 className="mt-4 mb-2 text-title">{children}</h2>,
  h2: ({ children }) => <h3 className="mt-4 mb-2 text-title">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-3 mb-1.5 text-label">{children}</h4>,
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-separator pl-3 text-secondary">{children}</blockquote>
  ),
  hr: () => <hr className="my-4 border-separator-soft" />,
  table: ({ children }) => (
    <div role="group" aria-label="Tabel" tabIndex={0} className="my-3 overflow-x-auto rounded-card border border-separator">
      <table className="w-full border-collapse text-item font-normal">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-separator bg-sidebar px-3 py-2 text-left font-semibold">{children}</th>
  ),
  td: ({ children }) => <td className="border-b border-separator-soft px-3 py-2 align-top">{children}</td>,
  code: ({ children }) => (
    <code className="rounded-btn bg-fill-tertiary px-1 py-0.5 font-mono text-code text-text">{children}</code>
  ),
  pre: ({ children }) => {
    const child = isValidElement(children)
      ? (children as ReactElement<{ className?: string; children?: unknown }>)
      : null;
    const language = /language-([\w-]+)/.exec(child?.props.className ?? "")?.[1];
    const code = String(child?.props.children ?? "").replace(/\n$/, "");
    return <CodeBlock code={code} language={language} />;
  },
};

export function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {children}
    </ReactMarkdown>
  );
}
