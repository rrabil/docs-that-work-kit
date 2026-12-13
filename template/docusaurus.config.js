// @ts-check
// Site settings for this sample. The facts (title, description, live URL,
// repo) come from sample.meta.yml, so each fact is written once.
import {readFileSync} from 'node:fs';
import {parse} from 'yaml';
import {themes as prismThemes} from 'prism-react-renderer';

const meta = parse(readFileSync(new URL('./sample.meta.yml', import.meta.url), 'utf8'));
const live = new URL(meta.links.live);

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: meta.title,
  tagline: meta.description,

  url: live.origin,
  baseUrl: live.pathname.endsWith('/') ? live.pathname : `${live.pathname}/`,
  // GitHub Pages redirects /page to /page/, so build every route with the slash.
  trailingSlash: true,

  onBrokenLinks: 'throw',
  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          // Docs-only site: every page is a Markdown doc, so every page gets a twin.
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          editUrl: meta.links.repo ? `${meta.links.repo}/tree/main/` : undefined,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themes: ['@docusaurus/theme-mermaid'],

  // Builds the agent-readiness layer: Markdown twins, page directives,
  // llms.txt, and the page list on the 404 page. `useWithAI` adds the
  // "Use with AI" menu beside each page title: true shows all five
  // options, or list the ones to show, for example
  // ['copy-markdown', 'view-markdown', 'view-llms-txt'].
  plugins: [['./plugins/docs-that-work/index.js', {useWithAI: true}]],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: meta.title,
        items: meta.links.repo
          ? [{href: meta.links.repo, label: 'GitHub', position: 'right'}]
          : [],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'For AI agents',
            items: [{label: 'llms.txt', href: `${meta.links.live}/llms.txt`}],
          },
        ],
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    }),
};

export default config;
