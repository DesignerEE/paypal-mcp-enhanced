#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import { PayPalClient } from './paypal/client.js';
import { PayTool, PayInputSchema } from './tools/pay.js';
import { SubscribeTool, SubscribeInputSchema } from './tools/subscribe.js';
import { StatusTool, StatusInputSchema } from './tools/status.js';
import { CatalogTool, CatalogInputSchema } from './tools/catalog.js';
import { RefundTool, RefundInputSchema } from './tools/refund.js';
import { WebhooksTool, WebhooksInputSchema } from './tools/webhooks.js';

// Configuration from environment
const config = {
  clientId: process.env.PAYPAL_CLIENT_ID || '',
  clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
  environment: (process.env.PAYPAL_ENVIRONMENT || 'sandbox') as 'sandbox' | 'live',
  defaultCurrency: process.env.DEFAULT_CURRENCY || 'USD',
  autoCapture: process.env.AUTO_CAPTURE !== 'false',
  autoCreateProducts: process.env.AUTO_CREATE_PRODUCTS !== 'false',
};

// Validate required config
if (!config.clientId || !config.clientSecret) {
  console.error('Error: PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are required');
  console.error('Set them as environment variables or in your MCP client config');
  process.exit(1);
}

// Initialize PayPal client
const paypalClient = new PayPalClient(config);

// Initialize tools
const payTool = new PayTool(paypalClient);
const subscribeTool = new SubscribeTool(paypalClient);
const statusTool = new StatusTool(paypalClient);
const catalogTool = new CatalogTool(paypalClient);
const refundTool = new RefundTool(paypalClient);
const webhooksTool = new WebhooksTool(paypalClient);

// Create MCP server
const server = new Server(
  {
    name: 'paypal-mcp-enhanced',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Helper to convert Zod schema to JSON Schema
function zodToJsonSchema(zodSchema: z.ZodType): Record<string, unknown> {
  if (zodSchema instanceof z.ZodObject) {
    const shape = zodSchema.shape;
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [key, value] of Object.entries(shape)) {
      const field = value as z.ZodType;

      if (field instanceof z.ZodNumber) {
        properties[key] = { type: 'number' };
      } else if (field instanceof z.ZodString) {
        properties[key] = { type: 'string' };
      } else if (field instanceof z.ZodBoolean) {
        properties[key] = { type: 'boolean' };
      } else if (field instanceof z.ZodEnum) {
        properties[key] = { type: 'string', enum: field.options };
      } else if (field instanceof z.ZodDefault) {
        properties[key] = zodToJsonSchema(field.removeDefault());
      } else if (field instanceof z.ZodOptional) {
        properties[key] = zodToJsonSchema(field.unwrap());
      } else if (field instanceof z.ZodObject) {
        properties[key] = zodToJsonSchema(field);
      } else if (field instanceof z.ZodArray) {
        properties[key] = { type: 'array', items: zodToJsonSchema(field.element) };
      } else {
        properties[key] = { type: 'object' };
      }

      // Check if required
      if (!(value instanceof z.ZodOptional) && !(value instanceof z.ZodDefault)) {
        required.push(key);
      }
    }

    return {
      type: 'object',
      properties,
      required: required.length > 0 ? required : undefined,
    };
  }

  return { type: 'object' };
}

// Tool definitions
const toolDefinitions = [
  {
    name: 'pay',
    description: `Create a PayPal payment with a single call.

This tool simplifies payment creation by:
- Auto-creating products if provided
- Creating a payment order
- Returning a payment link for the customer

Minimal usage: { "amount": 99.00 }
With product: { "amount": 99.00, "product": { "name": "Pro License" } }
Full: { "amount": 99.00, "currency": "EUR", "product": { "name": "Pro License" }, "customer": { "email": "user@example.com" } }

Returns a payment_link that the customer should visit to complete payment.
After approval, use 'capture' tool to finalize.`,
    inputSchema: zodToJsonSchema(PayInputSchema),
  },
  {
    name: 'capture',
    description: `Capture an approved PayPal order.

Use this after a customer has approved a payment via the payment_link returned by the pay tool.

Input: { "order_id": "ORDER-XXX" }`,
    inputSchema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'The PayPal order ID to capture' },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'subscribe',
    description: `Create a subscription plan and optionally start a subscription in one call.

Minimal: { "name": "Pro Plan", "price": 29.99 }
With trial: { "name": "Enterprise", "price": 199, "interval": "year", "trial_days": 14 }
With subscriber: { "name": "Pro", "price": 29.99, "subscriber_email": "user@example.com" }

Returns plan_id and optionally subscription_id with approval_link for the customer.`,
    inputSchema: zodToJsonSchema(SubscribeInputSchema),
  },
  {
    name: 'status',
    description: `Get comprehensive status of PayPal orders, subscriptions, and invoices.

Check specific ID: { "id": "ORDER-XXX", "type": "order" }
List all: { "type": "all", "limit": 20 }
Filter by status: { "type": "subscription", "status": "active" }

Returns aggregated totals including revenue and active subscriptions.`,
    inputSchema: zodToJsonSchema(StatusInputSchema),
  },
  {
    name: 'catalog',
    description: `Manage PayPal products and subscription plans.

List products: { "action": "list", "type": "products" }
Create product: { "action": "create", "type": "products", "product": { "name": "My Product" } }
List plans: { "action": "list", "type": "plans" }`,
    inputSchema: zodToJsonSchema(CatalogInputSchema),
  },
  {
    name: 'refund',
    description: `Handle refunds and disputes in PayPal.

Refund by order: { "action": "refund", "refund": { "order_id": "ORDER-XXX" } }
Partial refund: { "action": "refund", "refund": { "order_id": "ORDER-XXX", "amount": 50.00 } }
List disputes: { "action": "dispute_list" }
Accept dispute: { "action": "dispute_accept", "dispute_id": "DIS-XXX" }`,
    inputSchema: zodToJsonSchema(RefundInputSchema),
  },
  {
    name: 'webhooks',
    description: `Manage PayPal webhooks for event notifications.

Create webhook: { "action": "create", "webhook": { "url": "https://example.com/webhook", "name": "My Webhook" } }
List: { "action": "list" }
Delete: { "action": "delete", "webhook": { "id": "WH-XXX" } }
Test: { "action": "test", "webhook": { "id": "WH-XXX" } }`,
    inputSchema: zodToJsonSchema(WebhooksInputSchema),
  },
];

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: toolDefinitions };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result: unknown;

    switch (name) {
      case 'pay':
        result = await payTool.execute(args);
        break;

      case 'capture':
        if (!args || typeof args.order_id !== 'string') {
          throw new Error('order_id is required');
        }
        result = await payTool.capture(args.order_id);
        break;

      case 'subscribe':
        result = await subscribeTool.execute(args);
        break;

      case 'status':
        result = await statusTool.execute(args);
        break;

      case 'catalog':
        result = await catalogTool.execute(args);
        break;

      case 'refund':
        result = await refundTool.execute(args);
        break;

      case 'webhooks':
        result = await webhooksTool.execute(args);
        break;

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ error: message }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('PayPal MCP Enhanced server running');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
