import * as path from 'path';
import { BasePlatformAdapter } from './base.js';

/**
 * OpenCode platform adapter
 * Config: opencode.json (local) or ~/.config/opencode/config.json (global)
 * Note: Uses 'mcp' key and command as array format
 */
export class OpenCodeAdapter extends BasePlatformAdapter {
  readonly id = 'opencode';
  readonly name = 'OpenCode';

  getLocalConfigPath(): string {
    return path.join(process.cwd(), 'opencode.json');
  }

  getGlobalConfigPath(): string {
    return path.join(process.env.HOME || '~', '.config', 'opencode', 'config.json');
  }

  getConfigKey(): 'mcp' {
    return 'mcp'; // OpenCode uses 'mcp' key
  }

  getFormat(): 'opencode' {
    return 'opencode'; // Uses different format: command is array
  }
}
