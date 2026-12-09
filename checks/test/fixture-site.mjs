/**
 * Builds a small sample site in a temp folder for the check tests.
 *
 * It copies the real sample.meta.yml shape, writes Markdown sources and
 * the HTML that Docusaurus would produce (head, body, content), then runs
 * the template's real docs-that-work plugin over it. So the tests prove
 * both sides: the plugin's output passes, and broken output fails.
 */
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {stringify} from 'yaml';

const PLUGIN = new URL('../../template/plugins/docs-that-work/index.js', import.meta.url);

export const LIVE = 'https://example.github.io/fixture-sample';
const BASE = '/fixture-sample/';

const META = {
  schema_version: 1,
  id: 'fixture-sample',
  title: 'Fixture sample',
  description: 'A small site that the kit tests build to prove each check.',
  practice: 'Content Engineering',
  type: 'Documentation sample',
  years: '2026',
  role: 'Writer',
  audience: 'Kit maintainers',
  tags: ['docusaurus'],
  links: {live: LIVE, repo: 'https://github.com/example/fixture-sample'},
  generator: 'docusaurus',
  origin: 'repo',
  status: 'draft',
  updated: '2026-12-09',
  llms_txt_url: `${LIVE}/llms.txt`,
  twin_url_pattern: '{page}index.md',
  top_pages: ['/', '/getting-started/'],
};

const DOCS = [
  {
    file: 'index.md',
    permalink: BASE,
    title: 'Fixture sample',
    description: 'Home page of the fixture sample.',
    body: '# Fixture sample\n\nStart with [Get started](./getting-started.md) or the [reference](/reference/).\n\n```md\n[left alone](./in-code.md)\n```\n',
  },
  {
    file: 'getting-started.md',
    permalink: `${BASE}getting-started`, // as Docusaurus reports it: no trailing slash
    title: 'Get started',
    description: 'Set up and make the first call.',
    body: '# Get started\n\nBack [home](./index.md). See [Mermaid](https://mermaid.js.org/).\n',
  },
  {
    file: 'reference.md',
    permalink: `${BASE}reference/`,
    title: 'Reference',
    description: 'Every option, with limits stated in place.',
    body: '# Reference\n\nLimits are on this page.\n',
  },
];

const html = (title, main) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head>` +
  `<body class="navigation-with-keyboard"><div id="__docusaurus"><a href="#main">Skip to main content</a><main id="main">${main}</main></div></body></html>`;

export async function buildFixture() {
  const dir = mkdtempSync(path.join(tmpdir(), 'dtw-site-'));
  const build = path.join(dir, 'build');
  mkdirSync(path.join(dir, 'docs'), {recursive: true});
  writeFileSync(path.join(dir, 'sample.meta.yml'), stringify(META));
  writeFileSync(
    path.join(dir, 'agent-docs.config.yml'),
    stringify({
      url: `${LIVE}/`,
      skipChecks: ['content-negotiation'],
      options: {samplingStrategy: 'curated'},
      pages: [`${LIVE}/`, `${LIVE}/getting-started/`],
    })
  );

  for (const d of DOCS) {
    writeFileSync(path.join(dir, 'docs', d.file), `---\ntitle: ${d.title}\ndescription: ${d.description}\n---\n\n${d.body}`);
    const out = path.join(build, ...d.permalink.slice(BASE.length).split('/').filter(Boolean));
    mkdirSync(out, {recursive: true});
    writeFileSync(path.join(out, 'index.html'), html(d.title, `<h1>${d.title}</h1>`));
  }
  // What the template's NotFound component renders, server-side.
  writeFileSync(
    path.join(build, '404.html'),
    html(
      'Page not found',
      `<h1>Page not found</h1><ul data-top-pages><li><a href="${BASE}">Fixture sample</a></li>` +
        `<li><a href="${BASE}getting-started/">Get started</a></li></ul><p><a href="${LIVE}/llms.txt">llms.txt</a></p>`
    )
  );
  writeFileSync(path.join(build, 'sitemap.xml'), '<?xml version="1.0"?><urlset></urlset>');
  writeFileSync(path.join(build, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${LIVE}/sitemap.xml\n`);

  const plugin = (await import(PLUGIN)).default({siteDir: dir, siteConfig: {url: 'https://example.github.io', baseUrl: BASE}});
  let globalData = null;
  await plugin.allContentLoaded({
    allContent: {
      'docusaurus-plugin-content-docs': {
        default: {
          loadedVersions: [
            {
              docs: DOCS.map((d) => ({
                permalink: d.permalink,
                title: d.title,
                description: d.description,
                source: `@site/docs/${d.file}`,
              })),
            },
          ],
        },
      },
    },
    actions: {setGlobalData: (data) => (globalData = data)},
  });
  await plugin.postBuild({outDir: build});
  return {dir, build, globalData};
}

export const read = (file) => readFileSync(file, 'utf8');
