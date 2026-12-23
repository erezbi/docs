'use client';

import { useState, type ReactNode } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  FileText,
  Github,
  MessageSquare,
  SquareTerminal,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from 'fumadocs-ui/components/ui/popover';
import { buttonVariants } from 'fumadocs-ui/components/ui/button';

interface PageActionsProps {
  /** Absolute URL of the Markdown copy of this page. */
  markdownUrl: string;
  /** Absolute URL of llms.txt. */
  llmsTxtUrl: string;
  /** GitHub URL of the page source. */
  githubUrl: string;
}

interface Target {
  title: string;
  href: string;
  icon: ReactNode;
}

const enc = encodeURIComponent;

/**
 * "Copy Markdown" and "Open in" actions for each docs page.
 *
 * Chat assistants open in the browser. Coding agents open with a deep link
 * that fills the prompt box but does not send it; the user reviews the prompt
 * and presses Enter. A deep link does nothing if the app is not installed.
 */
export function PageActions({ markdownUrl, llmsTxtUrl, githubUrl }: PageActionsProps) {
  const [copied, setCopied] = useState(false);

  const chatPrompt = `Read ${markdownUrl}. It is a page from the CUGA documentation (index of all pages: ${llmsTxtUrl}). I want to ask questions about it.`;
  const agentPrompt = `Read ${markdownUrl} from the CUGA documentation (index of all pages: ${llmsTxtUrl}). Then help me apply it in this project.`;

  const chatTargets: Target[] = [
    {
      title: 'Open in Claude',
      href: `https://claude.ai/new?q=${enc(chatPrompt)}`,
      icon: <MessageSquare />,
    },
    {
      title: 'Open in ChatGPT',
      href: `https://chatgpt.com/?hints=search&q=${enc(chatPrompt)}`,
      icon: <MessageSquare />,
    },
  ];

  const agentTargets: Target[] = [
    {
      title: 'Open in Claude Code',
      href: `claude-cli://open?q=${enc(agentPrompt)}`,
      icon: <SquareTerminal />,
    },
    {
      title: 'Open in Codex',
      href: `codex://new?prompt=${enc(agentPrompt)}`,
      icon: <SquareTerminal />,
    },
    {
      title: 'Open in Cursor',
      href: `https://cursor.com/link/prompt?text=${enc(agentPrompt)}`,
      icon: <SquareTerminal />,
    },
  ];

  async function copyMarkdown() {
    try {
      const res = await fetch(markdownUrl);
      const text = res.ok ? await res.text() : markdownUrl;
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const itemClass =
    'flex items-center gap-2 rounded-lg p-2 text-sm hover:bg-fd-accent hover:text-fd-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0';

  const renderTarget = (t: Target) => (
    <a
      key={t.title}
      href={t.href}
      target={t.href.startsWith('http') ? '_blank' : undefined}
      rel="noreferrer noopener"
      className={itemClass}
    >
      {t.icon}
      {t.title}
      {t.href.startsWith('http') && <ExternalLink className="ms-auto text-fd-muted-foreground" />}
    </a>
  );

  return (
    <div className="flex flex-row flex-wrap items-center gap-2 border-b pb-6 pt-2">
      <button
        type="button"
        onClick={copyMarkdown}
        className={buttonVariants({
          color: 'secondary',
          size: 'sm',
          className: 'gap-2 [&_svg]:size-3.5',
        })}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? 'Copied' : 'Copy Markdown'}
      </button>
      <Popover>
        <PopoverTrigger
          className={buttonVariants({
            color: 'secondary',
            size: 'sm',
            className: 'gap-2 [&_svg]:size-3.5',
          })}
        >
          Open in
          <ChevronDown />
        </PopoverTrigger>
        <PopoverContent className="flex w-64 flex-col p-1" align="start">
          <a href={markdownUrl} target="_blank" rel="noreferrer noopener" className={itemClass}>
            <FileText />
            View as Markdown
          </a>
          <p className="px-2 pb-1 pt-2 text-xs text-fd-muted-foreground">Chat assistants</p>
          {chatTargets.map(renderTarget)}
          <p className="px-2 pb-1 pt-2 text-xs text-fd-muted-foreground">
            Coding agents (app must be installed)
          </p>
          {agentTargets.map(renderTarget)}
          <div className="my-1 border-t" />
          <a href={githubUrl} target="_blank" rel="noreferrer noopener" className={itemClass}>
            <Github />
            Edit on GitHub
          </a>
        </PopoverContent>
      </Popover>
    </div>
  );
}
