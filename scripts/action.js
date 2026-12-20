import { realpathSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const workspace = realpathSync(process.env.GITHUB_WORKSPACE);
const root = realpathSync(path.resolve(workspace, process.env.SCAN_PATH || '.'));
const rel = path.relative(workspace, root);
if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel))
  throw Error('Choose a path inside the checkout.');
const cmd = fileURLToPath(new URL('../bin/devdoctor.js', import.meta.url));
const result = spawnSync(process.execPath, [cmd, 'check-docs', root, '--json'], {
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
});
if (![0, 1].includes(result.status)) throw Error('DevDoctor scan failed.');
const { findings, docsScanned } = JSON.parse(result.stdout);
function escape(text) {
  return text
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A')
    .replaceAll(',', '%2C')
    .replaceAll(':', '%3A');
}
for (const f of findings.slice(0, 50)) {
  const file = path.join(rel, f.file).split(path.sep).join('/');
  console.log(
    '::error file=' +
      escape(file) +
      ',line=' +
      Number(f.line || 1) +
      '::' +
      escape([f.message, f.hint].filter(Boolean).join(' ')),
  );
}
console.log(docsScanned + ' documents checked, ' + findings.length + ' findings.');
process.exitCode = result.status;
