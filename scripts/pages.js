import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const url = 'https://devdoctor.netlify.app';
const repo = 'https://github.com/funtechnologywith-source/devdoctor';
const pages = ['/'];
function page(route, title, desc, body) {
  pages.push(route);
  mkdirSync('site' + route, { recursive: true });
  writeFileSync(
    'site' + route + 'index.html',
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | DevDoctor</title><link rel="canonical" href="${url + route}">
<meta name="description" content="${desc}"><link rel="stylesheet" href="/guide.css"></head>
<body><nav><a href="/"># devdoctor</a><a href="/guides/">Guides</a><a href="/study/">Research</a></nav>
<main><h1>${title}</h1><p class="lead">${desc}</p>${body}
<footer><a href="/">Check a public README →</a> · <a href="${repo}">View the CLI</a></footer></main></body></html>\n`,
  );
}
const guides = [
  [
    'readme-checker',
    'How to check a README before a release',
    'Check the first commands a new user will try, then review every automated finding in the rendered file.',
    'Start at the top',
    'Paste the repository URL into the checker. Follow a line link to see the exact commit that was checked. Open the rendered README and try its table of contents. Check the package name against the registry and verify the minimum runtime manually.',
    'Review the release branch',
    'The public scan starts on the default branch. For unpublished changes, run the CLI in your working tree. It also checks other Markdown files, package pins and CLI options. A passing syntax check cannot tell you whether the example produces the promised output.',
  ],
  [
    'github-documentation-checker',
    'Check documentation on GitHub pull requests',
    'Use a read-only GitHub Actions workflow to flag documentation that falls behind the code.',
    'Watch the source too',
    'A renamed option can break the README even when no Markdown file changes. Run the check on pull requests without a Markdown-only path filter. Start with the <a href="/#ci">workflow example</a>. For file annotations, see the <a href="' +
      repo +
      '#integrations">DevDoctor Action</a>.',
    'Test your setup',
    'On a branch, add a temporary link to a missing heading and open a draft PR. Check the file and line in the job, repair the link and run again. Review existing warnings before making the workflow a required check.',
  ],
  [
    'markdown-broken-link-checker',
    'Find broken Markdown links',
    'Distinguish a missing file from a missing heading before changing a link.',
    'Check the path first',
    'For a link from docs/start.md to images/cli.png at the repository root, use ../images/cli.png. Check the exact capitalization on GitHub. A path that works on a case-insensitive laptop can fail on Linux.',
    'Copy the heading link',
    'GitHub removes punctuation from heading IDs. For example, body.formData() becomes #bodyformdata. Duplicate headings can add a numeric suffix. Copy the link from the rendered heading to avoid guessing. The web checker skips external URLs and headings inside other files.',
  ],
  [
    'documentation-drift',
    'How to spot documentation drift',
    'Trace a stale example back to the code change that made it misleading.',
    'Look for changes to public behavior',
    'Review removed exports, changed defaults and renamed commands. Search the docs for the old names, including translated guides. For each example ask what a first-time user would expect to happen.',
    'Separate signals from decisions',
    'If a README pins an older version, compare it with the release the page is meant to document. A deliberate compatibility example can be correct. Use the JSON report to group similar findings before editing.',
  ],
  [
    'validate-readme-code',
    'Validate code examples in a README',
    'Find syntax errors in JavaScript and TypeScript fences without executing the example.',
    'Label the language',
    'Use js or ts after the opening triple backticks. A sample such as <code>const port = ;</code> fails to parse. Supply the intended value, for example <code>const port = 3000;</code>. A standalone ellipsis marks an incomplete fragment that the checker skips.',
    'Check what syntax cannot prove',
    'The local CLI also checks Python examples if Python 3 is available. A snippet can parse and still call the wrong API. Run reviewed examples from your own project in a controlled test environment before release.',
  ],
  [
    'outdated-cli-commands',
    'Detect outdated CLI commands',
    'Compare documented commands and flags with the options exposed by your CLI.',
    'Start with the executable',
    'Check the package bin entry and the README command name. If a tool changes --output to --out, update the quick start, help examples and shell completions together. Check whether the old option remains an alias.',
    'Inspect the local report',
    'The CLI recognizes common Commander, yargs, Click and argparse patterns. Dynamically generated options can be missed. Confirm a suggested replacement against the source before editing. This source comparison runs locally.',
  ],
];
let index = '<ul>';
for (const [slug, title, desc, h1, p1, h2, p2] of guides) {
  const route = '/guides/' + slug + '/';
  index += '<li><a href="' + route + '">' + title + '</a></li>';
  page(
    route,
    title,
    desc,
    `<h2>${h1}</h2><p>${p1}</p><pre>npx @sajurjyabora/devdoctor check-docs . --json</pre><h2>${h2}</h2><p>${p2}</p>`,
  );
}
page(
  '/guides/',
  'Documentation checks for maintainers',
  'Choose a check for your next pull request or package release.',
  index + '</ul>',
);
const pins = JSON.parse(readFileSync('research/pins.json'));
const rows = JSON.parse(readFileSync('research/rows.json'));
if (
  rows.length !== 100 ||
  rows.filter((r) => r.links).length !== 42 ||
  rows.reduce((n, r) => n + r.links, 0) !== 695 ||
  rows.reduce((n, r) => n + r.hits.length, 0) !== 42
) {
  throw Error('Review the study copy after changing the dataset.');
}
const links = rows
  .filter((r) => r.hits.length)
  .map(
    (r) =>
      `<li><a href="https://github.com/${r.repo}/blob/${pins[r.repo]}/${r.file}#L${r.hits[0].line}">${r.repo}</a> · ${r.hits.length} · <a href="/?repo=${encodeURIComponent(r.repo)}&amp;ref=${pins[r.repo]}">Scan this commit</a></li>`,
  )
  .join('');
page(
  '/study/',
  'What 100 READMEs taught me about broken links',
  'Of 695 same-page links, 42 had no matching target in GitHub’s rendered HTML. One contributor table accounted for 39 of them.',
  `
<p>By Sajurjya Bora · 20 December 2026</p>
<h2>Three links worth fixing first</h2>
<p>The dotenv installation guide linked to a missing ES6 answer. In node-fetch, the contents linked to <code>#formdata</code>, while the heading includes <code>body</code>. Babel’s backers badge pointed to a section that was gone. These are the kinds of links readers follow when they need to take a specific step.</p>
<ul>${links}</ul>
<h2>One table changed the result</h2>
<p>The other 39 references were contribution credits in React Testing Library. Counting them as 39 separate documentation failures would exaggerate the impact. Grouping results by their cause makes the next fix clearer.</p>
<h2>A bug in my own checker</h2>
<p>DevDoctor initially flagged 43 links. ESLint’s Technology Sponsors section used an HTML heading that GitHub recognized. I added a test for HTML headings and corrected the parser. That removed the false alarm.</p>
<h2>How I checked</h2>
<p>I selected 100 JavaScript ecosystem repositories across frameworks, tools and libraries. Only 42 READMEs contained same-page links. I parsed one Markdown README per pinned commit, counted fragment links including HTML hrefs, and checked every flagged target against GitHub’s rendered IDs and named anchors. I excluded external URLs and other files. This was a handpicked sample. It does not estimate the failure rate across GitHub, and the checker can miss links.</p>
<p><a href="${repo}/tree/main/research">Inspect the scripts, exact commits and results</a>. A replay also checks paths and snippets, so its total can differ from this anchor-only study.</p>`,
);
writeFileSync(
  'site/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages.map((p) => '<url><loc>' + url + p + '</loc></url>').join('\n') +
    '</urlset>\n',
);
