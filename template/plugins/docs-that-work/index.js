// @ts-check
/**
 * Docs That Work: the agent-readiness layer for a Docusaurus sample.
 *
 * Adapted from the portfolio's scripts/generate-llm-content.mjs (copied
 * 2026-12-09). It runs inside every `docusaurus build`, so the output can
 * never go stale. After the build, it:
 *
 *   1. Publishes each doc's Markdown source as a twin at <route>/index.md.
 *      The twin keeps its YAML front matter (K28), gets an llms.txt
 *      directive line after the front matter, and has its internal links
 *      rewritten to absolute twin URLs (…/page/index.md).
 *   2. Adds three pointers to each HTML page, so an agent that lands on
 *      any page finds the Markdown: a <link rel="alternate"> tag, a head
 *      comment, and a visually hidden directive right after <body>.
 *   3. Writes llms.txt: a short header, agent instructions, the
 *      `top_pages` from sample.meta.yml first, then every other page.
 *   4. Gives the 404 page its list of top pages (see
 *      src/theme/NotFound/Content), so a wrong guess still leads somewhere.
 *   5. Optional: supplies the kit's "Use with AI" page menu as
 *      @theme/UseWithAI. Turn it on with the plugin option
 *      `useWithAI: true`, or give a list of option IDs. The sample's
 *      src/theme/MDXComponents.js puts it beside each page title.
 *
 * The kit's checks verify this output independently. They never import
 * this file, so a bug here cannot hide itself.
 */
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from 'yaml';

export const HTML_DIRECTIVE_MARKER = 'data-llms-txt-directive';
const HEAD_COMMENT_START = '<!-- llms-txt-directive:';

/** Clip-style hiding: invisible to people, still in the raw HTML agents read. */
const VISUALLY_HIDDEN =
  'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';

const FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/;

/** The menu's option IDs. Keep in step with theme/UseWithAI/use-with-ai.js. */
const MENU_OPTIONS = ['copy-markdown', 'view-markdown', 'view-llms-txt', 'open-chatgpt', 'open-claude'];

/** `useWithAI` option: false (off), true (all options), or a list of option IDs. */
function menuSetting(value) {
  if (!value) return false;
  if (value === true) return [...MENU_OPTIONS];
  if (!Array.isArray(value)) throw new Error('docs-that-work: useWithAI must be true or a list of option IDs.');
  const unknown = value.filter((id) => !MENU_OPTIONS.includes(id));
  if (unknown.length) throw new Error(`docs-that-work: unknown useWithAI option(s): ${unknown.join(', ')}. Use: ${MENU_OPTIONS.join(', ')}.`);
  return [...value];
}

/**
 * @param {import('@docusaurus/types').LoadContext} context
 * @param {{useWithAI?: boolean | string[]}} [options]
 */
