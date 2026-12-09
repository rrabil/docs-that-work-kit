#!/usr/bin/env node
/**
 * Serve a build folder the way GitHub Pages would, for afdocs and manual checks.
 *   node checks/lib/serve-cli.mjs <build dir> <base path> [port]
 * Port defaults to 4173 (afdocs refuses some browser-blocked ports).
 */
import {serveBuild} from './static-server.mjs';

const [buildDir = 'build', basePath = '/', port = '4173'] = process.argv.slice(2);
const {origin} = await serveBuild(buildDir, basePath, Number(port));
console.log(`Serving ${buildDir} at ${origin}${basePath}`);
