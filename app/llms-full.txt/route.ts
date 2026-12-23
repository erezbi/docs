import { source } from '@/lib/source';
import { getLLMText } from '@/lib/llms';

// Built once at `next build` (static export for GitHub Pages).
export const dynamic = 'force-static';

export async function GET() {
  const pages = await Promise.all(source.getPages().map(getLLMText));
  return new Response(pages.join('\n\n---\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
