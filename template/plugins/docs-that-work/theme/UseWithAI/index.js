/**
 * Docs That Work: the "Use with AI" menu for Docusaurus.
 *
 * A thin wrapper around the kit's shared menu (use-with-ai.js and
 * use-with-ai.css, copies of the kit's menu/ folder). React draws an
 * empty box; the shared script fills it in the browser.
 *
 * Settings come from the props, else from the docs-that-work plugin's
 * `useWithAI` option. With neither, the component draws nothing.
 *   options  Option IDs, in order. true = all five.
 *   llmsUrl  The site's llms.txt. Default: <site>/llms.txt.
 *
 * The page's Markdown version is <page URL>/index.md, as the kit writes it.
 */
import React, {useEffect, useRef} from 'react';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useGlobalData from '@docusaurus/useGlobalData';
import './use-with-ai.css';

export default function UseWithAI({options, llmsUrl}) {
  const {siteConfig} = useDocusaurusContext();
  const plugin = useGlobalData()['docs-that-work']?.default ?? {};
  const {pathname} = useLocation();
  const ref = useRef(null);

  const chosen = options ?? plugin.useWithAI;
  const list = Array.isArray(chosen) ? chosen.join(',') : '';
  const llms = llmsUrl ?? plugin.llmsTxtUrl ?? `${siteConfig.url}${siteConfig.baseUrl}llms.txt`;
  const page = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const markdownUrl = `${siteConfig.url}${page}index.md`;

  useEffect(() => {
    const host = ref.current;
    if (!chosen || !host) return;
    let live = true;
    // The shared script runs in the browser only, never during the build.
    import('./use-with-ai.js').then(() => {
      if (!live) return;
      host.removeAttribute('data-uwa-mounted');
      window.UseWithAI.mount(host, {options: list || undefined, markdownUrl, llmsUrl: llms});
    });
    return () => {
      live = false;
    };
  }, [chosen, list, markdownUrl, llms]);

  if (!chosen) return null;
  return <div ref={ref} className="uwa-docusaurus" />;
}
