#!/usr/bin/env node
/**
 * Extracts shared KaTeX assets + structured per-mock JS bundles from all
 * pyq-mock-*.html files in this folder without modifying any original file.
 *
 * Outputs (works offline via file:// AND over HTTP):
 *   vendor/katex/katex.min.css       (with embedded woff2 fonts)
 *   vendor/katex/katex.min.js
 *   vendor/katex/auto-render.min.js
 *   data/catalog.js                  (window.__MOCK_CATALOG = [...])
 *   data/mocks/<key>.js              (window.__registerMock(key, payload))
 *
 * Re-run `node build-data.js` anytime you add or update mock HTML files.
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const KATEX_DIR = path.join(ROOT, 'vendor', 'katex');
const DATA_DIR = path.join(ROOT, 'data');
const MOCKS_DIR = path.join(DATA_DIR, 'mocks');

fs.mkdirSync(KATEX_DIR, { recursive: true });
fs.mkdirSync(MOCKS_DIR, { recursive: true });

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&minus;/g, '−')
    .replace(/&nbsp;/g, ' ');
}

function findHtmlFiles() {
  return fs
    .readdirSync(ROOT)
    .filter((f) => /^pyq-mock-.*\.html$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function extractKatexOnce(html) {
  // First <style> block contains full KaTeX CSS with base64 fonts
  const styleStart = html.indexOf('<style>');
  const styleEnd = html.indexOf('</style>', styleStart);
  if (styleStart === -1 || styleEnd === -1) {
    throw new Error('Could not locate KaTeX <style> block');
  }
  const katexCss = html.slice(styleStart + 7, styleEnd);

  // First 2 <script> blocks in the file are katex.min.js and auto-render.min.js
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (scripts.length < 3) {
    throw new Error('Expected at least 3 inline <script> blocks (KaTeX + auto-render + mock), found ' + scripts.length);
  }

  fs.writeFileSync(path.join(KATEX_DIR, 'katex.min.css'), katexCss, 'utf8');
  fs.writeFileSync(path.join(KATEX_DIR, 'katex.min.js'), scripts[0], 'utf8');
  fs.writeFileSync(path.join(KATEX_DIR, 'auto-render.min.js'), scripts[1], 'utf8');

  console.log(
    `Extracted shared KaTeX bundle: css=${Math.round(katexCss.length / 1024)}KB, ` +
      `katex=${Math.round(scripts[0].length / 1024)}KB, auto-render=${Math.round(scripts[1].length / 1024)}KB`
  );
}

function parseMock(filename) {
  const html = fs.readFileSync(path.join(ROOT, filename), 'utf8');
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/);
  const h1Match = html.match(/<h1>([\s\S]*?)<\/h1>/);
  const metaDescMatch = html.match(/<p class="meta">([\s\S]*?)<\/p>/);

  const lastScriptStart = html.lastIndexOf('<script>');
  const lastScriptEnd = html.lastIndexOf('</script>');
  if (lastScriptStart === -1 || lastScriptEnd === -1) {
    throw new Error(`Missing mock script block in ${filename}`);
  }
  const script = html.slice(lastScriptStart + 8, lastScriptEnd);
  const lines = script.split(/\r?\n/);

  const keyLine = lines.find((l) => l.startsWith('const KEY='));
  const timeLine = lines.find((l) => l.startsWith('const TOTAL_TIME='));
  const negLine = lines.find((l) => l.startsWith('const NEG='));
  const metaLine = lines.find((l) => l.startsWith('const MOCK_META='));
  const qLine = lines.find((l) => l.startsWith('const Q='));

  if (!keyLine || !timeLine || !metaLine || !qLine) {
    throw new Error(`Unexpected script format in ${filename}`);
  }

  const key = keyLine.match(/['"]([^'"]+)['"]/)[1];
  const totalTime = Number(timeLine.slice('const TOTAL_TIME='.length).replace(/;\s*$/, ''));
  const neg = negLine ? Number(negLine.slice('const NEG='.length).replace(/;\s*$/, '')) : -0.25;
  const meta = JSON.parse(metaLine.slice('const MOCK_META='.length).replace(/;\s*$/, ''));
  const questions = JSON.parse(qLine.slice('const Q='.length).replace(/;\s*$/, ''));

  const h1 = decodeHtmlEntities(h1Match ? h1Match[1] : titleMatch ? titleMatch[1] : key);
  const description = decodeHtmlEntities(metaDescMatch ? metaDescMatch[1] : '');

  // Derive authoritative mock number from key/filename (fixes mock 16 metadata typo where mockNumber=13)
  const numFromKey = (key.match(/mock-(\d+)/i) || [])[1];
  const numFromTitle = (h1.match(/Mock\s+(\d+)/i) || [])[1];
  const mockNumber = Number(numFromTitle || numFromKey || meta.mockNumber || 0);

  const isSubject = /Subject Mock/i.test(h1);
  const type = isSubject ? 'subject' : 'full';

  // Extract subject label for subject mocks, e.g. "AE-20 Surveying (2/2)"
  let subjectCode = null;
  let subjectName = 'All 20 Topics';
  let partLabel = null;
  if (isSubject) {
    const subjMatch = h1.match(/—\s*(AE-\d+)\s+([^—()]+?)(?:\s*\(([^)]+)\))?\s*—/);
    if (subjMatch) {
      subjectCode = subjMatch[1].trim();
      subjectName = subjMatch[2].trim();
      partLabel = subjMatch[3] ? subjMatch[3].trim() : null;
    } else if (questions[0]) {
      subjectCode = questions[0].subject || null;
      subjectName = questions[0].topicTag || 'Subject Mock';
    }
  }

  // Extract readable date from title
  const dateLabelMatch = h1.match(/—\s*([A-Za-z]{3}\s+)?(\d{1,2}\s+[A-Za-z]{3}\s+\d{4})$/);
  const dateLabel = dateLabelMatch ? dateLabelMatch[0].replace(/^—\s*/, '').trim() : meta.date || '';

  // Compute difficulty & figure counts
  const difficulty = { easy: 0, medium: 0, hard: 0 };
  let figureCount = 0;
  let numericalCount = 0;
  const subjectsSet = new Set();
  const topicsSet = new Set();

  for (const q of questions) {
    const d = q.difficulty || 'easy';
    difficulty[d] = (difficulty[d] || 0) + 1;
    if (q.figureImg) figureCount++;
    if (q.isNumerical) numericalCount++;
    if (q.subject) subjectsSet.add(q.subject);
    if (q.topicTag) topicsSet.add(q.topicTag);
  }

  // Clean display title
  const shortTitle = isSubject
    ? `${subjectName}${partLabel ? ` (${partLabel})` : ''}`
    : `Full Mock ${mockNumber}${meta.version && /v2/i.test(meta.version) ? ' (v2)' : ''}`;

  const catalogEntry = {
    key,
    filename,
    mockNumber,
    type,
    title: h1,
    shortTitle,
    description,
    subjectCode,
    subjectName,
    partLabel,
    date: meta.date || '',
    dateLabel,
    version: meta.version || null,
    totalQuestions: questions.length,
    durationSeconds: totalTime,
    durationMinutes: Math.round(totalTime / 60),
    neg,
    figureCount,
    numericalCount,
    difficulty,
    subjectCount: subjectsSet.size,
    topics: [...topicsSet],
  };

  return { key, catalogEntry, meta, questions };
}