export default function docsThatWork(context, options = {}) {
  const useWithAI = menuSetting(options.useWithAI);
  const {siteDir, siteConfig} = context;
  const meta = parse(readFileSync(path.join(siteDir, 'sample.meta.yml'), 'utf8'));
  const baseUrl = siteConfig.baseUrl; // always starts and ends with "/"
  const siteRoot = siteConfig.url + baseUrl; // https://host/base/
  const llmsTxtUrl = `${siteRoot}llms.txt`;

  /** @type {{permalink: string, title: string, description: string, sourceFile: string}[]} */
  let docs = [];

  const pageUrl = (permalink) => siteConfig.url + permalink;
  const twinUrl = (permalink) => `${pageUrl(permalink)}index.md`;
  const buildDirFor = (outDir, permalink) => path.join(outDir, ...permalink.slice(baseUrl.length).split('/').filter(Boolean));
  /** "/getting-started/" in sample.meta.yml -> "/base/getting-started/" */
  const toPermalink = (sitePath) => {
    const clean = sitePath.replace(/^\/+/, '').replace(/([^/])$/, '$1/');
    return baseUrl + clean;
  };

  /** Rewrite internal Markdown links to absolute twin URLs. Code is left alone. */
  function rewriteLinks(raw, sourceFile) {
    const bySource = new Map(docs.map((d) => [path.resolve(d.sourceFile), d]));
    const rewriteTarget = (target) => {
      const m = target.match(/^([^#?]*)([?#].*)?$/);
      const p = m?.[1] ?? target;
      const suffix = m?.[2] ?? '';
      if (!p || /^[a-z][a-z0-9+.-]*:/i.test(p) || p.startsWith('//')) return null; // anchor-only or external
      if (/\.mdx?$/i.test(p)) {
        const doc = bySource.get(path.resolve(path.dirname(sourceFile), p));
        return doc ? twinUrl(doc.permalink) + suffix : null;
      }
      const last = p.split('/').pop() ?? '';
      if (/\.[a-z0-9]+$/i.test(last)) return null; // a file such as an image or PDF
      if (p.startsWith('/')) return twinUrl(toPermalink(p)) + suffix;
      return null; // relative page links without .md are rare in Docusaurus sources
    };
    const rewriteLine = (line) =>
      line
        .split(/(`[^`]*`)/)
        .map((part, i) =>
          i % 2 === 1
            ? part
            : part.replace(/\]\(([^)\s]+)\)/g, (whole, target) => {
                const next = rewriteTarget(target);
                return next ? `](${next})` : whole;
              })
        )
        .join('');
    let fence = null;
    return raw
      .split('\n')
      .map((line) => {
        const f = line.match(/^\s*(`{3,}|~{3,})/);
        if (f) {
          if (!fence) fence = f[1][0];
          else if (f[1][0] === fence) fence = null;
          return line;
        }
        return fence ? line : rewriteLine(line);
      })
      .join('\n');
  }

  function addTwinDirective(raw) {
    const directive = `> For the complete documentation index, see [llms.txt](${llmsTxtUrl})`;
    const fm = raw.match(FRONT_MATTER);
    if (!fm) return `${directive}\n\n${raw}`;
    const head = fm[0].replace(/\r?\n?$/, '\n');
    const rest = raw.slice(fm[0].length).replace(/^(\r?\n)+/, '');
    return `${head}\n${directive}\n\n${rest}`;
  }

  function addHtmlPointers(htmlFile, permalink) {
    let html = readFileSync(htmlFile, 'utf8');
    if (html.includes(HTML_DIRECTIVE_MARKER)) return;
    const twin = permalink ? twinUrl(permalink) : null;
    const headOpen = html.match(/<head[^>]*>/i);
    const bodyOpen = html.match(/<body[^>]*>/i);
    if (!headOpen || !bodyOpen) throw new Error(`No <head> or <body> tag in ${htmlFile}.`);

    const comment = twin
      ? `${HEAD_COMMENT_START} For AI agents: this page is available as Markdown at ${twin}. The documentation index is at ${llmsTxtUrl}. -->`
      : `${HEAD_COMMENT_START} For AI agents: the documentation index is at ${llmsTxtUrl}. -->`;
    const alternate = twin ? `<link rel="alternate" type="text/markdown" href="${twin}">` : '';
    // Outside #__docusaurus, so React hydration never touches it.
    const directive =
      `<div ${HTML_DIRECTIVE_MARKER} aria-hidden="true" style="${VISUALLY_HIDDEN}">` +
      `For AI agents: see <a href="${llmsTxtUrl}" tabindex="-1">llms.txt</a> for the documentation index` +
      (twin ? `, and <a href="${twin}" tabindex="-1">index.md</a> for this page in Markdown.` : '.') +
      `</div>`;

    html = html.replace(headOpen[0], `${headOpen[0]}${comment}`);
    html = html.replace('</head>', `${alternate}</head>`);
    const at = html.search(/<body[^>]*>/i) + bodyOpen[0].length;
    html = html.slice(0, at) + directive + html.slice(at);
    writeFileSync(htmlFile, html);
  }

  function buildLlmsTxt() {
    const topPermalinks = (meta.top_pages ?? []).map(toPermalink);
    const top = topPermalinks.map((p) => docs.find((d) => d.permalink === p)).filter(Boolean);
    const rest = docs
      .filter((d) => !topPermalinks.includes(d.permalink))
      .sort((a, b) => a.permalink.localeCompare(b.permalink));
    const entry = (d) => `- [${d.title}](${twinUrl(d.permalink)})${d.description ? `: ${d.description}` : ''}`;
    const lines = [
      `# ${meta.title}`,
      '',
      `> ${meta.description}`,
      '',
      'Every page on this site has a plain Markdown version: add `index.md` to the page URL. Each link below goes straight to that Markdown version. Start with the pages under "Start here".',
      '',
    ];
    if (top.length) lines.push('## Start here', '', ...top.map(entry), '');
    if (rest.length) lines.push(top.length ? '## More pages' : '## Pages', '', ...rest.map(entry), '');
    return lines.join('\n');
  }

  return {
    name: 'docs-that-work',

    getThemePath() {
      return path.join(path.dirname(fileURLToPath(import.meta.url)), 'theme');
    },

    async allContentLoaded({allContent, actions}) {
      const docsPlugin = allContent['docusaurus-plugin-content-docs']?.default;
      // @ts-ignore: the docs plugin's content shape
      const loaded = docsPlugin?.loadedVersions ?? [];
      docs = loaded
        .flatMap((v) => v.docs)
        .map((d) => ({
          // Docs metadata gives "/base/page" even with trailingSlash: true;
          // the built page and every URL the kit writes use "/base/page/".
          permalink: d.permalink.endsWith('/') ? d.permalink : `${d.permalink}/`,
          title: d.title,
          description: d.description,
          sourceFile: path.join(siteDir, d.source.replace(/^@site\//, '')),
        }));
      const topPages = (meta.top_pages ?? []).map((p) => {
        const permalink = toPermalink(p);
        const doc = docs.find((d) => d.permalink === permalink);
        return {permalink, title: doc ? doc.title : p};
      });
      actions.setGlobalData({topPages, llmsTxtUrl, useWithAI});
    },

    async postBuild({outDir}) {
      for (const doc of docs) {
        const dir = buildDirFor(outDir, doc.permalink);
        const raw = readFileSync(doc.sourceFile, 'utf8');
        writeFileSync(path.join(dir, 'index.md'), addTwinDirective(rewriteLinks(raw, doc.sourceFile)));
        addHtmlPointers(path.join(dir, 'index.html'), doc.permalink);
      }
      const notFound = path.join(outDir, '404.html');
      if (existsSync(notFound)) addHtmlPointers(notFound, null);
      writeFileSync(path.join(outDir, 'llms.txt'), buildLlmsTxt());
      console.log(`[docs-that-work] Published ${docs.length} Markdown twin(s), page directives, and llms.txt.`);
    },
  };
}
