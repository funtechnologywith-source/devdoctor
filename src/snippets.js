import { parse as babelParse } from '@babel/parser';

const JS_LANGS = new Set(['js', 'javascript', 'jsx', 'mjs', 'cjs', 'node']);
const TS_LANGS = new Set(['ts', 'typescript', 'tsx']);
/** Docs often use "..." or <angle-placeholders>; don't punish those blocks. */
function looksLikePlaceholder(code) {
  if (/^\s*(\.\.\.|…)\s*$/m.test(code)) return true;
  if (/<[a-z][\w-]*(\s+[\w-]+)*>/i.test(code) && !/=>/.test(code) && !/<\/|<[A-Z]/.test(code)) {
    // "<your-token>"-style placeholder (but not JSX/HTML)
    return true;
  }
  return false;
}

function checkJs(code, ts) {
  const plugins = ['jsx', 'importAttributes', ['decorators', { version: '2023-11' }]];
  if (ts) plugins.push('typescript');
  try {
    babelParse(code, {
      sourceType: 'unambiguous',
      errorRecovery: false,
      allowReturnOutsideFunction: true,
      allowAwaitOutsideFunction: true,
      allowUndeclaredExports: true,
      plugins,
    });
    return null;
  } catch (err) {
    return {
      message: String(err.message).replace(/\s*\(\d+:\d+\)\s*$/, ''),
      line: err.loc?.line ?? 0,
    };
  }
}

export { JS_LANGS, TS_LANGS, checkJs, looksLikePlaceholder };
