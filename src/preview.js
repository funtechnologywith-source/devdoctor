import { parseText } from './parse.js';
import { matchAnchor, nearestAnchor } from './anchors.js';
import { JS_LANGS, TS_LANGS, checkJs, looksLikePlaceholder } from './snippets.js';

export function preview(file, text, paths) {
  const doc = parseText(file, text);
  const issues = [];
  const lineCount = text.split('\n').length;
  let pathIndex;
  let hintBudget = 25000;
  for (const { url, line } of doc.links) {
    if (url.startsWith('#')) {
      const name = url.slice(1);
      if (name && !matchAnchor(doc.anchors, name)) {
        hintBudget -= doc.anchors.size;
        const hint =
          hintBudget >= 0 && name.length < 256 ? nearestAnchor(doc.anchors, name) : null;
        issues.push({
          line,
          message: 'Missing heading ' + url,
          hint: hint || 'Compare the link with the heading on GitHub.',
          anchor: url,
        });
      }
    } else if (paths && !/^(?:[a-z][\w+.-]*:|\/\/)/i.test(url)) {
      const path = url.split(/[?#]/)[0];
      if (!path) continue;
      const base = path.startsWith('/') ? [] : file.split('/').slice(0, -1);
      let value = path;
      try {
        value = decodeURIComponent(path);
      } catch {}
      for (const part of value.split('/')) {
        if (part === '..') base.pop();
        else if (part && part !== '.') base.push(part);
      }
      const key = base.join('/');
      if (key && !paths.has(key)) {
        if (!pathIndex) {
          pathIndex = new Map();
          for (const p of paths) pathIndex.set(p.toLowerCase(), p);
        }
        const alternative = pathIndex.get(key.toLowerCase());
        issues.push({
          line,
          message: 'Missing path ' + path,
          hint: alternative
            ? 'Check capitalization against ' + alternative
            : 'Check for a moved file or a generated site route.',
        });
      }
    }
  }
  for (const block of doc.codeBlocks) {
    if (
      !(JS_LANGS.has(block.lang) || TS_LANGS.has(block.lang)) ||
      looksLikePlaceholder(block.value)
    )
      continue;
    const err = checkJs(block.value, TS_LANGS.has(block.lang));
    if (err)
      issues.push({
        line: Math.min(block.line + err.line, lineCount),
        message: block.lang + ' syntax: ' + err.message,
        hint: 'Check the sample or mark intentional omissions with a standalone ... line.',
      });
  }
  return issues.sort((a, b) => a.line - b.line);
}
