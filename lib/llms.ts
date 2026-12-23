import type { InferPageType } from 'fumadocs-core/source';
import type { PageTree } from 'fumadocs-core/server';
import { source } from '@/lib/source';

type Page = InferPageType<typeof source>;

/** Public origin of the docs site, without a trailing slash. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://docs.cuga.dev'
).replace(/\/+$/, '');

export const llmsTxtUrl = `${siteUrl}/llms.txt`;
export const llmsFullTxtUrl = `${siteUrl}/llms-full.txt`;

/**
 * Site path of the Markdown copy of a page: the page URL with ".md" added,
 * for example /docs/start/installation -> /docs/start/installation.md.
 * scripts/postbuild.mjs writes these files after `next build`.
 */
export function markdownPath(page: Page): string {
  return `${page.url.replace(/\/+$/, '')}.md`;
}

export function markdownUrl(page: Page): string {
  return `${siteUrl}${markdownPath(page)}`;
}

/** GitHub source of a page, for "Edit on GitHub". */
export function githubSourceUrl(page: Page): string {
  return `https://github.com/cuga-project/docs/blob/main/content/docs/${page.path}`;
}

/**
 * Removes MDX `import`/`export` lines and a leading H1 that repeats the page
 * title. Lines inside fenced code blocks are kept.
 */
function cleanMarkdown(markdown: string, title: string): string {
  const lines: string[] = [];
  let fence: string | null = null;
  let seenContent = false;
  for (const line of markdown.split('\n')) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (fence === null) fence = marker;
      else if (marker.startsWith(fence)) fence = null;
    }
    let out = line;
    if (fence === null && !marker) {
      if (/^(import|export)\s/.test(line)) continue;
      if (!seenContent && line.trim() === `# ${title}`) continue;
      // Point internal links at the Markdown copies, with absolute URLs,
      // so an agent can follow them: (/docs/a/b/#x) -> (https://…/docs/a/b.md#x)
      out = line.replace(
        /\]\(\/docs\/([^)\s#]*?)\/?(#[^)\s]*)?\)/g,
        (_m, path: string, hash?: string) =>
          `](${siteUrl}/docs/${path}.md${hash ?? ''})`,
      );
      out = out.replace(/\]\(\/(llms(?:-full)?\.txt)\)/g, `](${siteUrl}/$1)`);
    }
    if (line.trim() !== '') seenContent = true;
    lines.push(out);
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** The Markdown of one page, as AI agents read it. */
export async function getLLMText(page: Page): Promise<string> {
  const processed = await page.data.getText('processed');
  const description = page.data.description
    ? `\n\n> ${page.data.description}`
    : '';

  return `# ${page.data.title}

Source: ${siteUrl}${page.url}${description}

${cleanMarkdown(processed, page.data.title)}
`;
}

function describe(page: Page | undefined): string {
  const description = page?.data.description?.trim();
  return description ? `: ${description.replace(/\s+/g, ' ')}` : '';
}

function listNodes(
  nodes: PageTree.Node[],
  byUrl: Map<string, Page>,
  depth: number,
): string[] {
  const lines: string[] = [];
  const indent = '  '.repeat(depth);
  for (const node of nodes) {
    if (node.type === 'page') {
      const page = byUrl.get(node.url);
      if (!page) continue;
      lines.push(
        `${indent}- [${page.data.title}](${markdownUrl(page)})${describe(page)}`,
      );
    } else if (node.type === 'folder') {
      const index = node.index ? byUrl.get(node.index.url) : undefined;
      const name = typeof node.name === 'string' ? node.name : (index?.data.title ?? '');
      if (index) {
        lines.push(
          `${indent}- [${name}](${markdownUrl(index)})${describe(index)}`,
        );
      } else {
        lines.push(`${indent}- ${name}`);
      }
      lines.push(...listNodes(node.children, byUrl, depth + 1));
    }
  }
  return lines;
}

/**
 * llms.txt, in the format of https://llmstxt.org: a title, a summary, and one
 * section with links for each top-level folder of the docs, in sidebar order.
 */
export function getLLMIndex(): string {
  const byUrl = new Map(source.getPages().map((page) => [page.url, page]));
  const sections: string[] = [];

  for (const node of source.pageTree.children) {
    if (node.type === 'folder') {
      const name = typeof node.name === 'string' ? node.name : 'Docs';
      const nodes: PageTree.Node[] = node.index
        ? [{ type: 'page', name: node.index.name, url: node.index.url }, ...node.children]
        : node.children;
      sections.push(`## ${name}\n\n${listNodes(nodes, byUrl, 0).join('\n')}`);
    } else if (node.type === 'page') {
      const page = byUrl.get(node.url);
      if (page) sections.push(`- [${page.data.title}](${markdownUrl(page)})${describe(page)}`);
    }
  }

  return `# CUGA

> CUGA (Configurable Generalist Agent) is an open-source agent harness from IBM Research. You give it tools (OpenAPI, MCP, Python functions), policies and documents, and it runs business tasks. Use it as a Python SDK (\`CugaAgent\`, \`CugaSupervisor\`) inside your application, or run it as a server with a management UI (\`cuga start manager\`).

Notes for AI agents:

- Install CUGA from PyPI: \`uv add cuga\` (Python >=3.11.5, <3.15). Clone https://github.com/cuga-project/cuga-agent only to change CUGA itself.
- Every page below is plain Markdown. To get the Markdown of any docs page, add \`.md\` to its URL.
- ${llmsFullTxtUrl} contains all pages in one file.
- To teach a coding assistant (Claude Code, Cursor, Codex, Bob) to build with CUGA, run \`uv tool install --upgrade cuga-harness-kit\` and then \`cuga-harness-kit init\` in the project folder: https://github.com/cuga-project/cuga-harness-kit
- Source code: https://github.com/cuga-project/cuga-agent

${sections.join('\n\n')}
`;
}
