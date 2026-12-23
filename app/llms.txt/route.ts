import { getLLMIndex } from '@/lib/llms';

// Built once at `next build` (static export for GitHub Pages).
export const dynamic = 'force-static';

export function GET() {
  return new Response(getLLMIndex(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
