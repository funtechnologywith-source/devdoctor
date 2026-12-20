import fs from 'node:fs';
import { parseText } from './parse.js';

export function parseDoc(file) {
  return parseText(file, fs.readFileSync(file, 'utf8'));
}
