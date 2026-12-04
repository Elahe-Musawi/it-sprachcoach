import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;

function filesUnder(dir) {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(join(root, rel)).isDirectory() ? filesUnder(rel) : [rel];
  });
}

test('every app file is in the offline cache (sw.js)', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  const cached = new Set([...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]));
  const needed = [...filesUnder('src'), ...filesUnder('icons'), 'index.html', 'styles.css', 'manifest.webmanifest'];
  const missing = needed.filter((f) => !cached.has(f));
  assert.deepEqual(missing, [], 'add these files to FILES in sw.js and bump CACHE_VERSION');
});

test('every cached file exists', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  for (const [, f] of sw.matchAll(/'\.\/([^']+)'/g)) {
    assert.ok(statSync(join(root, f)).isFile(), `${f} is listed in sw.js but missing`);
  }
});
