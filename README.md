# claudecode-gemini-adapter

**Use Claude Code with Gemini models through your own Antigravity CLI login.**
Claude Code keeps running your tools, permissions, subagents and slash commands. Gemini only supplies the model's answers.

[Español](README.es.md) · [Getting started](docs/getting-started.md) · [Usage](docs/usage.md) · [Configuration](docs/configuration.md) · [Architecture](docs/architecture.md) · [Troubleshooting](docs/troubleshooting.md)

> **Unofficial project. Read this before you use it.** It is not affiliated with, endorsed by or supported by Anthropic or Google. It starts the official `agy` (Antigravity CLI) program with your own signed-in account, as the model behind Claude Code. **Google says this is not allowed on consumer plans** (Free, Google AI Plus, Pro and Ultra). Its [FAQ](https://antigravity.google/docs/faq#can-i-use-third-party-software-such-as-claude-code-openclaw-or-opencode-with-my-antigravity-account) forbids repurposing Antigravity "as a raw model proxy for an external agent loop or inference backend", and a [forum clarification](https://discuss.ai.google.dev/t/clarification-on-consumer-plan-policy-for-invoking-official-agy-via-local-subprocess/189905/2) states that wrapping `agy` inside a third-party coding agent such as Claude Code violates the Terms of Service and "can result in account suspension or termination", even when the official binary is unmodified and no credentials are extracted. For third-party agents Google recommends a Gemini Enterprise or Google AI Studio API key, which this adapter does not use. If you use it, you accept that risk to your Google account. macOS only.

## What it does

```mermaid
flowchart LR
    You([You]) --> CC["Claude Code<br/>tools · permissions · subagents"]
    CC -- "Anthropic Messages API<br/>(loopback, per-run token)" --> BR["Bridge<br/>validate · route · retry rules"]
    BR --> POOL["Session pool<br/>one agy process per conversation"]
    POOL -- "only new messages<br/>(NDJSON on stdin)" --> AGY["Official agy CLI<br/>macOS sandbox · no native tools"]
    AGY --> G(["Gemini"])
    G -. "text or tool_use proposal" .-> CC
```

1. `claude-gemini` starts Claude Code against a temporary local Messages endpoint.
2. The bridge turns each request into text for a long-lived, sandboxed `agy` process and turns the answer back into Anthropic-shaped content.
3. Gemini proposes a tool call; **Claude Code executes it** and sends the result on the next turn. Gemini never touches your files, shell or network through Antigravity: its native tools are denied and the process runs inside a macOS sandbox.

## Why use it

- **No API keys and no Anthropic login.** It reuses the Antigravity CLI sign-in you already have.
- **Fast follow-up turns.** After the first turn only new messages are sent: 325–503 characters per turn in a live tool loop instead of about 230 KB, at 2.8–4.1 s per turn on Gemini Neon Medium (see [performance](docs/performance.md)).
- **Token-lean.** A dedicated agent cuts Antigravity's own baseline from 12,929 to 5,097 input tokens per call, and a lean profile drops known memory-plugin noise.
- **Fails once, clearly.** A timeout or invalid answer costs one request with a readable error code, not ten silent retries.
- **Nothing silently truncated.** Antigravity cuts messages above about 192,000 characters without warning; the adapter never sends more than 153,600 and splits large first turns.
- **Safe by construction.** Sandboxed provider, no native tools, no credential access by the adapter ([security](docs/security.md)).
- **Real Claude Code.** Subagents, MCP with Tool Search, skills, hooks, session resume, plan mode and `/model` keep working ([compatibility](docs/claude-code-compatibility.md)).

## Requirements

| Requirement | Notes |
|---|---|
| macOS | Uses `/usr/bin/sandbox-exec` |
| Node.js 22 or newer | `node --version`. If it is missing, use the macOS installer from [nodejs.org](https://nodejs.org), or `brew install node` if you already have Homebrew |
| [Claude Code](https://docs.anthropic.com/en/docs/claude-code/overview) | Tested with 2.1.339. No Anthropic account is needed to run it through this adapter |
| [Antigravity CLI (`agy`)](https://antigravity.google/docs/getting-started/) | Tested with 1.5.26, signed in with your Google account |

Git and Xcode's command line tools are not needed.

## Quick start

```sh
# 1. Install the two programs the adapter connects (skip any you already have)
curl -fsSL https://claude.ai/install.sh | bash                 # Claude Code
curl -fsSL https://antigravity.google/cli/install.sh | bash    # Antigravity CLI (agy)

# 2. Both install into ~/.local/bin. If `command -v claude` finds nothing, add it to your PATH once:
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc

# 3. Sign in to Antigravity with your Google account (it opens your browser), then exit with Ctrl+D
agy

# 4. Install this adapter into ~/.local/bin (no sudo, no git)
npm install -g --prefix ~/.local https://github.com/roanalytics/claudecode-gemini-adapter/archive/refs/tags/v0.2.2.tar.gz

# 5. Check everything, then use it inside a project folder (never your home folder)
claude-gemini --check
cd ~/my-project && claude-gemini
```

`claude-gemini --check` prints one line per requirement (`✓` ok, `!` note, `✗` problem) and says exactly what to fix. On its first run Claude Code asks for a theme, shows its security notes and asks whether you trust the folder: pick **Yes, I trust this folder** (the default is **No, exit**). It does not ask you to sign in to Anthropic.

Prefer a checkout you can edit? Clone the repository and run `npm link` inside it (this path needs git). Full walkthrough: [getting started](docs/getting-started.md).

## Install with a coding agent

Paste this into Claude Code, Codex or another coding agent on the Mac where you want the adapter:

```text
Install claudecode-gemini-adapter by following the section "Install with a coding agent" of
https://github.com/roanalytics/claudecode-gemini-adapter/blob/main/README.md. Stop and ask me at every step it marks as mine.
```

Instructions for the agent:

1. **Stop and ask first.** Show the user the notice at the top of this README and continue only if they accept the risk to their Google account.
2. Check `sw_vers -productName` (must be macOS) and `node --version` (22 or newer). If Node is missing, **stop**: the user installs it with the nodejs.org installer (or `brew install node` if they already have Homebrew), because it asks for their password.
3. Run the two installers from the quick start, then the adapter install command. Your shell will not pick up a PATH change, so call each program by its full path: `~/.local/bin/claude --version`, `~/.local/bin/agy --version`, `~/.local/bin/claude-gemini --help`. Tell the user about the PATH line in step 2 of the quick start.
4. **Stop for the sign-in.** You cannot complete it. Ask the user to open their own terminal, run `~/.local/bin/agy`, sign in with Google in the browser, and exit with Ctrl+D. Then `~/.local/bin/agy models` must list ids such as `gemini-4-neon-low`.
5. Run `~/.local/bin/claude-gemini --check` and fix every `✗` line it reports. `!` lines are notes.
6. Verify from any folder of the user's that is not the home folder (create an empty one if needed): `cd <folder> && ~/.local/bin/claude-gemini -p "Reply with OK" --output-format json` must print a result of `OK`. This headless run shows none of Claude Code's first-run screens; the user meets those the first time they start `claude-gemini` themselves.
7. Never edit `~/.gemini` settings, use `sudo`, or skip Claude Code's permission prompts without asking the user.

## Everyday use

```sh
claude-gemini                                   # interactive, Gemini Neon Low
claude-gemini --gemini-model fable              # start with the top reasoning route
claude-gemini -p "Explain this repository"      # one headless prompt
claude-gemini -p "Reply with OK" --output-format json
```

Everything after the adapter's own flags goes straight to Claude Code. Switch models inside a session with `/model`.

| Claude role | Gemini model | Good for |
|---|---|---|
| `sonnet` (default) | `gemini-4-neon-low` | Everyday coding and subagents |
| `opus` | `gemini-4-neon-high` | Planning and review |
| `fable` | `gemini-4-neon-xhigh` | Hardest problems (slow: tens of seconds per turn) |
| `haiku` | `gemini-4-neon-low` | Background requests; same model as `sonnet` |

Any route can be replaced with `CLAUDE_GEMINI_MODEL_<ROLE>`; see [configuration](docs/configuration.md).

## Documentation

| Guide | What is inside |
|---|---|
| [Getting started](docs/getting-started.md) | Step-by-step install, verification, uninstall |
| [Usage](docs/usage.md) | Interactive and headless use, subagents, MCP, sessions, tips |
| [Configuration](docs/configuration.md) | Flags, environment variables, lean filters, log format |
| [Architecture](docs/architecture.md) | Components, diagrams, session lifecycle, error handling |
| [Security](docs/security.md) | Threat model, sandbox, what is logged |
| [Performance](docs/performance.md) | Measurements and how to reproduce them |
| [Claude Code compatibility](docs/claude-code-compatibility.md) | Feature matrix from the live feature canary |
| [Testing & regression](docs/testing.md) | Replicable unit, smoke, 29-feature and parallel stress suites |
| [Troubleshooting](docs/troubleshooting.md) | Every error code and what to do |
| [Research notes](docs/research/findings.md) | How the approach was validated |
| [Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [Changelog](CHANGELOG.md) | |

## FAQ

**Does it need an Anthropic account or API key?** No. Claude Code runs against a local endpoint; the adapter never sends traffic to Anthropic's API.

**Does Gemini see my files?** Only what Claude Code puts into the conversation (file contents it reads, command output). Antigravity's own file, shell, web and MCP tools are disabled and sandboxed.

**Why macOS only?** Isolation relies on `sandbox-exec`. Other platforms are not supported.

**Can images and PDFs be used?** Claude Code can read them, but this route does not forward them to Gemini; the model sees a placeholder and says so.

**An old session shows errors after I upgraded.** A running session keeps the code it started with. Exit and start `claude-gemini` again.

## License

MIT. See [LICENSE](LICENSE).
