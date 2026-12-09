/**
 * Helpful 404 page. Keeps the real 404 status (GitHub Pages serves
 * 404.html with status 404) and lists the sample's top pages, so a person
 * or an agent that guessed a wrong URL still finds a way in. The list comes
 * from `top_pages` in sample.meta.yml, through the docs-that-work plugin.
 */
import React from 'react';
import clsx from 'clsx';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import {usePluginData} from '@docusaurus/useGlobalData';

export default function NotFoundContent({className}) {
  const data = usePluginData('docs-that-work') || {};
  const topPages = data.topPages || [];
  return (
    <main className={clsx('container margin-vert--xl', className)}>
      <div className="row">
        <div className="col col--6 col--offset-3">
          <Heading as="h1" className="hero__title">
            Page not found
          </Heading>
          <p>There is no page at this address. Try one of these pages instead:</p>
          <ul data-top-pages>
            {topPages.map((page) => (
              <li key={page.permalink}>
                <Link to={page.permalink}>{page.title}</Link>
              </li>
            ))}
          </ul>
          <p>
            For a list of every page, see <a href={data.llmsTxtUrl}>llms.txt</a>.
          </p>
        </div>
      </div>
    </main>
  );
}
