import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

const launcher = path.join(import.meta.dirname, '../bin/claude-gemini.mjs');

// A synthetic HOME with fake `agy` and `claude` that record any call other than the read-only ones the doctor makes.
async function machine(t) {
  const home = await realpath(await mkdtemp(path.join(tmpdir(), 'launcher-home-')));
  t.after(() => rm(home, { recursive: true, force: true }));
  const bin = path.join(home, 'fake-bin');
  await mkdir(bin);
  const fake = async (name, body) => { const file = path.join(bin, name); await writeFile(file, `#!/bin/sh\n${body}\n`); await chmod(file, 0o755); return file; };
  const agy = await fake('agy', `if [ "$1" = "models" ]; then printf 'gemini-4-neon-low\\tNeon\\ngemini-4-neon-high\\tNeon\\ngemini-4-neon-xhigh\\tNeon\\n'; exit 0; fi\ntouch "${home}/agy-was-run"`);
  const claude = await fake('claude', `if [ "$1" = "--version" ]; then echo "9.9.9 (fake)"; exit 0; fi\ntouch "${home}/claude-was-run"`);
  const run = (cwd, args) => spawnSync(process.execPath, [launcher, ...args], { cwd, encoding: 'utf8', timeout: 60_000,
    env: { PATH: '/usr/bin:/bin', HOME: home, LANG: 'en_US.UTF-8', CLAUDE_GEMINI_LOG: '0', CLAUDE_GEMINI_AGY_BIN: agy, CLAUDE_GEMINI_CLAUDE_BIN: claude } });
  return { home, run };
}

test('starting in the home folder fails once with WORKSPACE_CONTAINS_HOME before Claude Code or agy run', async (t) => {
  const { home, run } = await machine(t);
  const result = run(home, ['-p', 'synthetic prompt']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /inside a project folder.*\[WORKSPACE_CONTAINS_HOME\]/s);
  const left = await readdir(home);
  assert.ok(!left.includes('claude-was-run') && !left.includes('agy-was-run'), left.join(','));
});

test('the readiness check notes the home folder and points to a project folder; elsewhere it does not', async (t) => {
  const { home, run } = await machine(t);
  const atHome = run(home, ['--check']);
  assert.equal(atHome.status, 0, atHome.stdout + atHome.stderr);
  assert.match(atHome.stdout, /^! Working folder — .*project folder/m);
  assert.match(atHome.stdout, /Ready\. Run it inside a project folder: cd ~\/my-project && claude-gemini/);
  const project = path.join(home, 'project');
  await mkdir(project);
  const inProject = run(project, ['--check']);
  assert.equal(inProject.status, 0, inProject.stdout + inProject.stderr);
  assert.doesNotMatch(inProject.stdout, /Working folder/);
  assert.match(inProject.stdout, /Ready\. Run: claude-gemini$/m);
});
