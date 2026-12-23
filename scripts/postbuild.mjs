// Runs after `next build` (static export to ./docs).
//
// 1. Moves the Markdown copy of each page from docs/llms.mdx/<slug>.md to
//    docs/docs/<slug>.md, so an agent can add ".md" to any page URL.
// 2. Writes a redirect page for each old URL in redirects.json. GitHub Pages
//    has no server-side redirects, so each old URL gets a small HTML page with
//    a meta refresh, a canonical link, and "noindex".
// 3. Fails the build if a redirect points to a page that does not exist.
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve('docs');
const mdSrc = path.join(out, 'llms.mdx');
const mdDest = path.join(out, 'docs');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

// 1. Per-page Markdown
if (!fs.existsSync(mdSrc)) {
  throw new Error(`postbuild: ${mdSrc} not found; did next build run?`);
}
let moved = 0;
for (const file of walk(mdSrc)) {
  if (!file.endsWith('.md')) continue;
  const dest = path.join(mdDest, path.relative(mdSrc, file));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(file, dest);
  moved += 1;
}
fs.rmSync(mdSrc, { recursive: true, force: true });

// 2. Redirects for removed pages
const redirects = JSON.parse(fs.readFileSync('redirects.json', 'utf8'));
const escape = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const missing = [];
let written = 0;
for (const [from, to] of Object.entries(redirects)) {
  if (to.startsWith('/')) {
    const targetPath = to.split('#')[0];
    if (!fs.existsSync(path.join(out, targetPath, 'index.html'))) {
      missing.push(`${from} -> ${to}`);
    }
  }
  const page = path.join(out, from, 'index.html');
  if (fs.existsSync(page)) {
    throw new Error(`postbuild: ${from} is a real page and also in redirects.json`);
  }
  const t = escape(to);
  fs.mkdirSync(path.dirname(page), { recursive: true });
  fs.writeFileSync(
    page,
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Page moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${t}">
<meta http-equiv="refresh" content="0; url=${t}">
<script>location.replace(${JSON.stringify(to)});</script>
</head>
<body><p>This page moved to <a href="${t}">${t}</a>.</p></body>
</html>
`,
  );
  written += 1;
}
if (missing.length > 0) {
  throw new Error(`postbuild: redirect targets not found:\n${missing.join('\n')}`);
}

console.log(`postbuild: ${moved} Markdown pages, ${written} redirects`);
