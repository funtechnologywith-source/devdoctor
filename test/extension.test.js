import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import vm from 'node:vm';
import { createRequire } from 'node:module';

test('VS Code diagnostics update from unsaved edits and clear on close', async () => {
  const { outputFiles } = await build({
    entryPoints: ['extension/main.js'],
    write: false,
    bundle: true,
    external: ['vscode'],
    platform: 'node',
  });
  let items = [],
    change,
    close;
  const doc = {
    uri: 'file:///readme.md',
    languageId: 'markdown',
    fileName: 'README.md',
    getText: () => '[a](#missing)',
    lineAt: (i) => ({ range: i }),
  };
  const api = {
    workspace: {
      textDocuments: [doc],
      onDidOpenTextDocument() {},
      onDidChangeTextDocument(fn) {
        change = fn;
      },
      onDidCloseTextDocument(fn) {
        close = fn;
      },
    },
    languages: {
      createDiagnosticCollection: () => ({
        set(_, list) {
          items = list;
        },
        delete() {
          items = [];
        },
      }),
    },
    Diagnostic: class {
      constructor(range, text) {
        this.range = range;
        this.text = text;
      }
    },
    DiagnosticSeverity: { Warning: 1 },
  };
  const module = { exports: {} };
  vm.runInNewContext(outputFiles[0].text, {
    module,
    require: (id) => (id === 'vscode' ? api : createRequire(import.meta.url)(id)),
    setTimeout,
    clearTimeout,
    process,
    URL,
    TextDecoder,
    TextEncoder,
    Buffer,
  });
  module.exports.activate({ subscriptions: [] });
  await new Promise((r) => setTimeout(r, 430));
  assert.equal(items.length, 1);
  assert.match(items[0].text, /missing/);
  doc.getText = () => '# Missing\n\n[a](#missing)';
  change({ document: doc });
  await new Promise((r) => setTimeout(r, 430));
  assert.equal(items.length, 0);
  close(doc);
  assert.equal(items.length, 0);
});
