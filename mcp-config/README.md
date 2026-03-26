# mcp-config

A CLI tool for configuring MCP (Model Context Protocol) servers across different AI platforms.

## What is MCP?

MCP (Model Context Protocol) is a standardized protocol that allows AI assistants like Claude, Cursor, and others to connect to external tools and services. Each MCP server provides a set of tools that the AI can use to interact with APIs, databases, file systems, and more.

### How MCP Works

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│   AI Assistant  │ ◄──► │   MCP Server    │ ◄──► │  External API   │
│  (Claude/Cursor)│      │  (paypal-mcp)   │      │    (PayPal)     │
└─────────────────┘      └─────────────────┘      └─────────────────┘
```

1. **AI Assistant** - Claude Desktop, Claude Code, Cursor, VS Code Copilot, etc.
2. **MCP Server** - A Node.js/Python process that implements the MCP protocol
3. **External API** - PayPal, Stripe, databases, file systems, etc.

## Why mcp-config?

Each AI platform stores MCP server configurations in different locations and formats:

| Platform | Config Location | Format |
|----------|-----------------|--------|
| Claude Code | `.mcp.json` | `mcpServers` key |
| Claude Desktop | `~/.config/Claude/claude_desktop_config.json` | `mcpServers` key |
| Cursor | `.cursor/mcp.json` | `mcpServers` key |
| VS Code Copilot | `.vscode/mcp.json` | `servers` key |
| OpenCode | `opencode.json` | `mcp` key (different format) |

`mcp-config` abstracts these differences so you can manage MCP servers with a single CLI.

## Installation

### From npm (when published)

```bash
npm install -g mcp-config
```

### From Source

```bash
cd mcp-config
npm install
npm run build
npm link  # Makes 'mcp-config' available globally
```

## Quick Start

### 1. Add an MCP Server

Interactive mode (prompts for details):

```bash
mcp-config add my-server
```

Non-interactive mode (for scripts):

```bash
mcp-config add paypal-mcp \
  --command npx \
  --args="-y,paypal-mcp-enhanced" \
  --env PAYPAL_CLIENT_ID=your_id \
  --env PAYPAL_CLIENT_SECRET=your_secret \
  --json
```

### 2. List Configured Servers

```bash
mcp-config list
```

Output:
```
MCP Servers in Claude Code
  • paypal-mcp (command: npx, args: [-y, paypal-mcp-enhanced])
  • context-mode (command: context-mode)

Config: /path/to/project/.mcp.json
```

### 3. Remove a Server

```bash
mcp-config remove paypal-mcp --force
```

### 4. Edit Config File

```bash
mcp-config edit              # Opens in $EDITOR
mcp-config edit --editor code  # Opens in VS Code
```

## Command Reference

### `mcp-config add <name>`

Register a new MCP server.

| Option | Description | Example |
|--------|-------------|---------|
| `--command <cmd>` | Server command | `--command npx` |
| `--args <args>` | Command arguments | `--args="-y,pkg-name"` |
| `--env <key=val>` | Environment variables | `--env API_KEY=xxx` |
| `--platform <id>` | Target platform | `--platform cursor` |
| `--global` | Use global config | `--global` |
| `--force` | Overwrite existing | `--force` |
| `--json` | JSON output | `--json` |

### `mcp-config remove <name>`

Unregister an MCP server.

| Option | Description |
|--------|-------------|
| `--platform <id>` | Target platform |
| `--global` | Remove from global config |
| `--force` | Skip confirmation |
| `--json` | JSON output |

### `mcp-config list`

List all registered MCP servers.

| Option | Description |
|--------|-------------|
| `--platform <id>` | Target platform |
| `--global` | List global config |
| `--json` | JSON array output |

### `mcp-config edit`

Open config file in editor.

| Option | Description |
|--------|-------------|
| `--platform <id>` | Target platform |
| `--global` | Open global config |
| `--editor <cmd>` | Editor command (default: $EDITOR) |

## Supported Platforms

| Platform | ID | Config File | Local/Global |
|----------|-----|-------------|--------------|
| Claude Code | `claude-code` | `.mcp.json` | Both |
| Claude Desktop | `claude-desktop` | `~/.config/Claude/claude_desktop_config.json` | Global only |
| Gemini CLI | `gemini-cli` | `~/.gemini/settings.json` | Global only |
| Cursor | `cursor` | `.cursor/mcp.json` | Both |
| VS Code Copilot | `vscode-copilot` | `.vscode/mcp.json` | Both |
| OpenCode | `opencode` | `opencode.json` | Both |

### Platform Detection

The tool auto-detects your platform:

1. **Config files**: Checks for `.mcp.json`, `.cursor/mcp.json`, etc.
2. **Project indicators**: `.cursorrules` → Cursor, `CLAUDE.md` → Claude Code
3. **Default**: Falls back to Claude Code

## Working with MCP Servers

### Understanding MCP Server Configuration

An MCP server configuration has these components:

```json
{
  "mcpServers": {
    "server-name": {
      "command": "npx",           // How to run the server
      "args": ["-y", "pkg-name"], // Arguments to pass
      "env": {                    // Environment variables
        "API_KEY": "xxx"
      }
    }
  }
}
```

### Common Server Types

**1. npm packages (recommended)**

```bash
mcp-config add stripe-mcp \
  --command npx \
  --args="-y,stripe-mcp" \
  --env STRIPE_API_KEY=sk_xxx
