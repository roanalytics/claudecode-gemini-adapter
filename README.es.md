# claudecode-gemini-adapter (español)

**Usa Claude Code con modelos Gemini a través de tu propio login de Antigravity CLI.**
Claude Code sigue ejecutando tus herramientas, permisos, subagentes y comandos; Gemini solo aporta las respuestas del modelo.

[English](README.md) · [Primeros pasos](docs/getting-started.md) · [Configuración](docs/configuration.md) · [Solución de problemas](docs/troubleshooting.md)

> **Proyecto no oficial. Lee esto antes de usarlo.** No está afiliado a Anthropic ni a Google, ni cuenta con su respaldo o soporte. Inicia el programa oficial `agy` (Antigravity CLI) con tu propia cuenta, como el modelo detrás de Claude Code. **Google dice que esto no está permitido en planes de consumo** (Free, Google AI Plus, Pro y Ultra). Su [FAQ](https://antigravity.google/docs/faq#can-i-use-third-party-software-such-as-claude-code-openclaw-or-opencode-with-my-antigravity-account) prohíbe usar Antigravity como «raw model proxy for an external agent loop or inference backend», y una [aclaración en su foro](https://discuss.ai.google.dev/t/clarification-on-consumer-plan-policy-for-invoking-official-agy-via-local-subprocess/189905/2) indica que envolver `agy` dentro de un agente de código de terceros como Claude Code viola los Términos de Servicio y puede terminar en la suspensión o cancelación de la cuenta, aunque se use el binario oficial sin modificar y no se extraigan credenciales. Para agentes de terceros, Google recomienda una llave de API de Gemini Enterprise o de Google AI Studio, que este adaptador no usa. Si lo usas, aceptas ese riesgo para tu cuenta de Google. Solo macOS.

## Cómo funciona

```mermaid
flowchart LR
    Tu([Tú]) --> CC["Claude Code<br/>herramientas · permisos · subagentes"]
    CC -- "API Messages (loopback, token por ejecución)" --> BR["Bridge<br/>valida · enruta · reglas de reintento"]
    BR --> POOL["Pool de sesiones<br/>un proceso agy por conversación"]
    POOL -- "solo mensajes nuevos" --> AGY["agy oficial<br/>sandbox macOS · sin herramientas nativas"]
    AGY --> G(["Gemini"])
    G -. "texto o propuesta de herramienta" .-> CC
```

Gemini propone una llamada a herramienta, **Claude Code la ejecuta** y devuelve el resultado en el siguiente turno. Gemini no toca tus archivos ni tu shell: las herramientas nativas de Antigravity están denegadas y el proceso corre dentro de un sandbox de macOS.

## Requisitos

- macOS (usa `/usr/bin/sandbox-exec`).
- Node.js 22 o superior.
- [Claude Code](https://docs.anthropic.com/en/docs/claude-code/overview) instalado (no necesitas cuenta de Anthropic para usarlo con este adaptador).
- [Antigravity CLI (`agy`)](https://antigravity.google/docs/getting-started/) instalado y con sesión iniciada (ejecuta `agy` una vez).

## Instalación

```sh
# 1. Instala los dos programas que conecta el adaptador (omite los que ya tengas)
curl -fsSL https://claude.ai/install.sh | bash                 # Claude Code
curl -fsSL https://antigravity.google/cli/install.sh | bash    # Antigravity CLI (agy)

# 2. Inicia sesión en Antigravity con tu cuenta de Google (abre el navegador) y ciérralo
agy

# 3. Instala el adaptador: crea el comando `claude-gemini`
npm install -g github:roanalytics/claudecode-gemini-adapter

# 4. Verifica todo y úsalo
claude-gemini --check
claude-gemini
```

En su primer arranque, Claude Code pide un tema, muestra sus notas de seguridad y pregunta si confías en la carpeta: elige **Yes, I trust this folder** (la opción por defecto es **No, exit**). No pide iniciar sesión en Anthropic.

¿Prefieres una copia que puedas editar? Clona el repositorio y ejecuta `npm link` dentro; la [guía paso a paso](docs/getting-started.md) lo explica.

## Uso diario

```sh
claude-gemini                              # interactivo (Gemini Neon Low)
claude-gemini --gemini-model fable         # empezar con la ruta de más razonamiento
claude-gemini -p "Explica este repositorio"
```

Cambia de modelo dentro de la sesión con `/model`.

| Rol de Claude | Modelo Gemini | Para qué |
|---|---|---|
| `sonnet` (por defecto) | `gemini-4-neon-low` | Trabajo diario y subagentes |
| `opus` | `gemini-4-neon-high` | Planeación y revisión |
| `fable` | `gemini-4-neon-xhigh` | Problemas difíciles (lento) |
| `haiku` | `gemini-4-neon-low` | Peticiones de fondo; mismo modelo que `sonnet` |

## Configuración básica

| Variable | Efecto |
|---|---|
| `CLAUDE_GEMINI_TIMEOUT_S` | Timeout por turno en segundos (600 por defecto) |
| `CLAUDE_GEMINI_MAX_CONCURRENT` | Máximo de peticiones simultáneas por instancia, 1–16 (4 por defecto) |
| `CLAUDE_GEMINI_MAX_SESSIONS` | Máximo de sesiones persistentes de `agy` por instancia (6 por defecto, hasta 32) |
| `CLAUDE_GEMINI_SESSIONS=0` | Desactiva las sesiones persistentes |
| `CLAUDE_GEMINI_LOG=0` | Desactiva el log de peticiones |
| `CLAUDE_GEMINI_MODEL_FABLE` / `OPUS` / `SONNET` / `HAIKU` | Cambia el modelo de un rol |
| `CLAUDE_GEMINI_DENY_READ` | Directorios extra (separados por `:`) que Gemini nunca puede leer |
| `CLAUDE_GEMINI_CLAUDE_BIN` / `CLAUDE_GEMINI_AGY_BIN` | Ruta explícita a Claude Code / Antigravity CLI |

Todas las opciones: [configuration.md](docs/configuration.md). Batería completa de pruebas y regresión: [testing.md](docs/testing.md).

## Problemas comunes

| Síntoma | Qué hacer |
|---|---|
| `claude-gemini --check` muestra `✗` | Lee el texto de esa línea; dice exactamente qué instalar o corregir |
| `AGY_TIMEOUT` | Usa `sonnet` o `haiku`, o sube `--gemini-timeout` |
| `CONTEXT_TOO_LARGE` | Ejecuta `/clear` o abre una sesión nueva |
| Errores en una sesión abierta antes de actualizar | Sal y vuelve a abrir `claude-gemini`: cada sesión conserva el código con el que arrancó |
| Quieres ver qué pasó | `npm run log` (una línea JSON por petición, sin texto de tus prompts) |

Más en [troubleshooting.md](docs/troubleshooting.md) (en inglés). Licencia MIT.
