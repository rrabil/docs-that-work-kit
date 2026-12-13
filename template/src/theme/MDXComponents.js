/**
 * Puts the kit's "Use with AI" menu beside the title (the first-level
 * heading) of every page built from Markdown. The menu draws nothing
 * when the docs-that-work plugin's `useWithAI` option is off.
 */
import React from 'react';
import MDXComponents from '@theme-original/MDXComponents';
import UseWithAI from '@theme/UseWithAI';

const OriginalH1 = MDXComponents.h1;

export default {
  ...MDXComponents,
  h1: (props) => (
    <div className="page-title-row">
      <OriginalH1 {...props} />
      <UseWithAI />
    </div>
  ),
};
