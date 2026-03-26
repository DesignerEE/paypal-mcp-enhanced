#!/usr/bin/env node

import { parseArgs } from 'node:util';
import {
  addCommand,
  removeCommand,
  listCommand,
  editCommand,
  showHelp,
} from './cli.js';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  allowNegative: true,
  strict: false,
  options: {
    platform: {
      type: 'string',
      short: 'p',
    },
    command: {
      type: 'string',
      short: 'c',
    },
    args: {
      type: 'string',
      short: 'a',
    },
    env: {
      type: 'string',
      short: 'e',
      multiple: true,
    },
    global: {
      type: 'boolean',
      short: 'g',
    },
    force: {
      type: 'boolean',
      short: 'f',
    },
    json: {
      type: 'boolean',
    },
    editor: {
      type: 'string',
    },
    help: {
      type: 'boolean',
      short: 'h',
    },
  },
});

// Type helpers for strict: false mode
function getString(key: string): string | undefined {
  const v = (values as Record<string, string | boolean | string[] | undefined>)[key];
  return typeof v === 'string' ? v : undefined;
}

function getBoolean(key: string): boolean | undefined {
  const v = (values as Record<string, string | boolean | string[] | undefined>)[key];
  return typeof v === 'boolean' ? v : undefined;
}

function getStringArray(key: string): string[] | undefined {
  const v = (values as Record<string, string | boolean | string[] | undefined>)[key];
  return Array.isArray(v) ? v : undefined;
}

const command = positionals[0];
const name = positionals[1];

if (getBoolean('help') || !command) {
  showHelp();
  process.exit(0);
}

async function main() {
  switch (command) {
    case 'add':
      if (!name) {
        console.error('Error: Server name required');
        console.error('Usage: mcp-config add <name>');
        process.exit(1);
      }
      await addCommand(name, {
        platform: getString('platform'),
        command: getString('command'),
        args: getString('args'),
        env: getStringArray('env'),
        global: getBoolean('global'),
        json: getBoolean('json'),
        force: getBoolean('force'),
      });
      break;

    case 'remove':
    case 'rm':
    case 'delete':
      if (!name) {
        console.error('Error: Server name required');
        console.error('Usage: mcp-config remove <name>');
        process.exit(1);
      }
      await removeCommand(name, {
        platform: getString('platform'),
        global: getBoolean('global'),
        force: getBoolean('force'),
        json: getBoolean('json'),
      });
      break;

    case 'list':
    case 'ls':
      await listCommand({
        platform: getString('platform'),
        global: getBoolean('global'),
        json: getBoolean('json'),
      });
      break;

    case 'edit':
    case 'open':
      await editCommand({
        platform: getString('platform'),
        global: getBoolean('global'),
        editor: getString('editor'),
      });
      break;

    default:
      console.error(`Unknown command: ${command}`);
      console.error('Valid commands: add, remove, list, edit');
      process.exit(1);
  }
}

main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
