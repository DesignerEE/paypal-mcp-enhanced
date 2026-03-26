#!/usr/bin/env node

/**
 * PayPal MCP Enhanced CLI
 *
 * Usage:
 *   paypal-mcp                          → Start MCP server (stdio)
 *   paypal-mcp pay --amount 99.00       → Create a payment
 *   paypal-mcp capture --order-id XXX   → Capture an order
 *   paypal-mcp status --id XXX          → Check status
 *   paypal-mcp --help                   → Show help
 */

import { parseArgs } from 'node:util';
import { config } from 'dotenv';
import { PayPalClient } from './paypal/client.js';
import { PayTool, PayInputSchema } from './tools/pay.js';
import { SubscribeTool, SubscribeInputSchema } from './tools/subscribe.js';
import { StatusTool, StatusInputSchema } from './tools/status.js';
import { CatalogTool, CatalogInputSchema } from './tools/catalog.js';
import { RefundTool, RefundInputSchema } from './tools/refund.js';
import { WebhooksTool, WebhooksInputSchema } from './tools/webhooks.js';

// Load .env if present
config();

// CLI Configuration
const CLI_VERSION = '1.0.0';

const HELP_TEXT = `
PayPal MCP Enhanced CLI v${CLI_VERSION}

USAGE:
  paypal-mcp <command> [options]          Run a tool directly
  paypal-mcp                               Start MCP server (stdio)

COMMANDS:
  pay          Create a PayPal payment
  capture      Capture an approved order
  subscribe    Create a subscription plan
  status       Check order/subscription status
  catalog      Manage products and plans
  refund       Handle refunds and disputes
  webhooks     Manage webhooks

PAY OPTIONS:
  --amount <number>       Payment amount (required)
  --currency <code>       Currency code (default: USD)
  --product-name <name>   Product name (auto-creates product)
  --product-desc <desc>   Product description
  --customer-email <email> Customer email
  --customer-name <name>  Customer name
  --return-url <url>      Return URL after payment
  --cancel-url <url>      Cancel URL
  --no-capture            Don't auto-capture

CAPTURE OPTIONS:
  --order-id <id>         Order ID to capture (required)

SUBSCRIBE OPTIONS:
  --name <name>           Plan name (required)
  --price <number>        Price per interval (required)
  --interval <period>     Billing interval: day|week|month|year (default: month)
  --trial-days <days>     Trial period in days
  --subscriber-email <email> Start subscription for this email

STATUS OPTIONS:
  --id <id>               Order/subscription/invoice ID
  --type <type>           Type: order|subscription|invoice|all (default: all)
  --status <status>       Filter by status
  --limit <number>        Max results (default: 20)

CATALOG OPTIONS:
  --action <action>       Action: list|create|delete (default: list)
  --type <type>           Type: products|plans (default: products)
  --product-name <name>   Product name (for create)
  --product-desc <desc>   Product description (for create)

REFUND OPTIONS:
  --action <action>       Action: refund|dispute_list|dispute_accept (default: refund)
  --order-id <id>         Order ID to refund
  --amount <number>       Partial refund amount (optional)
  --dispute-id <id>       Dispute ID (for dispute actions)

WEBHOOKS OPTIONS:
  --action <action>       Action: list|create|delete|test (default: list)
  --url <url>             Webhook URL (for create)
  --name <name>           Webhook name (for create)
  --webhook-id <id>       Webhook ID (for delete/test)

EXAMPLES:
  # Create a $99 payment
  paypal-mcp pay --amount 99.00 --product-name "Pro License"

  # Create a subscription
  paypal-mcp subscribe --name "Pro Plan" --price 29.99 --interval month

  # Check order status
  paypal-mcp status --id ORDER-XXX --type order

  # List products
  paypal-mcp catalog --action list --type products

  # Full payment with customer info
  paypal-mcp pay --amount 199.00 --currency EUR \\
    --product-name "Enterprise License" \\
    --customer-email "user@example.com" \\
    --return-url "https://example.com/success"

ENVIRONMENT VARIABLES:
  PAYPAL_CLIENT_ID       PayPal client ID (required)
  PAYPAL_CLIENT_SECRET   PayPal client secret (required)
  PAYPAL_ENVIRONMENT     sandbox or live (default: sandbox)
`;

