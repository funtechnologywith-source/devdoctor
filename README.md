# devdoctor 🩺

[![Documentation checks](https://github.com/funtechnologywith-source/devdoctor/actions/workflows/devdoctor.yml/badge.svg)](https://github.com/funtechnologywith-source/devdoctor/actions/workflows/devdoctor.yml)

[Check a public GitHub README](https://devdoctor.netlify.app/) or run the CLI against a local repository. DevDoctor finds moved files, stale commands, broken examples and imports that no longer exist.

## Try a real example

In [dotenv's README at line 74](https://github.com/motdotla/dotenv/blob/4c5450405612e4368e0d46d44da01942cf22a707/README.md#L74), an ES6 setup link points to a missing heading. [Replay the check](https://devdoctor.netlify.app/?repo=motdotla%2Fdotenv&ref=4c5450405612e4368e0d46d44da01942cf22a707) or [read the study of 100 READMEs](https://devdoctor.netlify.app/study/).

The website reads a public Markdown README (up to 300 KB) and file listing from GitHub in your browser. It checks same-page anchors, relative paths when the tree is complete, and JS/TS syntax. Shared links pin the source commit and rerun the checks. GitHub rate limits apply. Use the CLI for private code or project-wide analysis.

## Quick start

```bash
npx @sajurjyabora/devdoctor check-docs            # check the current directory
npx @sajurjyabora/devdoctor check-docs ../repo    # check another repo
npx @sajurjyabora/devdoctor check-docs --json     # machine-readable output
```

Or install it globally and use the short command:

```bash
npm install -g @sajurjyabora/devdoctor
devdoctor check-docs
```

Exit code `0` when docs are clean, `1` when drift is found.

## Integrations

### Pull requests and badge

Save this as .github/workflows/devdoctor.yml. The composite Action uses npm ci with its own lockfile and emits up to 50 inline annotations. Pin both actions to reviewed commit SHAs for production.

```yaml
name: docs
on: [push, pull_request]
permissions:
  contents: read
jobs:
  docs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - uses: funtechnologywith-source/devdoctor@main
        with:
          path: .
```

Replace OWNER and REPO to display the workflow status in your README.

```markdown
[![Docs](https://github.com/OWNER/REPO/actions/workflows/devdoctor.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/devdoctor.yml)
```

### Pre-commit

Add this entry to .pre-commit-config.yaml, replacing COMMIT_SHA with a reviewed revision containing the hook. Run `pre-commit install`. The hook checks the project, including changes that affect documentation indirectly.

```yaml
repos:
  - repo: https://github.com/funtechnologywith-source/devdoctor
    rev: COMMIT_SHA
    hooks:
      - id: devdoctor
```

### VS Code

Run `npm ci` and `npm run vsix` with Node 22 or newer at this repository's root. Install the resulting package from the extension directory using **Extensions ? Install from VSIX**. Open a Markdown file for live heading and JS/TS diagnostics.

### Contributing

Run `npm test` and `npm run build` before opening a PR. Serve the built site directory at the web root. See [research notes](research/README.md) for replication instructions.

## What it catches

| Detector | Example finding |
|---|---|
| 🔗 Broken internal links | `[config guide](docs/config.md)` → file was moved |
| ⌨️ CLI drift | README says `mytool deploy --minify`, the CLI defines neither |
| 🧪 Code blocks that don't parse | JS/TS checked with Babel, Python with your local interpreter |
| 🏷️ Stale versions | README pins `yourpkg@2.0.0`, `package.json` says `3.1.0` |
| 📦 Dead imports in examples | `import { destroyWidget } from 'yourpkg'` → export no longer exists |

Every finding comes with file, line number, and — when devdoctor can guess —
a `did you mean …?` hint.

## How it works

- Markdown is parsed to an AST with [remark](https://github.com/remarkjs/remark)
  — links, headings, code fences, and inline code with exact positions.
- CLI definitions are recovered from `package.json` `bin` entries plus
  commander/yargs (JS) and click/argparse (Python) patterns in the source,
  then diffed against every documented invocation.
- JS/TS snippets are parsed with [`@babel/parser`](https://babeljs.io/docs/babel-parser);
  Python snippets are compiled in a single local `python` subprocess
  (skipped when Python isn't installed).
- Doc snippets are treated as fragments, not programs: indented excerpts are
  dedented, decorator-only blocks get a stub body, and blocks containing
  `...` placeholders or `>>>` REPL transcripts are left alone.

## What it deliberately ignores

- External URLs (that's a job for a link checker with a network budget)
- `CHANGELOG` / `HISTORY` / release-notes files — old versions live there on purpose
- Version ranges (`^1.2.0`) and other projects' versions in prose
- Imports of third-party packages in examples

## Requirements

Node.js 18.11+. Python 3 on `PATH` is optional and only used to validate
Python code blocks.

## License

[MIT](LICENSE)
