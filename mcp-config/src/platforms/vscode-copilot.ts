import * as path from 'path';
import { BasePlatformAdapter } from './base.js';

/**
 * VS Code Copilot platform adapter
 * Config: .vscode/mcp.json (local) or ~/.vscode/mcp.json (global)
 * Note: Uses 'servers' key instead of 'mcpServers'
 */
export class VSCodeCopilotAdapter extends BasePlatformAdapter {
  readonly id = 'vscode-copilot';
  readonly name = 'VS Code Copilot';

  getLocalConfigPath(): string {
    return path.join(process.cwd(), '.vscode', 'mcp.json');
  }

  getGlobalConfigPath(): string {
    return path.join(process.env.HOME || '~', '.vscode', 'mcp.json');
  }

  getConfigKey(): 'servers' {
    return 'servers'; // VS Code uses 'servers' not 'mcpServers'
  }

  getFormat(): 'standard' {
    return 'standard';
  }
}
