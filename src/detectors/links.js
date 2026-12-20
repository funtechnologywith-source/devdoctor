import { matchAnchor, nearestAnchor } from '../anchors.js';
import fs from 'node:fs';
import { parseDoc } from '../markdown.js';
import path from 'node:path';

/**
 * Detector: broken internal links.
 * Flags relative links to files that don't exist and #anchors that don't
 * match any heading in the target document.
 */
export function detectBrokenLinks({ root, docs }) {
  const findings = [];
  // anchors per doc file (absolute path -> Set of slugs), for cross-file #links
  const anchorsByFile = new Map(docs.map((d) => [path.resolve(d.file), d.anchors]));

  const paths = new Map(docs.map((d) => [path.resolve(d.file).toLowerCase(), d.file]));
  for (const doc of docs) {
    const docDir = path.dirname(doc.file);
    for (const link of doc.links) {
      const url = (link.url ?? '').trim();
      if (!url) continue;
      // external / special schemes are out of scope
      if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) continue;

      const [rawPath, rawAnchor] = splitAnchor(url);

      if (!rawPath) {
        // pure in-page anchor: #section
        if (rawAnchor && !matchAnchor(doc.anchors, rawAnchor)) {
          findings.push({
            detector: 'links',
            severity: 'broken',
            file: doc.file,
            line: link.line,
            message: `anchor "#${rawAnchor}" doesn't match any heading in this file`,
            hint: nearestAnchor(doc.anchors, rawAnchor),
          });
        }
        continue;
      }

      let target = decodeURIComponentSafe(rawPath.split('?')[0]);
      // leading "/" means repo-root-relative in most renderers
      target = target.startsWith('/') ? path.join(root, target) : path.resolve(docDir, target);

      const relative = path.relative(root, target);
      if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative))
        continue;
      const actual = paths.get(target.toLowerCase());
      if (!fs.existsSync(target) || (actual && actual !== target && !anchorsByFile.has(target))) {
        findings.push({
          detector: 'links',
          severity: 'broken',
          file: doc.file,
          line: link.line,
          hint: actual
            ? 'Check path capitalization against ' +
              path.relative(docDir, actual).split(path.sep).join('/')
            : 'Check whether the target moved or is generated during the docs build.',
          message: `${link.image ? 'image' : 'link'} target "${rawPath}" doesn't exist`,
        });
        continue;
      }

      if (rawAnchor) {
        if (!anchorsByFile.has(target) && /\.(md|markdown)$/i.test(target)) {
          try {
            const real = fs.realpathSync(target);
            const rel = path.relative(fs.realpathSync(root), real);
            if (rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) continue;
            const info = fs.statSync(real);
            if (info.isFile() && info.size <= 300 * 1024)
              anchorsByFile.set(target, parseDoc(real).anchors);
          } catch {
            /* unreadable targets cannot be verified */
          }
        }
        const targetAnchors = anchorsByFile.get(target);
        if (targetAnchors && !matchAnchor(targetAnchors, rawAnchor)) {
          findings.push({
            detector: 'links',
            severity: 'broken',
            file: doc.file,
            line: link.line,
            message: `anchor "#${rawAnchor}" not found in ${rawPath}`,
            hint: nearestAnchor(targetAnchors, rawAnchor),
          });
        }
      }
    }
  }
  return findings;
}

function splitAnchor(url) {
  const i = url.indexOf('#');
  if (i === -1) return [url, null];
  return [url.slice(0, i), url.slice(i + 1)];
}

function decodeURIComponentSafe(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
