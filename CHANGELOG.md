# Changelog

## 0.2.2 — 2026-12-08

### Fixed
- Starting `claude-gemini` in your home folder (where a new terminal opens) no longer leaves Claude Code retrying for minutes with no answer. The sandbox hid the working folder from the Antigravity CLI, which then could not read its own settings in `~/.gemini` and exited at once. The launcher now refuses to start there with `WORKSPACE_CONTAINS_HOME` and says what to do, and `claude-gemini --check` adds a note.
- An Antigravity CLI that is not signed in is reported once as `AGY_AUTH_REQUIRED` ("run agy to sign in"), instead of `AGY_INVALID_RESULT`, or `AGY_INFERENCE_FAILED` with retries when persistent sessions are off.

### Changed
- Installing needs neither git nor `sudo`: the quick start installs the release tarball into `~/.local/bin` with `npm install -g --prefix ~/.local`. The previous `github:` form failed on a Mac without Xcode's command line tools.
- The quick start covers Node.js, the PATH line both official installers ask for, how to leave `agy` after signing in, and starting inside a project folder. A new "Install with a coding agent" section gives agents the steps and the points where they must stop for the user.

## 0.2.1 — 2026-12-08

### Fixed
- Markdown links in answers render as clickable hyperlinks instead of `label (url)`. The launcher now passes the terminal's identity (`TERM_PROGRAM`, `TERM_PROGRAM_VERSION`) to Claude Code, which needs it to detect hyperlink support.
- The `haiku` route works again. It pointed at `gemini-3.8-flash-low`, which `agy models` no longer lists, so every `haiku` request failed; it now uses `gemini-4-neon-low`, the same model as `sonnet` ([measurement](docs/performance.md)).
- A route whose model your account does not offer fails once with `AGY_MODEL_UNAVAILABLE` and says how to fix it, instead of `AGY_INVALID_RESULT`.
- Claude Code's `xhigh` effort level is accepted; it used to end every request with a bare `OUTPUT_CONFIG_UNSUPPORTED`, which now carries a hint for levels the adapter still does not know.
- Pasting or reading a few images no longer ends the session with "Request too large (max 32MB)". The bridge rejected any request above 2 MB, although images are replaced by a placeholder before reaching Gemini; it now accepts up to 32 MB, the limit that message states.

### Changed
- The quick start installs the adapter with one command (`npm install -g github:roanalytics/claudecode-gemini-adapter`), names the official installers of Claude Code and the Antigravity CLI, and describes Claude Code's first-run screens.
- The notice in both READMEs states Google's position plainly: using the signed-in Antigravity CLI behind a third-party coding agent is not allowed on consumer plans and can lead to account suspension or termination.

## 0.2.0 — 2026-11-26

First public release under the name **claudecode-gemini-adapter** (previously an internal prototype). The command stays `claude-gemini`.

### Added
- **Persistent sessions.** One sandboxed Antigravity process per Claude conversation or subagent; after the first turn only new messages are sent.
- **`claude-bridge` agent** with no tools, MCP servers, skills or plugins: Antigravity's own baseline drops from 12,929 to 5,097 input tokens per call.
- **Lean profile** (`config/lean-filters.json`, `--full-context`, `CLAUDE_GEMINI_LEAN_FILTERS`) and per-session de-duplication of repeated system paragraphs.
- **Doctor** (`claude-gemini --check [--json]`): platform, Node, Claude Code, Antigravity CLI, sign-in, profile, model routing, log path.
- **Portability:** binary discovery (`~/.local/bin`, `PATH`, `CLAUDE_GEMINI_CLAUDE_BIN` / `CLAUDE_GEMINI_AGY_BIN`), generic sandbox deny list plus `CLAUDE_GEMINI_DENY_READ`, route overrides (`CLAUDE_GEMINI_MODEL_*`), readable startup errors.
- **Request log** (`~/Library/Logs/claudecode-gemini-adapter/bridge.jsonl`, no prompt text, tagged with `pid` for multi-instance debugging), request queue, configurable concurrency (`CLAUDE_GEMINI_MAX_CONCURRENT`, `CLAUDE_GEMINI_MAX_SESSIONS`), local `count_tokens` estimate, `--gemini-timeout`.
- Live canaries and checks: `canary:sessions`, `canary:features`, `canary:stress` (multi-instance parallel stress test), `smoke:sessions`, `smoke:errors`, `bench:live`, `verify:install`; fixtures for a persistent fake `agy` and an MCP server with 150 tools.
- Documentation set: getting started, usage, configuration, architecture, security, performance, compatibility, testing & regression, troubleshooting, contributing.

### Changed
- **Failures that cannot succeed return once.** They use HTTP 502 with `x-should-retry: false` because Claude Code retries 400/401/403/404/422 regardless of the header (400 cost 4 requests, 401/403 cost 9).
- The Antigravity timeout is detected (`AGY_TIMEOUT`) instead of surfacing as an invalid result; the per-turn timeout defaults to 600 s and Claude Code's API timeout follows it.
- Messages are rendered as tagged text and capped at 153,600 characters; larger first turns are split. Antigravity silently truncates above about 192,000.
- `sonnet` routes to `gemini-4-neon-low` (matched 16/16 quality on the 3-module benchmark at 1.8× the speed of `neon-medium`) and `haiku` routes to `gemini-3.8-flash-low` (about 2 s per follow-up turn).
- Antigravity settings that cannot weaken isolation ("always allow" entries, `always-proceed`, MCP servers, global customizations) are notes, not errors. Only billing/identity settings (`useG1Credits`, `modelProvider`) stop the launcher.
- Answers are parsed tolerantly (fences, noise, duplicates, common tool-call shapes); invalid or empty answers get one repair turn.

### Fixed
- A Gemini answer with unescaped quotes in code (for example in an `Edit` input) used to be shown as raw JSON and nothing ran. A lenient JSON reader now repairs the usual mistakes, one repair turn follows if that fails, and a broken envelope is never displayed as text (`INVALID_MODEL_JSON` after a second failure).
- Token usage in persistent sessions was inflated because Antigravity reports output and cache-read tokens as session running totals; per-request usage is now computed from the differences.
- Claude Code's plan mode failed with `UNSUPPORTED_REQUEST_FIELD` (it sends a `safeguards` field). Unknown request fields, unknown content blocks, server tools (web search) and unfamiliar JSON Schema keywords are now tolerated and recorded in the log instead of failing every request.
- Images and documents returned by tools (for example Claude's `Read` on a PNG) no longer poison the rest of the conversation: they are accepted and rendered as placeholders.
- Requests with more than 128 tools that are not deferred are accepted.
- Request validation errors no longer trigger retry storms.

### Removed
- The prototype adapter built on the retired Gemini CLI (`runtime/`, login helper, legacy transport and vision code) and the MCP delegation experiment. They remain in git history under the tag `legacy-gemini-cli`.

## 0.1.0

Initial prototype: Anthropic Messages endpoint in front of a one-shot Antigravity subprocess per request.
