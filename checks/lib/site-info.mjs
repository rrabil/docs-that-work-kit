#!/usr/bin/env node
/**
 * Print the sample's live URL and base path as KEY=value lines, for CI:
 *   node checks/lib/site-info.mjs [sample dir] >> "$GITHUB_ENV"
 * Prints LIVE (no trailing slash) and BASE (for example /my-sample/).
 */
import path from 'node:path';
import {readMeta, siteRoot} from './meta.mjs';

const {meta, errors} = readMeta(path.join(process.argv[2] ?? '.', 'sample.meta.yml'));
if (!meta) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const {root, basePath} = siteRoot(meta);
console.log(`LIVE=${root.replace(/\/$/, '')}`);
console.log(`BASE=${basePath}`);
