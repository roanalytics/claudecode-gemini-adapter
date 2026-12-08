# Getting started

This guide takes you from nothing to a working `claude-gemini` session. Budget about ten minutes, most of it installing the two programs the adapter connects. Using a coding agent instead? See [install with a coding agent](../README.md#install-with-a-coding-agent).

Read the notice at the top of the [README](../README.md) first: Google does not allow this use on consumer plans.

## 1. Check the basics

```sh
sw_vers -productName      # macOS
node --version            # v22 or newer
```

If Node.js is missing or older, install it with the macOS installer from [nodejs.org](https://nodejs.org), or with `brew install node` if you already have Homebrew (Homebrew itself needs Xcode's command line tools). The adapter needs neither git nor those tools.

Linux and Windows are not supported: isolation relies on macOS `sandbox-exec`.

## 2. Install Claude Code

Use the official installer ([other ways to install](https://docs.anthropic.com/en/docs/claude-code/overview)):

```sh
curl -fsSL https://claude.ai/install.sh | bash
```

It installs `claude` into `~/.local/bin`. If `command -v claude` finds nothing afterwards, add that folder to your PATH once, as the installer suggests:

```sh
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
claude --version
```

You do **not** need to sign in to an Anthropic account to run Claude Code through this adapter; it talks to a local endpoint instead of Anthropic's API.

## 3. Install the Antigravity CLI and sign in

Install the CLI with Google's installer ([guide](https://antigravity.google/docs/getting-started/#download-and-install)). It also installs into `~/.local/bin`, so the PATH line above covers it:

```sh
curl -fsSL https://antigravity.google/cli/install.sh | bash
agy --version
```

Then start it once in your own terminal and sign in with your Google account; it opens your browser. When the sign-in is done, exit with Ctrl+D (or Ctrl+C twice):

```sh
agy
```

Confirm that your account can list models:

```sh
agy models
```

You should see ids such as `gemini-4-neon-low`. The adapter reuses this login through the official CLI's own credential helper; it never reads or copies credentials.

## 4. Install the adapter

```sh
npm install -g --prefix ~/.local https://github.com/roanalytics/claudecode-gemini-adapter/archive/refs/tags/v0.2.2.tar.gz
```

This installs the release tarball and puts the `claude-gemini` command in `~/.local/bin`, next to `claude` and `agy`. It needs neither git nor `sudo`, whichever way Node.js was installed. There is nothing else to install: the adapter has no runtime dependencies.

To work from a checkout you can edit instead (this needs git):

```sh
git clone https://github.com/roanalytics/claudecode-gemini-adapter.git
cd claudecode-gemini-adapter
npm link
```

`npm link` points the command at this checkout, so keep the folder in place. Without npm's global bin directory on your `PATH`, use a symlink from the checkout instead:

```sh
mkdir -p ~/.local/bin
ln -sfn "$PWD/bin/claude-gemini.mjs" ~/.local/bin/claude-gemini
```

## 5. Verify

```sh
claude-gemini --check
```

Expected output on a healthy machine:

```text
✓ macOS with sandbox-exec — darwin
✓ Node.js 22 or newer — 22.x.x
✓ Claude Code found — /path/to/claude (2.1.x (Claude Code))
✓ Antigravity CLI (agy) found — /path/to/agy
✓ Antigravity signed in — 20 models available
✓ Antigravity profile — no conflicting settings
✓ Model routing — fable=gemini-4-neon-xhigh opus=gemini-4-neon-high sonnet=gemini-4-neon-low haiku=gemini-4-neon-low
✓ Concurrency — maxConcurrent=4 maxSessions=6
✓ Request log — ~/Library/Logs/claudecode-gemini-adapter/bridge.jsonl

Ready. Run: claude-gemini
```

Each line is one requirement:

| Mark | Meaning |
|---|---|
| `✓` | Fine |
| `!` | A note that does not block you (for example Antigravity "always allow" entries, global customizations, or running the check in your home folder; see [troubleshooting](troubleshooting.md#profile-notes)) |
| `✗` | Blocks the adapter; the text after the dash says how to fix it. Before you sign in, "Antigravity signed in" is `✗` |

Use `claude-gemini --check --json` for machine-readable output.

### Programs installed in unusual places

The adapter looks for `claude` and `agy` in `~/.local/bin`, then in every directory of your `PATH` (this covers npm global, Homebrew and nvm installs when your shell has them on `PATH`). If yours live elsewhere, say so explicitly:

```sh
export CLAUDE_GEMINI_CLAUDE_BIN="/full/path/to/claude"
export CLAUDE_GEMINI_AGY_BIN="/full/path/to/agy"
```

## 6. First run

Start it inside a project folder. It refuses to start in your home folder (`WORKSPACE_CONTAINS_HOME`), because the sandbox hides the working folder from the Antigravity CLI, which keeps its settings in `~/.gemini`.

```sh
cd ~/my-project
claude-gemini
```

The first time, Claude Code asks for a theme, shows its security notes and asks whether you trust the folder. Pick **Yes, I trust this folder**; the default is **No, exit**. It does not ask you to sign in to Anthropic.

Ask something that needs a tool, for example "Read README.md and summarize it in two lines". You should see Claude Code ask for or use its `Read` tool as usual, with Gemini writing the answer. A warning such as `[claude-code:unrecognized_model]` is expected and harmless: Claude Code does not know Gemini model ids.

For a one-shot check without the interactive UI:

```sh
claude-gemini -p "Reply with OK" --output-format json
```

## Updating

Run the install command from the [README](../README.md#quick-start) again; it names the latest release. In a checkout, run `git pull` instead. Then:

```sh
claude-gemini --check
```

A session that was already running keeps the old code. Exit it and start `claude-gemini` again.

## Uninstalling

```sh
npm uninstall -g --prefix ~/.local claudecode-gemini-adapter   # or, for a checkout: rm ~/.local/bin/claude-gemini
rm -rf ~/Library/Logs/claudecode-gemini-adapter
```

If you cloned the repository, delete that folder too. The adapter writes nothing else outside temporary directories, which it removes on exit.

## Next steps

- [Usage](usage.md): headless runs, subagents, MCP, sessions, model tips
- [Configuration](configuration.md): flags and environment variables
- [Troubleshooting](troubleshooting.md): error codes and fixes
