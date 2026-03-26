import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { ClaudeCodeAdapter } from '../src/platforms/claude-code.js';
import { ClaudeDesktopAdapter } from '../src/platforms/claude-desktop.js';
import { GeminiCliAdapter } from '../src/platforms/gemini-cli.js';
import { CursorAdapter } from '../src/platforms/cursor.js';
import { VSCodeCopilotAdapter } from '../src/platforms/vscode-copilot.js';
import { OpenCodeAdapter } from '../src/platforms/opencode.js';
import type { McpServerConfig } from '../src/types.js';

// Create temp directory for tests
const tempDir = path.join(os.tmpdir(), 'mcp-config-test-' + Date.now());

function setupTempDir() {
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  process.chdir(tempDir);
}

function cleanupTempDir() {
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

describe('Format Converters', () => {
  it('should convert to standard entry correctly', async () => {
    const { toStandardEntry, fromStandardEntry } = await import('../src/format.js');

    const config: McpServerConfig = {
      name: 'test',
      command: 'npx',
      args: ['-y', 'pkg'],
      env: { KEY: 'value' },
    };

    const entry = toStandardEntry(config);
    expect(entry.command).toBe('npx');
    expect(entry.args).toEqual(['-y', 'pkg']);
    expect(entry.env).toEqual({ KEY: 'value' });

    const back = fromStandardEntry('test', entry);
    expect(back.name).toBe('test');
    expect(back.command).toBe('npx');
    expect(back.args).toEqual(['-y', 'pkg']);
    expect(back.env).toEqual({ KEY: 'value' });
  });

  it('should convert to OpenCode entry correctly', async () => {
    const { toOpenCodeEntry, fromOpenCodeEntry } = await import('../src/format.js');

    const config: McpServerConfig = {
      name: 'test',
      command: 'npx',
      args: ['-y', 'pkg'],
      env: { KEY: 'value' },
    };

    const entry = toOpenCodeEntry(config);
    expect(entry.type).toBe('local');
    expect(entry.command).toEqual(['npx', '-y', 'pkg']);
    expect(entry.env).toEqual({ KEY: 'value' });

    const back = fromOpenCodeEntry('test', entry);
    expect(back.name).toBe('test');
    expect(back.command).toBe('npx');
    expect(back.args).toEqual(['-y', 'pkg']);
    expect(back.env).toEqual({ KEY: 'value' });
  });
});

describe('Claude Code Adapter', () => {
  let adapter: ClaudeCodeAdapter;

  beforeEach(() => {
    setupTempDir();
    adapter = new ClaudeCodeAdapter();
  });

  afterEach(cleanupTempDir);

  it('should have correct id and name', () => {
    expect(adapter.id).toBe('claude-code');
    expect(adapter.name).toBe('Claude Code');
  });

  it('should use standard format', () => {
    expect(adapter.getFormat()).toBe('standard');
    expect(adapter.getConfigKey()).toBe('mcpServers');
  });

  it('should add and read servers', () => {
    const config: McpServerConfig = {
      name: 'test-server',
      command: 'npx',
      args: ['-y', 'test-pkg'],
      env: { API_KEY: 'secret' },
    };

    const result = adapter.writeServer(config, false);
    expect(result.success).toBe(true);

    const servers = adapter.readServers(false);
    expect(servers).toHaveLength(1);
    expect(servers[0].name).toBe('test-server');
    expect(servers[0].command).toBe('npx');
  });

  it('should prevent duplicate servers', () => {
    const config: McpServerConfig = {
      name: 'test-server',
      command: 'npx',
    };

    adapter.writeServer(config, false);
    const result = adapter.writeServer(config, false);
    expect(result.success).toBe(false);
    expect(result.error).toBe('SERVER_EXISTS');
  });

  it('should remove servers', () => {
    const config: McpServerConfig = {
      name: 'test-server',
      command: 'npx',
    };

    adapter.writeServer(config, false);
    const result = adapter.removeServer('test-server', false);
    expect(result.success).toBe(true);

    const servers = adapter.readServers(false);
    expect(servers).toHaveLength(0);
  });
});

describe('OpenCode Adapter', () => {
  let adapter: OpenCodeAdapter;

  beforeEach(() => {
    setupTempDir();
    adapter = new OpenCodeAdapter();
  });

  afterEach(cleanupTempDir);

  it('should use opencode format', () => {
    expect(adapter.getFormat()).toBe('opencode');
    expect(adapter.getConfigKey()).toBe('mcp');
  });

  it('should write command as array', () => {
    const config: McpServerConfig = {
      name: 'test-server',
      command: 'npx',
      args: ['-y', 'test-pkg'],
    };

    adapter.writeServer(config, false);

    // Read raw file to check format
    const content = fs.readFileSync(adapter.getConfigPath(false), 'utf-8');
    const parsed = JSON.parse(content);

    expect(parsed.mcp).toBeDefined();
    expect(parsed.mcp['test-server']).toBeDefined();
    expect(parsed.mcp['test-server'].type).toBe('local');
    expect(parsed.mcp['test-server'].command).toEqual(['npx', '-y', 'test-pkg']);
  });
});

describe('VS Code Copilot Adapter', () => {
  let adapter: VSCodeCopilotAdapter;

  beforeEach(() => {
    setupTempDir();
    adapter = new VSCodeCopilotAdapter();
  });

  afterEach(cleanupTempDir);

  it('should use servers key instead of mcpServers', () => {
    expect(adapter.getConfigKey()).toBe('servers');
  });

  it('should write to correct key', () => {
    const config: McpServerConfig = {
      name: 'test-server',
      command: 'npx',
    };

    adapter.writeServer(config, false);

    const content = fs.readFileSync(adapter.getConfigPath(false), 'utf-8');
    const parsed = JSON.parse(content);

    expect(parsed.servers).toBeDefined();
    expect(parsed.servers['test-server']).toBeDefined();
    expect(parsed.mcpServers).toBeUndefined();
  });
});

describe('Claude Desktop Adapter', () => {
  let adapter: ClaudeDesktopAdapter;

  beforeEach(() => {
    adapter = new ClaudeDesktopAdapter();
  });

  it('should only support global config', () => {
    expect(adapter.getLocalConfigPath()).toBeNull();
    expect(adapter.getGlobalConfigPath()).toContain('.config/Claude');
  });
});

describe('Gemini CLI Adapter', () => {
  let adapter: GeminiCliAdapter;

  beforeEach(() => {
    adapter = new GeminiCliAdapter();
  });

  it('should only support global config', () => {
    expect(adapter.getLocalConfigPath()).toBeNull();
    expect(adapter.getGlobalConfigPath()).toContain('.gemini');
  });
});

describe('Cursor Adapter', () => {
  let adapter: CursorAdapter;

  beforeEach(() => {
    setupTempDir();
    adapter = new CursorAdapter();
  });

  afterEach(cleanupTempDir);

  it('should use .cursor/mcp.json path', () => {
    expect(adapter.getLocalConfigPath()).toContain('.cursor/mcp.json');
  });
});
