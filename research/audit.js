import fs from 'node:fs';
import { preview } from '../src/preview.js';
import { parseText } from '../src/parse.js';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const pins = {},
  rows = [];
for (const repo of fs.readFileSync('repos.txt', 'utf8').trim().split(/\s+/)) {
  const { sha, file, text } = JSON.parse(
    fs.readFileSync('.snapshots/' + repo.replace('/', '_') + '.json'),
  );
  pins[repo] = sha;
  const links = parseText(file, text).links.filter(
    (l) => l.url.startsWith('#') && l.url.length > 1,
  );
  const hits = preview(file, text)
    .filter((i) => i.anchor)
    .map(({ line, anchor }) => ({ line, anchor }));
  rows.push({ repo, file, links: links.length, hits });
  if (hits.length) console.log(repo, hits.length, hits.slice(0, 4));
}
for (const [key, value] of Object.entries({ pins, rows }))
  fs.writeFileSync(key + '.json', JSON.stringify(value, null, 2) + '\n');
console.log(
  rows.length,
  rows.filter((r) => r.links).length,
  rows.reduce((a, r) => a + r.links, 0),
  rows.reduce((a, r) => a + r.hits.length, 0),
);
