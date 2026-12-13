// The "Use with AI" menu has one source, menu/. Each adapter keeps a
// copy, because Copier and Quarto copy whole folders. These tests fail
// when a copy drifts from the source, or when an adapter lists option
// IDs that the menu does not know.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(path.join(kit, p), 'utf8');

const COPIES = ['template/plugins/docs-that-work/theme/UseWithAI', 'generators/quarto/_extensions/use-with-ai'];

for (const folder of COPIES) {
  for (const file of ['use-with-ai.js', 'use-with-ai.css']) {
    test(`${folder}/${file} is the same as menu/${file}`, () => {
      assert.equal(read(`${folder}/${file}`), read(`menu/${file}`), `Copy menu/${file} to ${folder}/ again.`);
    });
  }
}

test('every adapter knows the same option IDs as the menu', () => {
  const menu = read('menu/use-with-ai.js');
  const ids = JSON.parse(menu.match(/DEFAULT_OPTIONS = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
  assert.deepEqual(ids, ['copy-markdown', 'view-markdown', 'view-llms-txt', 'open-chatgpt', 'open-claude']);
  for (const id of ids) {
    assert.match(read('generators/mkdocs/docs_that_work.py'), new RegExp(`"${id}"`), `MkDocs hook is missing ${id}`);
    assert.match(read('template/plugins/docs-that-work/index.js'), new RegExp(`'${id}'`), `Docusaurus plugin is missing ${id}`);
    assert.match(read('generators/quarto/_extensions/use-with-ai/use-with-ai.lua'), new RegExp(`\\["${id}"\\]`), `Quarto filter is missing ${id}`);
  }
});