function main() {
  const files = findHtmlFiles();
  if (!files.length) {
    console.error('No pyq-mock-*.html files found in', ROOT);
    process.exit(1);
  }

  // Extract KaTeX once from first mock
  const firstHtml = fs.readFileSync(path.join(ROOT, files[0]), 'utf8');
  extractKatexOnce(firstHtml);

  const byKey = new Map();
  const duplicates = [];

  for (const f of files) {
    const parsed = parseMock(f);
    if (byKey.has(parsed.key)) {
      const prev = byKey.get(parsed.key);
      duplicates.push({ skipped: f, kept: prev.catalogEntry.filename, key: parsed.key });
      // Prefer filename without duplicate copy suffix if previous had one
      if (/\(\d+\)\.html$/i.test(prev.catalogEntry.filename) && !/\(\d+\)\.html$/i.test(f)) {
        byKey.set(parsed.key, parsed);
      }
      continue;
    }
    byKey.set(parsed.key, parsed);
  }

  const entries = [...byKey.values()].sort((a, b) => {
    if (a.catalogEntry.mockNumber !== b.catalogEntry.mockNumber) {
      return a.catalogEntry.mockNumber - b.catalogEntry.mockNumber;
    }
    return a.key.localeCompare(b.key);
  });

  // Write individual mock data scripts (safe offline loading via <script>)
  let totalBytes = 0;
  let totalQuestions = 0;
  for (const item of entries) {
    const outPath = path.join(MOCKS_DIR, `${item.key}.js`);
    const payload = {
      key: item.key,
      meta: item.catalogEntry,
      questions: item.questions,
    };
    const content = `window.__registerMock(${JSON.stringify(item.key)},${JSON.stringify(payload)});\n`;
    fs.writeFileSync(outPath, content, 'utf8');
    totalBytes += content.length;
    totalQuestions += item.questions.length;
  }

  // Write catalog
  const catalog = entries.map((e) => e.catalogEntry);
  const catalogJs =
    `window.__MOCK_CATALOG=${JSON.stringify(catalog)};\n`;
  fs.writeFileSync(path.join(DATA_DIR, 'catalog.js'), catalogJs, 'utf8');

  console.log(`Built ${catalog.length} unique mocks (${totalQuestions} questions total).`);
  console.log(`Catalog: ${(catalogJs.length / 1024).toFixed(1)} KB | Mock bundles total: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  if (duplicates.length) {
    console.log('Deduplicated copies:');
    for (const d of duplicates) {
      console.log(`  - skipped "${d.skipped}" (same key "${d.key}" as "${d.kept}")`);
    }
  }
}

main();
