import assert from 'node:assert/strict';
import test from 'node:test';
import { runHarness } from '../src/harness.mjs';

const PRINT_ENV = 'process.stdout.write(JSON.stringify(process.env))';

// Runs a fake Claude Code that prints the environment it received. `parent` sets (or, with undefined, unsets)
// variables of this process for the duration of the test.
async function childEnv(t, parent) {
  const saved = Object.keys(parent).map((name) => [name, process.env[name]]);
  const apply = (entries) => {
    for (const [name, value] of entries) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
  t.after(() => apply(saved));
  apply(Object.entries(parent));
  const result = await runHarness({ infer: async () => ({}), isolated: true, capture: true,
    executable: process.execPath, args: ['-e', PRINT_ENV, '--'] });
  assert.equal(result.code, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('the terminal identity reaches Claude Code so Markdown links render as hyperlinks', async (t) => {
  const env = await childEnv(t, { TERM_PROGRAM: 'ghostty', TERM_PROGRAM_VERSION: '1.2.3' });
  assert.equal(env.TERM_PROGRAM, 'ghostty');
  assert.equal(env.TERM_PROGRAM_VERSION, '1.2.3');
});

test('an unset terminal identity is not invented', async (t) => {
  const env = await childEnv(t, { TERM_PROGRAM: undefined, TERM_PROGRAM_VERSION: undefined });
  assert.equal('TERM_PROGRAM' in env, false);
  assert.equal('TERM_PROGRAM_VERSION' in env, false);
});

test('other variables of the parent environment still stay out of Claude Code', async (t) => {
  const env = await childEnv(t, { TERM_PROGRAM: 'ghostty', CLAUDE_GEMINI_TEST_UNRELATED: 'parent-only' });
  assert.equal('CLAUDE_GEMINI_TEST_UNRELATED' in env, false);
});
