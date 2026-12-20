import * as vscode from 'vscode';
import { preview } from '../src/preview.js';
export function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection('devdoctor');
  const timers = new Map();
  function clear(doc) {
    clearTimeout(timers.get(doc));
    timers.delete(doc);
    diagnostics.delete(doc.uri);
  }
  function lint(doc) {
    clear(doc);
    if (doc.languageId !== 'markdown') return;
    timers.set(
      doc,
      setTimeout(() => {
        timers.delete(doc);
        if (doc.isClosed) return;
        const text = doc.getText();
        if (text.length > 307200) return;
        const items = preview(doc.fileName, text).map((i) => {
          const range = doc.lineAt(i.line - 1).range;
          const d = new vscode.Diagnostic(
            range,
            i.message + '. ' + i.hint,
            vscode.DiagnosticSeverity.Warning,
          );
          d.source = 'devdoctor';
          return d;
        });
        diagnostics.set(doc.uri, items);
      }, 350),
    );
  }
  const ws = vscode.workspace;
  context.subscriptions.push(
    diagnostics,
    ws.onDidOpenTextDocument(lint),
    ws.onDidChangeTextDocument((e) => lint(e.document)),
    ws.onDidCloseTextDocument(clear),
    {
      dispose() {
        for (const id of timers.values()) clearTimeout(id);
      },
    },
  );
  ws.textDocuments.forEach(lint);
}