// PayPal configuration
function getPayPalConfig() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error('Error: PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are required');
    console.error('Set them as environment variables or in a .env file');
    process.exit(1);
  }

  return {
    clientId,
    clientSecret,
    environment: (process.env.PAYPAL_ENVIRONMENT || 'sandbox') as 'sandbox' | 'live',
    defaultCurrency: process.env.DEFAULT_CURRENCY || 'USD',
    autoCapture: process.env.AUTO_CAPTURE !== 'false',
    autoCreateProducts: process.env.AUTO_CREATE_PRODUCTS !== 'false',
  };
}

// Initialize client and tools
function initTools() {
  const config = getPayPalConfig();
  const client = new PayPalClient(config);

  return {
    pay: new PayTool(client),
    subscribe: new SubscribeTool(client),
    status: new StatusTool(client),
    catalog: new CatalogTool(client),
    refund: new RefundTool(client),
    webhooks: new WebhooksTool(client),
  };
}

// Output formatter
function output(result: unknown, isError = false) {
  const text = JSON.stringify(result, null, 2);
  if (isError) {
    console.error(text);
    process.exit(1);
  }
  console.log(text);
}

// Parse common args helper
function parseCliArgs(args: string[]) {
  const { values } = parseArgs({
    args,
    options: {
      'amount': { type: 'string' },
      'currency': { type: 'string', default: 'USD' },
      'product-name': { type: 'string' },
      'product-desc': { type: 'string' },
      'customer-email': { type: 'string' },
      'customer-name': { type: 'string' },
      'return-url': { type: 'string' },
      'cancel-url': { type: 'string' },
      'no-capture': { type: 'boolean', default: false },
      'order-id': { type: 'string' },
      'name': { type: 'string' },
      'price': { type: 'string' },
      'interval': { type: 'string', default: 'month' },
      'trial-days': { type: 'string' },
      'subscriber-email': { type: 'string' },
      'id': { type: 'string' },
      'type': { type: 'string', default: 'all' },
      'status': { type: 'string' },
      'limit': { type: 'string', default: '20' },
      'action': { type: 'string', default: 'list' },
      'dispute-id': { type: 'string' },
      'url': { type: 'string' },
      'webhook-id': { type: 'string' },
      'help': { type: 'boolean', short: 'h', default: false },
      'json': { type: 'boolean', default: false },
    },
    strict: false,
  });
  return values;
}

// Command handlers
async function handlePay(args: Map<string, unknown>) {
  const amount = args.get('amount');
  if (!amount) {
    output({ error: '--amount is required' }, true);
    return;
  }

  const input: Record<string, unknown> = {
    amount: parseFloat(amount as string),
    currency: args.get('currency') || 'USD',
  };

  if (args.get('product-name')) {
    input.product = {
      name: args.get('product-name'),
      description: args.get('product-desc'),
    };
  }

  if (args.get('customer-email') || args.get('customer-name')) {
    input.customer = {
      email: args.get('customer-email'),
      name: args.get('customer-name'),
    };
  }

  const settings: Record<string, unknown> = {};
  if (args.get('return-url')) settings.return_url = args.get('return-url');
  if (args.get('cancel-url')) settings.cancel_url = args.get('cancel-url');
  if (args.get('no-capture') !== undefined) settings.capture = !args.get('no-capture');
  if (Object.keys(settings).length > 0) input.settings = settings;

  const tools = initTools();
  const result = await tools.pay.execute(input);
  output(result);
}

async function handleCapture(args: Map<string, unknown>) {
  const orderId = args.get('order-id');
  if (!orderId) {
    output({ error: '--order-id is required' }, true);
    return;
  }

  const tools = initTools();
  const result = await tools.pay.capture(orderId as string);
  output(result);
}

