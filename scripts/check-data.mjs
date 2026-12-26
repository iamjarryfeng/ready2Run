#!/usr/bin/env node
/**
 * Validate dictionary and cloze-sentence data files.
 * Usage: npm run check
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DICT_DIR = path.join(ROOT, 'data', 'dicts');
const SENT_DIR = path.join(ROOT, 'data', 'sentences');

let errors = 0;
function fail(msg) {
  errors++;
  console.error('  ✗ ' + msg);
}

const dicts = JSON.parse(fs.readFileSync(path.join(DICT_DIR, 'index.json'), 'utf8'));
const sentenceIndex = JSON.parse(fs.readFileSync(path.join(SENT_DIR, 'index.json'), 'utf8'));
const sentenceIds = new Set(sentenceIndex.map((s) => s.id));

console.log(`Checking ${dicts.length} dictionaries…`);
let totalWords = 0;
let totalSentences = 0;

for (const meta of dicts) {
  const file = path.join(DICT_DIR, meta.file);
  if (!fs.existsSync(file)) {
    fail(`${meta.id}: missing ${meta.file}`);
    continue;
  }
  const words = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(words) || words.length !== meta.count) {
    fail(`${meta.id}: count mismatch (index=${meta.count}, file=${words.length})`);
  }
  const seen = new Set();
  for (const w of words) {
    if (typeof w.name !== 'string' || !w.name.trim()) fail(`${meta.id}: invalid word name`);
    if (!Array.isArray(w.trans) || !w.trans.length) fail(`${meta.id}: "${w.name}" has no translation`);
    const key = w.name.toLowerCase();
    if (seen.has(key)) fail(`${meta.id}: duplicate word "${w.name}"`);
    seen.add(key);
  }
  totalWords += words.length;

  if (sentenceIds.has(meta.id)) {
    const sentFile = path.join(SENT_DIR, meta.id + '.json');
    if (!fs.existsSync(sentFile)) {
      fail(`${meta.id}: missing sentence file`);
    } else {
      const items = JSON.parse(fs.readFileSync(sentFile, 'utf8'));
      for (const q of items) {
        if (!q.word || !q.answer || !q.en || !q.zh) fail(`${meta.id}: sentence item missing fields`);
        if (!seen.has(q.word.toLowerCase())) fail(`${meta.id}: sentence word "${q.word}" not in dictionary`);
      }
      totalSentences += items.length;
      console.log(`  ✓ ${meta.id.padEnd(7)} ${String(words.length).padStart(5)} words · ${String(items.length).padStart(5)} cloze questions`);
    }
  } else {
    console.log(`  ✓ ${meta.id.padEnd(7)} ${String(words.length).padStart(5)} words`);
  }
}

// Example sentences (typing page)
const EXAMPLE_DIR = path.join(ROOT, 'data', 'examples');
for (const meta of dicts) {
  const exFile = path.join(EXAMPLE_DIR, meta.id + '.json');
  if (!fs.existsSync(exFile)) {
    fail(`${meta.id}: missing examples file`);
    continue;
  }
  const ex = JSON.parse(fs.readFileSync(exFile, 'utf8'));
  for (const [word, item] of Object.entries(ex)) {
    if (!item.en || !item.zh) fail(`${meta.id}: example for "${word}" missing en/zh`);
  }
}
console.log(`\nTotal: ${totalWords} words, ${totalSentences} cloze questions`);
if (errors) {
  console.error(`\n✗ ${errors} problem(s) found`);
  process.exit(1);
}
console.log('✓ All data files look good');