```

**2. Local development servers**

```bash
mcp-config add my-local-server \
  --command node \
  --args="/path/to/server/dist/index.js"
```

**3. Python servers**

```bash
mcp-config add python-server \
  --command uvx \
  --args="mcp-server-sqlite,--db-path,/data.db"
```

**4. Docker containers**

```bash
mcp-config add docker-server \
  --command docker \
  --args="run,-i,my-mcp-server"
```

### Local vs Global Configuration

- **Local** (project-level): `.mcp.json` in your project directory
  - Best for project-specific servers
  - Shared via version control

- **Global** (user-level): `~/.config/...` or `~/...`
  - Best for personal servers you use everywhere
  - Not shared

```bash
# Add to local config
mcp-config add paypal --command npx --args="-y,paypal-mcp"

# Add to global config
mcp-config add paypal --command npx --args="-y,paypal-mcp" --global
```

## Complete Examples

### Example 1: PayPal MCP with Claude Code

```bash
# Navigate to your project
cd ~/my-project

# Add PayPal MCP server
mcp-config add paypal \
  --command npx \
  --args="-y,paypal-mcp-enhanced" \
  --env PAYPAL_CLIENT_ID=Abc123... \
  --env PAYPAL_CLIENT_SECRET=XYZ... \
  --env PAYPAL_ENVIRONMENT=sandbox

# Verify it was added
mcp-config list
```

Now when you use Claude Code in this project, it will have access to PayPal tools.

### Example 2: Multiple Platforms

```bash
# Add to Cursor
mcp-config add stripe \
  --command npx \
  --args="-y,stripe-mcp" \
  --env STRIPE_API_KEY=sk_xxx \
  --platform cursor

# Add to VS Code Copilot
mcp-config add stripe \
  --command npx \
  --args="-y,stripe-mcp" \
  --env STRIPE_API_KEY=sk_xxx \
  --platform vscode-copilot

# Add to Claude Desktop (global)
mcp-config add stripe \
  --command npx \
  --args="-y,stripe-mcp" \
  --env STRIPE_API_KEY=sk_xxx \
  --platform claude-desktop \
  --global
```

### Example 3: Using with OpenCode

OpenCode uses a different format (command as array). `mcp-config` handles this automatically:

```bash
mcp-config add my-server \
  --command npx \
  --args="-y,my-mcp-server" \
  --platform opencode
```

Generated `opencode.json`:
```json
{
  "mcp": {
    "my-server": {
      "type": "local",
      "command": ["npx", "-y", "my-mcp-server"]
    }
  }
}
```

### Example 4: Scripting with JSON Output

```bash
# Check if server exists
if mcp-config list --json | jq -e '.[] | select(.name == "paypal")' > /dev/null; then
  echo "PayPal MCP already configured"
else
  mcp-config add paypal \
    --command npx \
    --args="-y,paypal-mcp-enhanced" \
    --env PAYPAL_CLIENT_ID=$PAYPAL_CLIENT_ID \
    --env PAYPAL_CLIENT_SECRET=$PAYPAL_CLIENT_SECRET \
    --json
fi
```

## Troubleshooting

### Server not appearing in AI assistant

1. **Restart the AI application** - Most platforms load MCP servers on startup
2. **Check the config file** - Run `mcp-config list` to verify
3. **Check file location** - Ensure you're in the right directory for local configs

### "Config file not found"

- Use `--global` for global config
- Ensure you're in a project directory for local config

### "Invalid JSON"

Run `mcp-config edit` to fix the config file, or delete it and re-add servers.

### Server fails to start

1. Check the command is correct: `which npx`
2. Verify environment variables are set
3. Check server logs in the AI application's developer console

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Run locally
node dist/index.js --help

# Link for global access
npm link
```

## Project Structure

```
mcp-config/
├── src/
│   ├── index.ts          # CLI entry point
│   ├── cli.ts            # Command handlers
│   ├── types.ts          # TypeScript types
│   ├── format.ts         # Platform format converters
│   └── platforms/
│       ├── index.ts      # Platform registry + detection
│       ├── types.ts      # Platform adapter interface
│       ├── base.ts       # Base adapter class
│       ├── claude-code.ts
│       ├── claude-desktop.ts
│       ├── gemini-cli.ts
│       ├── cursor.ts
│       ├── vscode-copilot.ts
│       └── opencode.ts
├── tests/
│   └── platforms.test.ts
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT
