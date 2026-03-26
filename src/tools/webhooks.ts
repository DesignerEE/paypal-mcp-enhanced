import { z } from 'zod';
import { PayPalClient } from '../paypal/client.js';

import { PayPalClientError } from '../paypal/client.js';

// Common webhook event types
const COMMON_EVENT_TYPES = [
  'PAYMENT.AUTHORIZATION.CREATED',
  'PAYMENT.AUTHORIZATION.VOIDED',
  'PAYMENT.CAPTURE.COMPLETED',
  'PAYMENT.CAPTURE.PENDING',
  'PAYMENT.CAPTURE.DENIED',
  'PAYMENT.CAPTURE.REFUNDED',
  'BILLING.SUBSCRIPTION.ACTIVATED',
  'BILLING.SUBSCRIPTION.CANCELLED',
  'BILLING.SUBSCRIPTION.EXPIRED',
  'BILLING.SUBSCRIPTION.SUSPENDED',
  'BILLING.SUBSCRIPTION.UPDATED',
  'INVOICING.INVOICE.CREATED',
  'INVOICING.INVOICE.PAID',
  'INVOICING.INVOICE.CANCELLED',
] as const;

// Input schema
export const WebhooksInputSchema = z.object({
  action: z.enum(['create', 'list', 'get', 'update', 'delete', 'test', 'verify']),

  webhook: z.object({
    id: z.string().optional(),
    url: z.string().url().optional(),
    name: z.string().optional(),
    event_types: z.array(z.string()).optional(),
  }).optional(),

  // For verify action
  headers: z.record(z.string(), z.string()).optional(),
  event_body: z.string().optional(),
});

export type WebhooksInput = z.infer<typeof WebhooksInputSchema>;

export interface WebhooksOutput {
  success: boolean;
  action: string;
  data?: unknown;
  message: string;
}

/**
 * Webhooks Tool - Manage PayPal webhook notifications
 */
export class WebhooksTool {
  private client: PayPalClient;

  constructor(client: PayPalClient) {
    this.client = client;
  }

