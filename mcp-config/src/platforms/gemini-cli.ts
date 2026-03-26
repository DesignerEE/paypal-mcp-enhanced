import * as path from 'path';
import { BasePlatformAdapter } from './base.js';

/**
 * Gemini CLI platform adapter
 * Config: ~/.gemini/settings.json (global only)
 */
export class GeminiCliAdapter extends BasePlatformAdapter {
  readonly id = 'gemini-cli';
  readonly name = 'Gemini CLI';

  getLocalConfigPath(): null {
    return null; // Gemini CLI only supports global config
  }

  getGlobalConfigPath(): string {
    return path.join(process.env.HOME || '~', '.gemini', 'settings.json');
  }

  getConfigKey(): 'mcpServers' {
    return 'mcpServers';
  }

  getFormat(): 'standard' {
    return 'standard';
  }
}