async function handleSubscribe(args: Map<string, unknown>) {
  const name = args.get('name');
  const price = args.get('price');

  if (!name || !price) {
    output({ error: '--name and --price are required' }, true);
    return;
  }

  const input: Record<string, unknown> = {
    name,
    price: parseFloat(price as string),
    interval: args.get('interval') || 'month',
  };

  if (args.get('trial-days')) {
    input.trial_days = parseInt(args.get('trial-days') as string, 10);
  }

  if (args.get('subscriber-email')) {
    input.subscriber_email = args.get('subscriber-email');
  }

  const tools = initTools();
  const result = await tools.subscribe.execute(input);
  output(result);
}

async function handleStatus(args: Map<string, unknown>) {
  const input: Record<string, unknown> = {
    type: args.get('type') || 'all',
    limit: parseInt(args.get('limit') as string || '20', 10),
  };

  if (args.get('id')) input.id = args.get('id');
  if (args.get('status')) input.status = args.get('status');

  const tools = initTools();
  const result = await tools.status.execute(input);
  output(result);
}

async function handleCatalog(args: Map<string, unknown>) {
  const input: Record<string, unknown> = {
    action: args.get('action') || 'list',
    type: args.get('type') || 'products',
  };

  if (args.get('action') === 'create' && args.get('product-name')) {
    input.product = {
      name: args.get('product-name'),
      description: args.get('product-desc'),
    };
  }

  const tools = initTools();
  const result = await tools.catalog.execute(input);
  output(result);
}

async function handleRefund(args: Map<string, unknown>) {
  const action = (args.get('action') || 'refund') as string;

  const input: Record<string, unknown> = { action };

  if (action === 'refund') {
    const refundData: Record<string, unknown> = {};
    if (args.get('order-id')) refundData.order_id = args.get('order-id');
    if (args.get('amount')) refundData.amount = parseFloat(args.get('amount') as string);
    input.refund = refundData;
  } else if (action === 'dispute_accept') {
    input.dispute_id = args.get('dispute-id');
  }

  const tools = initTools();
  const result = await tools.refund.execute(input);
  output(result);
}

async function handleWebhooks(args: Map<string, unknown>) {
  const action = (args.get('action') || 'list') as string;

  const input: Record<string, unknown> = { action };

  if (action === 'create') {
    input.webhook = {
      url: args.get('url'),
      name: args.get('name') || 'PayPal MCP Webhook',
    };
  } else if (action === 'delete' || action === 'test') {
    input.webhook = { id: args.get('webhook-id') };
  }

  const tools = initTools();
  const result = await tools.webhooks.execute(input);
  output(result);
}

// Main entry
async function main() {
  const rawArgs = process.argv.slice(2);

  // No args = start MCP server
  if (rawArgs.length === 0) {
    await import('./index.js');
    return;
  }

  // Help
  if (rawArgs[0] === '--help' || rawArgs[0] === '-h' || rawArgs[0] === 'help') {
    console.log(HELP_TEXT);
    process.exit(0);
  }

  // Version
  if (rawArgs[0] === '--version' || rawArgs[0] === '-v') {
    console.log(`paypal-mcp-enhanced v${CLI_VERSION}`);
    process.exit(0);
  }

  // Parse command
  const command = rawArgs[0];
  const options = parseCliArgs(rawArgs.slice(1));
  const argsMap = new Map(Object.entries(options));

  try {
    switch (command) {
      case 'pay':
        await handlePay(argsMap);
        break;
      case 'capture':
        await handleCapture(argsMap);
        break;
      case 'subscribe':
        await handleSubscribe(argsMap);
        break;
      case 'status':
        await handleStatus(argsMap);
        break;
      case 'catalog':
        await handleCatalog(argsMap);
        break;
      case 'refund':
        await handleRefund(argsMap);
        break;
      case 'webhooks':
        await handleWebhooks(argsMap);
        break;
      default:
        output({ error: `Unknown command: ${command}. Use --help for usage.` }, true);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    output({ error: message }, true);
  }
}

main();
