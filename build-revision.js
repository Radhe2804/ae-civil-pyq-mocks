#!/usr/bin/env node
/**
 * Builds `data/revision.js` containing EVERY unique PYQ across all 39 mocks:
 *   - Subject (AE-1..AE-20) & Topic name
 *   - Key Formula / Core Rule (LaTeX preserved)
 *   - Final Value (when present)
 *   - Exam Trap warning
 *   - Stem Note (when present)
 *   - Source Paper / Date / Q#
 *   - Compact stem preview for 1-tap verification
 *
 * ZERO base64 images are copied so the entire 2,682-point dataset stays tiny & instant.
 * Re-run `node build-revision.js` anytime after running `node build-data.js`.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const catCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data', 'catalog.js'), 'utf8'), catCtx);
const catalog = catCtx.window.__MOCK_CATALOG;

const seen = new Set();
const subjectsMap = {};
const items = [];

for (const entry of catalog) {
  const ctx = { window: { __registerMock(k, p) { this.__p = p; } } };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data', 'mocks', `${entry.key}.js`), 'utf8'), ctx);
  const questions = ctx.window.__p.questions || [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const sig =
      String(q.stem || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 140) +
      '|' +
      (q.source ? `${q.source.paper}|${q.source.qNumber}` : `${entry.key}|${i}`);
    if (seen.has(sig)) continue;
    seen.add(sig);

    const subj = q.subject || entry.subjectCode || 'AE-0';
    const subjName = q.topicTag || entry.subjectName || subj;
    if (!subjectsMap[subj]) {
      subjectsMap[subj] = {
        code: subj,
        name: subjName,
        total: 0,
        numerical: 0,
        formulas: 0,
        traps: 0,
        hard: 0,
      };
    }

    const formula = String(q.keyFormula || '').trim();
    const trap = String(q.trap || '').trim();
    const finalValue = q.finalValue != null ? String(q.finalValue).trim() : '';
    const note = q.stemNote != null ? String(q.stemNote).trim() : '';
    const hasMath = /\$|=|\\frac|\\sqrt|\\times|\\sum|\\int|\\pi|\\sigma|\\tau|\\gamma|\\theta|\\Delta|\\mu/.test(formula);
    const isNum = !!q.isNumerical;
    const diff = q.difficulty || 'easy';

    subjectsMap[subj].total++;
    if (isNum) subjectsMap[subj].numerical++;
    if (hasMath) subjectsMap[subj].formulas++;
    if (trap) subjectsMap[subj].traps++;
    if (diff === 'hard') subjectsMap[subj].hard++;

    // Keep answer option text compact so Flashcards can reveal the exact answer
    const ansText = Array.isArray(q.options) && q.correctIdx != null ? String(q.options[q.correctIdx] || '') : '';

    items.push({
      id: `${entry.key}#${i}`,
      s: subj,
      k: entry.key,
      qi: i,
      f: formula,
      v: finalValue,
      t: trap,
      n: note || undefined,
      q: String(q.stem || '').trim(),
      a: ansText,
      num: isNum ? 1 : 0,
      m: hasMath ? 1 : 0,
      d: diff === 'hard' ? 2 : diff === 'medium' ? 1 : 0,
      src: q.source
        ? `${q.source.paper || ''}${q.source.qNumber ? ` · Q${q.source.qNumber}` : ''}`
        : entry.shortTitle,
    });
  }
}

// Sort subjects AE-1 -> AE-20
const subjects = Object.values(subjectsMap).sort((a, b) => {
  const na = parseInt(a.code.replace(/\D/g, ''), 10) || 999;
  const nb = parseInt(b.code.replace(/\D/g, ''), 10) || 999;
  return na - nb;
});

// Sort items by subject order, then formulas/hard first for fast revision
const subjOrder = new Map(subjects.map((s, idx) => [s.code, idx]));
items.sort((a, b) => {
  const sa = subjOrder.get(a.s) ?? 999;
  const sb = subjOrder.get(b.s) ?? 999;
  if (sa !== sb) return sa - sb;
  if (a.m !== b.m) return b.m - a.m;
  if (a.num !== b.num) return b.num - a.num;
  if (a.d !== b.d) return b.d - a.d;
  return 0;
});

const out = `window.__REVISION_DATA=${JSON.stringify({ subjects, items })};\n`;
const outPath = path.join(ROOT, 'data', 'revision.js');
fs.writeFileSync(outPath, out, 'utf8');

console.log(`Built data/revision.js: ${subjects.length} subjects, ${items.length} unique PYQ points, ${(out.length / 1024).toFixed(1)} KB`);
