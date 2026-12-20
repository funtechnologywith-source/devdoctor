import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from '../src/preview.js';
import { scan, repository } from '../web/github.js';

test('GitHub URL normalization and host restrictions', () => {
  assert.equal(repository('https://github.com/a/b.git/'), 'a/b');
  for (const s of [
    'https://example.com/a/b',
    '../b',
    'a/..',
    'a/b/tree/main',
    'a/b?query',
    'a/b#x',
  ])
    assert.throws(() => repository(s));
});
test('heading links, HTML, encoded Unicode and duplicate sections', () => {
  const text =
    '<h3>Technology Sponsors</h3>\n\n## Café\n\n## Café\n\n[one](#technology-sponsors) [two](#caf%C3%A9-1)\n\n## Installation\n\n[three](#instalation)';
  const issues = preview('readme.md', text);
  assert.equal(issues.length, 1);
  assert.match(issues[0].hint, /installation/);
  assert.equal(issues[0].line, 11);
});
test('relative paths, exact case, URL queries and JS examples', () => {
  const text =
    '[a](../File.md?raw=1) [b](../file.md) [c](https://example.org)\n~~~js\nconst a = ;\n~~~';
  const result = preview('docs/example.md', text, new Set(['File.md']));
  assert.deepEqual(
    result.map((i) => i.line),
    [1, 3],
  );
  assert.match(result[0].hint, /File.md/);
});
test('pinned scan skips incomplete tree and treats Markdown as text', async (t) => {
  const sha = '1'.repeat(40);
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: true,
    json: async () =>
      url.includes('/readme?')
        ? { path: 'README.md', content: btoa('[file](missing.md) [anchor](#lost)') }
        : { truncated: true },
  }));
  const r = await scan('a/b', sha, new AbortController().signal);
  assert.equal(r.complete, false);
  assert.equal(r.issues.length, 1);
  assert.equal(r.issues[0].anchor, '#lost');
  await assert.rejects(scan('a/b', 'bad'), /revision/);
});
test('Action fails with a line annotation, succeeds after repair, rejects outside path', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'dd-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = (path = '.') =>
    spawnSync(process.execPath, ['scripts/action.js'], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_WORKSPACE: root, SCAN_PATH: path },
    });
  writeFileSync(join(root, 'README.md'), '[x](#gone)');
  const bad = run();
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /::error file=README.md,line=1::/);
  writeFileSync(join(root, 'README.md'), '# Gone\n\n[x](#gone)');
  assert.equal(run().status, 0);
  assert.notEqual(run('..').status, 0);
});
