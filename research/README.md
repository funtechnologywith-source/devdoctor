# README anchor study

The sample contains 100 handpicked repositories. The snapshot pins refer to the default branches on 20 December 2026. It is a convenience sample, not a ranking.

From the repository root, with authenticated GitHub CLI, Python 3.10+ and Node 22, run the following commands.

```sh
npm ci --ignore-scripts
python research/fetch.py
node research/audit.js
python research/verify.py
```

The first script uses GitHub's README endpoint for each commit. Only the Markdown and revision metadata are cached locally. Check the pins before reusing cached data. The second script counts parsed fragment links, including reference definitions and HTML hrefs, and records candidate lines in rows.json. The last script compares those candidates to GitHub-rendered HTML. It prints the presence of each target. The 42 current findings all returned absent. This checks precision on those candidates only.

## Review notes

- dotenv line 74 refers to a removed FAQ. A maintainer could remove the link while retaining the ES6 example.
- node-fetch line 67 references #formdata. The rendered heading for body.formData() uses #bodyformdata.
- Babel line 26 links the backers badge to a missing section. Confirm the intended funding destination with the project.
- React Testing Library has 39 generated credit references. Review the generator before touching individual entries.
- ESLint line 42 correctly points to an HTML heading. The initial false positive is covered by the parser tests.

No issues or pull requests were sent to the sampled projects.
