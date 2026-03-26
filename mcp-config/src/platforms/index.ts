import * as fs from 'fs';
import * as path from 'path';
import type { PlatformAdapter } from './types.js';
import { ClaudeCodeAdapter } from './claude-code.js';
import { ClaudeDesktopAdapter } from './claude-desktop.js';
import { GeminiCliAdapter } from './gemini-cli.js';
import { CursorAdapter } from './cursor.js';
import { VSCodeCopilotAdapter } from './vscode-copilot.js';
import { OpenCodeAdapter } from './opencode.js';

/**
 * All available platform adapters
 */
export const platforms: PlatformAdapter[] = [
  new ClaudeCodeAdapter(),
  new ClaudeDesktopAdapter(),
  new GeminiCliAdapter(),
  new CursorAdapter(),
  new VSCodeCopilotAdapter(),
  new OpenCodeAdapter(),
];

/**
 * Platform ID to adapter mapping
 */
export const platformMap = new Map<string, PlatformAdapter>(
  platforms.map((p) => [p.id, p])
);

/**
 * Get platform adapter by ID
 */
export function getPlatform(id: string): PlatformAdapter | undefined {
  return platformMap.get(id);
}

/**
 * Get all platform IDs
 */
export function getPlatformIds(): string[] {
  return platforms.map((p) => p.id);
}

/**
 * Detect the current platform based on project files
 * Priority: local config files that exist
 */
export function detectPlatform(): PlatformAdapter | null {
  const cwd = process.cwd();

  // Check for local config files in order of priority
  const localConfigs: Array<{ file: string; platform: PlatformAdapter }> = [
    { file: '.mcp.json', platform: platformMap.get('claude-code')! },
    { file: path.join('.cursor', 'mcp.json'), platform: platformMap.get('cursor')! },
    { file: path.join('.vscode', 'mcp.json'), platform: platformMap.get('vscode-copilot')! },
    { file: 'opencode.json', platform: platformMap.get('opencode')! },
  ];

  for (const { file, platform } of localConfigs) {
    if (fs.existsSync(path.join(cwd, file))) {
      return platform;
    }
  }

  // Check for project indicators (without config file yet)
  const indicators: Array<{ file: string; platform: PlatformAdapter }> = [
    { file: '.cursorrules', platform: platformMap.get('cursor')! },
    { file: '.vscode', platform: platformMap.get('vscode-copilot')! },
    { file: 'CLAUDE.md', platform: platformMap.get('claude-code')! },
  ];

  for (const { file, platform } of indicators) {
    if (fs.existsSync(path.join(cwd, file))) {
      return platform;
    }
  }

  // Default to Claude Code if no platform detected
  return platformMap.get('claude-code')!;
}

/**
 * Get platform with fallback to detection
 */
export function getOrDetectPlatform(platformId?: string): PlatformAdapter {
  if (platformId) {
    const platform = getPlatform(platformId);
    if (!platform) {
      throw new Error(
        `Unknown platform '${platformId}'. Valid: ${getPlatformIds().join(', ')}`
      );
    }
    return platform;
  }
  return detectPlatform()!;
}

export {
  ClaudeCodeAdapter,
  ClaudeDesktopAdapter,
  GeminiCliAdapter,
  CursorAdapter,
  VSCodeCopilotAdapter,
  OpenCodeAdapter,
};
