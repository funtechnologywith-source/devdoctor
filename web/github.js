import { preview } from '../src/preview.js';

export function repository(input) {
  const repo = input
    .trim()
    .replace(/^https:\/\/github\.com\//i, '')
    .replace(/\/$/, '')
    .replace(/\.git$/i, '');
  if (!/^[a-z\d][a-z\d-]{0,38}\/[\w.-]{1,100}$/i.test(repo) || /^\.+$/.test(repo.split('/')[1]))
    throw Error('Paste a GitHub repository URL or owner/repo.');
  return repo;
}

export async function scan(input, ref, signal) {
  const repo = repository(input);
  async function get(path) {
    const response = await fetch('https://api.github.com/repos/' + repo + '/' + path, {
      signal,
      credentials: 'omit',
      redirect: 'error',
    });
    if (!response.ok)
      throw Error(
        [403, 429].includes(response.status)
          ? 'GitHub request limit reached. Retry later or use the local CLI.'
          : 'Could not read the public repository, revision or README. Check the URL.',
      );
    return response.json();
  }
  if (ref && !/^[a-f0-9]{40}$/.test(ref)) throw Error('Invalid revision.');
  const sha = ref || (await get('commits?per_page=1'))[0]?.sha;
  if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('No commit found.');
  const readme = await get('readme?ref=' + sha);
  if (!/\.(md|markdown)$/i.test(readme.path) || !readme.content || readme.size > 307200)
    throw Error(
      'Use the CLI for a missing, empty, non-Markdown or oversized README (300 KB limit).',
    );
  const text = new TextDecoder().decode(
    Uint8Array.from(atob(readme.content), (c) => c.charCodeAt(0)),
  );
  let paths;
  try {
    const data = await get('git/trees/' + sha + '?recursive=1');
    if (!data.truncated) paths = new Set(data.tree.map((item) => item.path));
  } catch (error) {
    if (signal.aborted) throw error;
  }
  return {
    repo,
    sha,
    file: readme.path,
    complete: !!paths,
    issues: preview(readme.path, text, paths),
  };
}
