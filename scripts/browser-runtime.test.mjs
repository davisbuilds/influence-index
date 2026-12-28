import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { assertPatchedVersion } from './browser-runtime.cjs';

const require = createRequire(import.meta.url);

test('reject vulnerable and unidentifiable browser versions', () => {
  for (const version of ['156.0.8078.4', '156.0.8078.78', '145.0.7632.6', '', 'Chrome/156.0.8078.80', '157.0']) {
    assert.throws(() => assertPatchedVersion(version));
  }
});
test('accept the fixed boundary and subsequent releases', () => {
  for (const version of ['156.0.8078.79', '156.0.8078.80', '157.0.8103.39']) {
    assert.doesNotThrow(() => assertPatchedVersion(version));
  }
});
test('PLAYWRIGHT_CHROME_EXECUTABLE_PATH selects the browser executable', (t) => {
  const variable = 'PLAYWRIGHT_CHROME_EXECUTABLE_PATH';
  const original = process.env[variable];
  t.after(() => {
    if (original === undefined) delete process.env[variable];
    else process.env[variable] = original;
  });
  const executableFor = (value) => {
    if (value === undefined) delete process.env[variable];
    else process.env[variable] = value;
    delete require.cache[require.resolve('./browser-runtime.cjs')];
    return require('./browser-runtime.cjs').browserUse.launchOptions.executablePath;
  };
  assert.equal(executableFor('/opt/chrome-for-testing/chrome'), '/opt/chrome-for-testing/chrome');
  assert.equal(executableFor(''), undefined);
  assert.equal(executableFor(undefined), undefined);
});
