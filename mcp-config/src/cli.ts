import * as p from '@clack/prompts';
import color from 'picocolors';
import type { PlatformAdapter } from './platforms/types.js';
import type { McpServerConfig } from './types.js';
import { getOrDetectPlatform, getPlatformIds } from './platforms/index.js';

/**
 * Parse environment variable arguments (KEY=VALUE format)
 */
function parseEnvArgs(envArgs: string[]): Record<string, string> {
  const env: Record<string, string> = {};
  for (const arg of envArgs) {
    const eqIndex = arg.indexOf('=');
    if (eqIndex > 0) {
      const key = arg.slice(0, eqIndex);
      const value = arg.slice(eqIndex + 1);
      env[key] = value;
    }
  }
  return env;
}

/**
 * Parse command arguments (comma-separated or space-separated)
 */
function parseArgs(argsStr: string): string[] {
  if (!argsStr) return [];
  // Support comma-separated or space-separated
  if (argsStr.includes(',')) {
    return argsStr.split(',').map((a) => a.trim()).filter(Boolean);
  }
  return argsStr.split(/\s+/).filter(Boolean);
}

/**
 * Interactive environment variable collection
 */
async function collectEnvVars(): Promise<Record<string, string>> {
  const envVars: Array<{ key: string; value: string }> = [];
  let addMore = true;

  while (addMore) {
    const key = await p.text({
      message: `Environment variable ${envVars.length + 1} name (empty to finish)`,
      placeholder: 'API_KEY',
    });

    if (p.isCancel(key) || !key) {
      addMore = false;
      continue;
    }

    const value = await p.text({
      message: `${key} value`,
      placeholder: 'your-api-key',
    });

    if (p.isCancel(value)) {
      addMore = false;
      continue;
    }

    envVars.push({ key, value });

    const confirmMore = await p.confirm({
      message: 'Add another environment variable?',
      initialValue: false,
    });
    addMore = confirmMore === true;
  }

  const result: Record<string, string> = {};
  for (const item of envVars) {
    result[item.key] = item.value;
  }
  return result;
}

/**
 * Interactive add command
 */
export async function addCommand(
  name: string,
  options: {
    platform?: string;
    command?: string;
    args?: string;
    env?: string[];
    global?: boolean;
    json?: boolean;
    force?: boolean;
  }
): Promise<void> {
  const platform = getOrDetectPlatform(options.platform);
  const useGlobal = options.global ?? false;

  if (!options.json) {
    p.intro(color.bgCyan(color.black(` Adding MCP server to ${platform.name} `)));
  }

  let config: McpServerConfig;

  if (options.command) {
    // Non-interactive mode
    config = {
      name,
      command: options.command,
      args: options.args ? parseArgs(options.args) : undefined,
      env: options.env ? parseEnvArgs(options.env) : undefined,
    };
  } else {
    // Interactive mode
    const command = await p.text({
      message: 'Command',
      placeholder: 'npx',
      defaultValue: 'npx',
    });

    if (p.isCancel(command)) {
      p.cancel('Operation cancelled.');
      process.exit(0);
    }

    const argsStr = await p.text({
      message: 'Arguments (space or comma separated)',
      placeholder: '-y package-name',
    });

    if (p.isCancel(argsStr)) {
      p.cancel('Operation cancelled.');
      process.exit(0);
    }

    const addEnv = await p.confirm({
      message: 'Add environment variables?',
      initialValue: false,
    });

    if (p.isCancel(addEnv)) {
      p.cancel('Operation cancelled.');
      process.exit(0);
    }

    let env: Record<string, string> | undefined;
    if (addEnv) {
      env = await collectEnvVars();
    }

    config = {
      name,
      command: command || 'npx',
      args: argsStr ? parseArgs(argsStr) : undefined,
      env: env && Object.keys(env).length > 0 ? env : undefined,
    };
  }

  // Handle force flag - remove existing server first
  if (options.force) {
    platform.removeServer(name, useGlobal);
  }

  const result = platform.writeServer(config, useGlobal);

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success ? 0 : 1);
  }

  if (result.success) {
    p.log.success(result.message);
  } else {
    p.log.error(result.message);
    process.exit(1);
  }

  p.outro(color.gray(`Config: ${result.configPath}`));
}