  async execute(input: unknown): Promise<WebhooksOutput> {
    const parsed = WebhooksInputSchema.parse(input);
    const { action, webhook, headers, event_body } = parsed;

    try {
      switch (action) {
        case 'create':
          if (!webhook?.url) {
            throw new Error('webhook.url is required');
          }
          return await this.createWebhook(
            webhook.url,
            webhook.name || 'PayPal MCP Webhook',
            webhook.event_types
          );

        case 'list':
          return await this.listWebhooks();

        case 'get':
          if (!webhook?.id) {
            throw new Error('webhook.id is required');
          }
          return await this.getWebhook(webhook.id);

        case 'update':
          if (!webhook?.id) {
            throw new Error('webhook.id is required');
          }
          return await this.updateWebhook(webhook.id, webhook);

        case 'delete':
          if (!webhook?.id) {
            throw new Error('webhook.id is required');
          }
          return await this.deleteWebhook(webhook.id);

        case 'test':
          if (!webhook?.id) {
            throw new Error('webhook.id is required');
          }
          return await this.testWebhook(webhook.id);

        case 'verify':
          if (!webhook?.id || !event_body || !headers) {
            throw new Error('webhook.id, event_body, and headers are required');
          }
          return await this.verifySignature(webhook.id, event_body, headers);

        default:
          return {
            success: false,
            action,
            message: `Unknown action: ${action}`,
          };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return {
        success: false,
        action,
        message: `Error: ${message}`,
      };
    }
  }

  private async createWebhook(
    url: string,
    name: string,
    eventTypes?: string[]
  ): Promise<WebhooksOutput> {
    const events = eventTypes && eventTypes.length > 0
      ? eventTypes.map(type => ({ name: type }))
      : COMMON_EVENT_TYPES.map(name => ({ name }));

    const webhook = await this.client.post<{
      id: string;
      url: string;
      name: string;
      event_types: Array<{ name: string }>;
    }>('/v1/notifications/webhooks', {
      url,
      name,
      event_types: events,
    });

    return {
      success: true,
      action: 'create',
      data: {
        webhook_id: webhook.id,
        url: webhook.url,
        name: webhook.name,
        event_types: webhook.event_types?.map((e: { name: string }) => e.name),
      },
      message: `Webhook created: ${webhook.id}`,
    };
  }

  private async listWebhooks(): Promise<WebhooksOutput> {
    const result = await this.client.get<{
      webhooks?: Array<{
        id: string;
        url: string;
        name: string;
        event_types: Array<{ name: string }>;
        status?: string;
      }>;
    }>('/v1/notifications/webhooks');

    return {
      success: true,
      action: 'list',
      data: (result.webhooks || []).map(w => ({
        webhook_id: w.id,
        url: w.url,
        name: w.name,
        status: w.status,
        event_count: w.event_types?.length || 0,
      })),
      message: `Found ${(result.webhooks || []).length} webhooks`,
    };
  }

  private async getWebhook(webhookId: string): Promise<WebhooksOutput> {
    const webhook = await this.client.get<{
      id: string;
      url: string;
      name: string;
      event_types: Array<{ name: string }>;
      status?: string;
      create_time?: string;
    }>(`/v1/notifications/webhooks/${webhookId}`);

    return {
      success: true,
      action: 'get',
      data: {
        webhook_id: webhook.id,
        url: webhook.url,
        name: webhook.name,
        status: webhook.status,
        event_types: webhook.event_types?.map((e: { name: string }) => e.name),
        created: webhook.create_time,
      },
      message: `Webhook: ${webhook.name} (${webhook.id})`,
    };
  }

  private async updateWebhook(
    webhookId: string,
    data: { url?: string; name?: string; event_types?: string[] }
  ): Promise<WebhooksOutput> {
    const patches: Array<{ op: string; path: string; value: unknown }> = [];

    if (data.url) {
      patches.push({ op: 'replace', path: '/url', value: data.url });
    }
    if (data.name) {
      patches.push({ op: 'replace', path: '/name', value: data.name });
    }
    if (data.event_types) {
      patches.push({
        op: 'replace',
        path: '/event_types',
        value: data.event_types.map(type => ({ name: type })),
      });
    }

    await this.client.patch(`/v1/notifications/webhooks/${webhookId}`, patches);

    return {
      success: true,
      action: 'update',
      data: { webhook_id: webhookId },
      message: `Webhook ${webhookId} updated`,
    };
  }

  private async deleteWebhook(webhookId: string): Promise<WebhooksOutput> {
    await this.client.delete(`/v1/notifications/webhooks/${webhookId}`);
    return {
      success: true,
      action: 'delete',
      data: { webhook_id: webhookId },
      message: `Webhook ${webhookId} deleted`,
    };
  }

  private async testWebhook(webhookId: string): Promise<WebhooksOutput> {
    // Send a test notification
    const result = await this.client.post<{
      webhook_id?: string;
      event_type?: string;
      summary?: string;
    }>(`/v1/notifications/webhooks/${webhookId}/test`, {
      event_type: 'CHECKOUT.ORDER.COMPLETED',
    });

    return {
      success: true,
      action: 'test',
      data: result,
      message: `Test webhook sent to ${webhookId}`,
    };
  }

  private async verifySignature(
    webhookId: string,
    eventBody: string,
    headers: Record<string, string>
  ): Promise<WebhooksOutput> {
    const result = await this.client.post<{
      verification_status: 'SUCCESS' | 'FAILURE';
    }>('/v1/notifications/verify-webhook-signature', {
      webhook_id: webhookId,
      transmission_id: headers['PAYPAL-TRANSMISSION-ID'],
      transmission_time: headers['PAYPAL-TRANSMISSION-TIME'],
      cert_url: headers['PAYPAL-CERT-URL'],
      auth_algo: headers['PAYPAL-AUTH-ALGO'],
      transmission_sig: headers['PAYPAL-TRANSMISSION-SIG'],
      event_body: eventBody,
    });

    return {
      success: result.verification_status === 'SUCCESS',
      action: 'verify',
      data: { verification_status: result.verification_status },
      message: result.verification_status === 'SUCCESS'
        ? 'Webhook signature verified'
        : 'Webhook signature verification failed',
    };
  }
}

export const webhooksToolDefinition = {
  name: 'webhooks',
  description: `Manage PayPal webhooks for event notifications.

Create webhook:
{ "action": "create", "webhook": { "url": "https://example.com/webhook", "name": "My Webhook" } }

Create with specific events:
{ "action": "create", "webhook": { "url": "https://example.com/webhook", "event_types": ["PAYMENT.CAPTURE.COMPLETED", "BILLING.SUBSCRIPTION.ACTIVATED"] } }

List: { "action": "list" }
Get: { "action": "get", "webhook": { "id": "WH-XXX" } }
Delete: { "action": "delete", "webhook": { "id": "WH-XXX" } }
Test: { "action": "test", "webhook": { "id": "WH-XXX" } }`,
  inputSchema: WebhooksInputSchema,
};
