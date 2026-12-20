import { scan } from './github.js';
const el = (id) => document.getElementById(id);
const form = el('scan'),
  input = el('repo'),
  result = el('report'),
  status = el('status');
function add(tag, text, parent = result) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
async function run(ref) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 24000);
  result.replaceChildren();
  history.replaceState(null, '', '/');
  form.querySelector('button').disabled = true;
  input.readOnly = true;
  el('example').disabled = true;
  status.textContent = 'Reading the public README from GitHub…';
  try {
    const { repo, file, sha, issues, complete } = await scan(input.value, ref, controller.signal);
    const url = new URL('/', location.href);
    url.searchParams.set('repo', repo);
    url.searchParams.set('ref', sha);
    history.replaceState(null, '', url);
    const base =
      'https://github.com/' +
      repo +
      '/blob/' +
      sha +
      '/' +
      file.split('/').map(encodeURIComponent).join('/');
    status.textContent =
      repo +
      ' · ' +
      sha.slice(0, 7) +
      ' · ' +
      (issues.length ? issues.length + ' to review' : 'No issues detected in the checks below');
    add(
      'p',
      'Checked ' +
        file +
        ' for same-page links and JS/TS syntax. ' +
        (complete
          ? 'Checked local paths against the repository tree.'
          : 'Path checks skipped because the tree was unavailable or incomplete.'),
    );
    const list = add('ol', '');
    for (const issue of issues.slice(0, 100)) {
      const row = add('li', '', list);
      const a = add('a', file + '#L' + issue.line, row);
      a.href = base + '#L' + issue.line;
      add('strong', issue.message, row);
      add('div', issue.hint, row);
    }
    if (issues.length > 100) add('p', 'Showing the first 100 findings.');
    const share = add('button', 'Copy report link');
    share.type = 'button';
    share.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url.href);
        share.textContent = 'Copied';
      } catch {
        add('a', url.href).href = url.href;
      }
    };
    add('a', 'Open source file').href = base;
    add(
      'p',
      'For other Markdown files, CLI flags, Python examples, versions and imports, run the command below in the repository.',
    );
  } catch (e) {
    status.textContent =
      e.name === 'AbortError'
        ? 'Request timed out. Try again or run locally.'
        : e instanceof TypeError
          ? 'GitHub is unavailable. Check your connection or try the CLI.'
          : e.message;
  } finally {
    clearTimeout(timer);
    input.readOnly = false;
    form.querySelector('button').disabled = false;
    el('example').disabled = false;
  }
}
form.onsubmit = (e) => {
  e.preventDefault();
  run();
};
el('example').onclick = () => {
  input.value = 'motdotla/dotenv';
  run();
};
const params = new URLSearchParams(location.search);
if (params.has('repo')) {
  input.value = params.get('repo');
  run(params.get('ref'));
}