/**
 * Remove command
 */
export async function removeCommand(
  name: string,
  options: {
    platform?: string;
    global?: boolean;
    force?: boolean;
    json?: boolean;
  }
): Promise<void> {
  const platform = getOrDetectPlatform(options.platform);
  const useGlobal = options.global ?? false;

  if (!options.json) {
    p.intro(color.bgRed(color.white(` Removing MCP server from ${platform.name} `)));
  }

  // Confirm unless --force
  if (!options.force && !options.json) {
    const confirm = await p.confirm({
      message: `Remove "${name}" from ${platform.getConfigPath(useGlobal)}?`,
      initialValue: false,
    });

    if (!confirm || p.isCancel(confirm)) {
      p.cancel('Operation cancelled.');
      process.exit(0);
    }
  }

  const result = platform.removeServer(name, useGlobal);

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success ? 0 : 1);
  }

  if (result.success) {
    p.log.success(result.message);
  } else {
    p.log.error(result.message);
    process.exit(1);
  }

  p.outro(color.gray(`Config: ${result.configPath}`));
}

/**
 * List command
 */
export async function listCommand(options: {
  platform?: string;
  global?: boolean;
  json?: boolean;
}): Promise<void> {
  const platform = getOrDetectPlatform(options.platform);
  const useGlobal = options.global ?? false;
  const servers = platform.readServers(useGlobal);
  const configPath = platform.getConfigPath(useGlobal);

  if (options.json) {
    console.log(JSON.stringify(servers, null, 2));
    return;
  }

  p.intro(color.bgBlue(color.white(` MCP Servers in ${platform.name} `)));

  if (servers.length === 0) {
    p.log.info(`No servers configured in ${configPath}`);
  } else {
    for (const server of servers) {
      let line = color.cyan(`  • ${server.name}`);
      line += color.gray(` (command: ${server.command}`);
      if (server.args && server.args.length > 0) {
        line += color.gray(`, args: [${server.args.join(', ')}]`);
      }
      line += color.gray(')');
      console.log(line);
    }
  }

  p.outro(color.gray(`Config: ${configPath}`));
}

/**
 * Edit command - open config in editor
 */
export async function editCommand(options: {
  platform?: string;
  global?: boolean;
  editor?: string;
}): Promise<void> {
  const platform = getOrDetectPlatform(options.platform);
  const useGlobal = options.global ?? false;
  const configPath = platform.getConfigPath(useGlobal);
  const editor = options.editor || process.env.EDITOR || process.env.VISUAL || 'nano';

  const { spawn } = await import('child_process');

  p.intro(color.bgYellow(color.black(` Opening config in ${editor} `)));

  const child = spawn(editor, [configPath], {
    stdio: 'inherit',
    shell: true,
  });

  child.on('exit', (code) => {
    p.outro(color.gray(`Config: ${configPath}`));
    process.exit(code || 0);
  });
}

/**
 * Show help
 */
export function showHelp(): void {
  console.log(`
${color.bgCyan(color.black(' mcp-config '))} - Configure MCP servers across AI platforms

${color.bold('Usage:')}
  mcp-config <command> [options]

${color.bold('Commands:')}
  add <name>        Register a new MCP server
  remove <name>     Unregister an MCP server
  list              List all registered MCP servers
  edit              Open config file in editor

${color.bold('Options:')}
  --platform <id>   Target platform (${getPlatformIds().join(', ')})
  --global          Use global config instead of project-local
  --command <cmd>   Server command (for add)
  --args <args>     Command arguments (for add)
  --env <key=val>   Environment variables (for add)
  --force           Skip confirmation / overwrite existing
  --json            Non-interactive JSON output
  --editor <cmd>    Editor command for edit (default: $EDITOR)

${color.bold('Examples:')}
  mcp-config add my-server
  mcp-config add my-server --command npx --args "-y,pkg"
  mcp-config list
  mcp-config remove my-server --force
  mcp-config edit --global

${color.bold('Platforms:')}
  claude-code      .mcp.json
  claude-desktop   ~/.config/Claude/claude_desktop_config.json
  gemini-cli       ~/.gemini/settings.json
  cursor           .cursor/mcp.json
  vscode-copilot   .vscode/mcp.json
  opencode         opencode.json
`);
}
