import { notFound } from 'next/navigation';
import { source } from '@/lib/source';
import { getLLMText } from '@/lib/llms';

// Built once at `next build`. Each file is written as /llms.mdx/<slug>.md
// (the ".md" stops a page file from colliding with the folder of its child
// pages). scripts/postbuild.mjs moves each file to /docs/<slug>.md, next to
// the HTML page, and deletes this folder.
export const dynamic = 'force-static';
export const dynamicParams = false;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug?: string[] }> },
) {
  const { slug = [] } = await params;
  const page = source.getPage(
    slug.map((part, i) => (i === slug.length - 1 ? part.replace(/\.md$/, '') : part)),
  );
  if (!page) notFound();

  return new Response(await getLLMText(page), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}

export function generateStaticParams() {
  return source
    .generateParams()
    .filter((p) => p.slug.length > 0)
    .map((p) => ({
      slug: p.slug.map((part, i) => (i === p.slug.length - 1 ? `${part}.md` : part)),
    }));
}
