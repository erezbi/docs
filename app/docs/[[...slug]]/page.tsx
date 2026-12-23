import { source } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from 'fumadocs-ui/page';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { getMDXComponents } from '@/mdx-components';
import { createMetadata } from '@/lib/metadata';
import { PageActions } from '@/components/page-actions';
import { githubSourceUrl, llmsTxtUrl, markdownUrl } from '@/lib/llms';

export default async function Page(props: PageProps<'/docs/[[...slug]]'>) {
  const params = await props.params;
  if (!params.slug || params.slug.length === 0) {
    redirect('/docs/start');
  }
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDXContent = page.data.body;

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}  tableOfContent={{style: 'clerk'}}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <PageActions
        markdownUrl={markdownUrl(page)}
        llmsTxtUrl={llmsTxtUrl}
        githubUrl={githubSourceUrl(page)}
      />
      <DocsBody>
        <MDXContent
          components={getMDXComponents({
            // this allows you to link to other pages with relative file paths
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  const params = source.generateParams();
  if (!params.some((p) => !p.slug || p.slug.length === 0) && params[0]) {
    params.push({ ...params[0], slug: [] });
  }
  return params;
}

export async function generateMetadata(
  props: PageProps<'/docs/[[...slug]]'>,
): Promise<Metadata> {
  const params = await props.params;
  if (!params.slug || params.slug.length === 0) {
    return createMetadata({
      title: 'Quick Start',
      description: 'CUGA documentation',
    });
  }
  const page = source.getPage(params.slug);
  if (!page) notFound();

  return createMetadata({
    title: page.data.title,
    description: page.data.description,
    // Lets agents find the Markdown copy from the HTML page.
    alternates: { types: { 'text/markdown': markdownUrl(page) } },
  });
}
