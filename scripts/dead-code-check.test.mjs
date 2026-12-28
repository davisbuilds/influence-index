import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./dead-code-check.mjs', import.meta.url));

function checkProject(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-code-check-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const copy = path.join(root, 'scripts', 'dead-code-check.mjs');
  fs.mkdirSync(path.dirname(copy));
  fs.copyFileSync(script, copy);
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  return spawnSync(process.execPath, [copy], { encoding: 'utf8' });
}

test('passes a project whose exports and source files are all used', (t) => {
  const result = checkProject(t, {
    'src/app/page.tsx': [
      'import { sharedValue, renamedHelper, plainHelper } from "@/lib/shared";',
      'export default function Page() { return sharedValue + renamedHelper() + plainHelper(); }',
    ].join('\n'),
    'src/lib/shared.ts': [
      'export const sharedValue = 1;',
      'function localHelper() { return 2; }',
      'function plainHelper() { return 3; }',
      'export { localHelper as renamedHelper, plainHelper };',
    ].join('\n'),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Dead code check passed\./);
});

test('reports exports nothing references, under their exported names', (t) => {
  const result = checkProject(t, {
    'src/app/page.tsx': [
      'import { usedValue } from "../lib/values";',
      'export default function Page() { return usedValue; }',
    ].join('\n'),
    'src/lib/values.ts': [
      'export const usedValue = 1;',
      'const strayValue = 2;',
      'const hiddenValue = 3;',
      'export { strayValue, hiddenValue as aliasedValue };',
    ].join('\n'),
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Found 2 unreferenced export\(s\)/);
  assert.match(result.stderr, /src\/lib\/values\.ts::strayValue\n/);
  assert.match(result.stderr, /src\/lib\/values\.ts::aliasedValue\n/);
  assert.doesNotMatch(result.stderr, /::(?:usedValue|hiddenValue)/);
});

test('reports source files nothing imports', (t) => {
  const result = checkProject(t, {
    'src/app/page.tsx': [
      'import { formatName } from "@/lib/format";',
      'export default function Page() { return formatName("a"); }',
    ].join('\n'),
    'src/lib/format.ts': 'export function formatName(value: string) { return value.trim(); }',
    'src/lib/format-old.ts': 'export function formatName(value: string) { return value; }',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Found 1 orphaned source file\(s\)/);
  assert.match(result.stderr, /src\/lib\/format-old\.ts\n/);
  assert.doesNotMatch(result.stderr, /src\/lib\/format\.ts/);
});
