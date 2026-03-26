import { z } from 'zod';
import { PayPalClient, PayPalClientError } from '../paypal/client.js';

// Input schema
export const StatusInputSchema = z.object({
  type: z.enum(['order', 'subscription', 'invoice', 'all']).default('all'),

  // Specific ID
  id: z.string().optional(),

  // Filter by email
  email: z.string().email().optional(),

  // Filters
  status: z.enum(['active', 'pending', 'completed', 'cancelled', 'expired']).optional(),
  limit: z.number().int().min(1).max(100).default(10),

  // Date range
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

export type StatusInput = z.infer<typeof StatusInputSchema>;

export interface StatusOutput {
  orders?: Array<{
    id: string;
    status: string;
    amount: string;
    currency: string;
    created: string;
    captured: boolean;
  }>;
  subscriptions?: Array<{
    id: string;
    status: string;
    plan_id: string;
    subscriber_email?: string;
    created: string;
  }>;
  invoices?: Array<{
    id: string;
    status: string;
    amount: string;
    currency: string;
    created: string;
  }>;
  totals?: {
    revenue: number;
    active_subscriptions: number;
    pending_payments: number;
  };
}

/**
 * Status Tool - Get comprehensive status information
 */
export class StatusTool {
  private client: PayPalClient;

  constructor(client: PayPalClient) {
    this.client = client;
  }

  async execute(input: unknown): Promise<StatusOutput> {
    const parsed = StatusInputSchema.parse(input);
    const { type, id, email, status, limit, start_date, end_date } = parsed;

    const result: StatusOutput = {};

    try {
      // Get specific item by ID
      if (id) {
        if (type === 'order' || type === 'all') {
          result.orders = [await this.getOrder(id)];
        }
        if (type === 'subscription' || type === 'all') {
          try {
            result.subscriptions = [await this.getSubscription(id)];
          } catch {
            // Not found, skip
          }
        }
        if (type === 'invoice' || type === 'all') {
          try {
            result.invoices = [await this.getInvoice(id)];
          } catch {
            // Not found, skip
          }
        }
      } else {
        // List items
        if (type === 'order' || type === 'all') {
          result.orders = await this.listOrders({ limit, status, start_date, end_date });
        }
        if (type === 'subscription' || type === 'all') {
          result.subscriptions = await this.listSubscriptions({ limit, status, email });
        }
        if (type === 'invoice' || type === 'all') {
          result.invoices = await this.listInvoices({ limit, status });
        }
      }

      // Calculate totals
      result.totals = this.calculateTotals(result);

      return result;

    } catch (error) {
      if (error instanceof PayPalClientError) {
        throw new Error(`Status check failed: ${error.toString()}`);
      }
      throw error;
    }
  }

  private async getOrder(orderId: string) {
    const order = await this.client.get<{
      id: string;
      status: string;
      purchase_units: Array<{
        amount: { currency_code: string; value: string };
        payments?: { captures?: Array<{ status: string }> };
      }>;
      create_time: string;
    }>(`/v2/checkout/orders/${orderId}`);

    const purchaseUnit = order.purchase_units[0];
    const captured = purchaseUnit?.payments?.captures?.some(c => c.status === 'COMPLETED') ?? false;

    return {
      id: order.id,
      status: order.status,
      amount: purchaseUnit?.amount.value || '0',
      currency: purchaseUnit?.amount.currency_code || 'USD',
      created: order.create_time,
      captured,
    };
  }

  private async getSubscription(subscriptionId: string) {
    const sub = await this.client.get<{
      id: string;
      status: string;
      plan_id: string;
      subscriber?: { email_address?: string };
      create_time: string;
    }>(`/v1/billing/subscriptions/${subscriptionId}`);

    return {
      id: sub.id,
      status: sub.status,
      plan_id: sub.plan_id,
      subscriber_email: sub.subscriber?.email_address,
      created: sub.create_time,
    };
  }

  private async getInvoice(invoiceId: string) {
    const invoice = await this.client.get<{
      id: string;
      status: string;
      detail: { total_amount: { currency_code: string; value: string } };
      invoice_date: string;
    }>(`/v2/invoicing/invoices/${invoiceId}`);

    return {
      id: invoice.id,
      status: invoice.status,
      amount: invoice.detail?.total_amount?.value || '0',
      currency: invoice.detail?.total_amount?.currency_code || 'USD',
      created: invoice.invoice_date,
    };
  }

  private async listOrders(options: { limit: number; status?: string; start_date?: string; end_date?: string }) {
    // PayPal doesn't have a simple list orders endpoint
    // This would typically be done via transactions API
    // For now, return empty array
    return [];
  }

  private async listSubscriptions(options: { limit: number; status?: string; email?: string }) {
    // List subscriptions - requires transactions API
    return [];
  }

  private async listInvoices(options: { limit: number; status?: string }) {
    try {
      const result = await this.client.get<{
        items: Array<{
          id: string;
          status: string;
          detail?: { total_amount: { currency_code: string; value: string } };
          invoice_date?: string;
        }>;
      }>(`/v2/invoicing/invoices?page_size=${options.limit}&total_required=true`);

      return (result.items || []).map(inv => ({
        id: inv.id,
        status: inv.status,
        amount: inv.detail?.total_amount?.value || '0',
        currency: inv.detail?.total_amount?.currency_code || 'USD',
        created: inv.invoice_date || '',
      }));
    } catch {
      return [];
    }
  }

  private calculateTotals(result: StatusOutput): { revenue: number; active_subscriptions: number; pending_payments: number } {
    const revenue = (result.orders || [])
      .filter(o => o.captured)
      .reduce((sum, o) => sum + parseFloat(o.amount), 0);

    const active_subscriptions = (result.subscriptions || [])
      .filter(s => s.status === 'ACTIVE')
      .length;

    const pending_payments = (result.orders || [])
      .filter(o => o.status === 'CREATED' || o.status === 'APPROVED')
      .length;

    return { revenue, active_subscriptions, pending_payments };
  }
}

export const statusToolDefinition = {
  name: 'status',
  description: `Get comprehensive status of PayPal orders, subscriptions, and invoices.

Check specific ID: { "id": "ORDER-XXX", "type": "order" }
List all: { "type": "all", "limit": 20 }
Filter by status: { "type": "subscription", "status": "active" }

Returns aggregated totals including revenue and active subscriptions.`,
  inputSchema: StatusInputSchema,
};
