import { z } from 'zod';
import { PayPalClient } from '../paypal/client.js';

import { PayPalClientError } from '../paypal/client.js';

// Input schema
export const RefundInputSchema = z.object({
  action: z.enum(['refund', 'list', 'get', 'dispute_list', 'dispute_get', 'dispute_accept']),

  // Refund parameters
  refund: z.object({
    order_id: z.string().optional(),
    capture_id: z.string().optional(),
    amount: z.number().positive().optional(),
    currency: z.string().length(3).default('USD'),
    reason: z.string().optional(),
    invoice_id: z.string().optional(),
    note_to_payer: z.string().optional(),
  }).optional(),

  // Dispute parameters
  dispute_id: z.string().optional(),

  // Filters
  filters: z.object({
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    transaction_id: z.string().optional(),
    limit: z.number().int().min(1).max(100).default(20),
  }).optional(),
});

export type RefundInput = z.infer<typeof RefundInputSchema>;

export interface RefundOutput {
  success: boolean;
  action: string;
  data?: unknown;
  message: string;
}

/**
 * Refund Tool - Handle refunds and disputes
 */
export class RefundTool {
  private client: PayPalClient;

  constructor(client: PayPalClient) {
    this.client = client;
  }

  async execute(input: unknown): Promise<RefundOutput> {
    const parsed = RefundInputSchema.parse(input);
    const { action, refund, dispute_id, filters } = parsed;

    try {
      switch (action) {
        case 'refund':
          return await this.processRefund(refund);

        case 'list':
          return await this.listRefunds(filters);

        case 'get':
          if (!refund?.capture_id && !refund?.order_id) {
            throw new Error('capture_id or order_id is required');
          }
          return await this.getRefund(refund!.capture_id || refund!.order_id!);

        case 'dispute_list':
          return await this.listDisputes(filters);

        case 'dispute_get':
          if (!dispute_id) {
            throw new Error('dispute_id is required');
          }
          return await this.getDispute(dispute_id);

        case 'dispute_accept':
          if (!dispute_id) {
            throw new Error('dispute_id is required');
          }
          return await this.acceptDispute(dispute_id);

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

  private async processRefund(refund?: {
    capture_id?: string;
    order_id?: string;
    amount?: number;
    currency?: string;
    reason?: string;
    invoice_id?: string;
    note_to_payer?: string;
  }): Promise<RefundOutput> {
    if (!refund?.capture_id && !refund?.order_id) {
      throw new Error('capture_id or order_id is required');
    }

    let captureId = refund?.capture_id;

    // If order_id provided, get the capture ID from this order
    if (!captureId && refund?.order_id) {
      const order = await this.client.get<{
        purchase_units: Array<{
          payments?: {
            captures?: Array<{ id: string; status: string }>;
          };
        }>;
      }>(`/v2/checkout/orders/${refund.order_id}`);

      captureId = order.purchase_units[0]?.payments?.captures?.[0]?.id;
      if (!captureId) {
        throw new Error('No captured payment found for this order');
      }
    }

    const body: Record<string, unknown> = {};

    if (refund.amount) {
      body.amount = {
        currency_code: refund.currency || 'USD',
        value: refund.amount.toFixed(2),
      };
    }

    if (refund.reason) body.reason = refund.reason;
    if (refund.invoice_id) body.invoice_id = refund.invoice_id;
    if (refund.note_to_payer) body.note_to_payer = refund.note_to_payer;

    const result = await this.client.post<{
      id: string;
      status: string;
      amount?: { currency_code: string; value: string };
    }>(`/v2/payments/captures/${captureId}/refund`, body);

    return {
      success: result.status === 'COMPLETED',
      action: 'refund',
      data: {
        refund_id: result.id,
        status: result.status,
        amount: result.amount?.value,
        currency: result.amount?.currency_code,
      },
      message: result.status === 'COMPLETED'
        ? `Refund completed: ${result.amount?.value} ${result.amount?.currency_code}`
        : `Refund status: ${result.status}`,
    };
  }

  private async listRefunds(filters?: {
    start_date?: string;
    end_date?: string;
    transaction_id?: string;
    limit?: number;
  }): Promise<RefundOutput> {
    // PayPal transactions API for refund history
    const params = new URLSearchParams();
    if (filters?.start_date) params.append('start_date', filters.start_date);
    if (filters?.end_date) params.append('end_date', filters.end_date);
    if (filters?.transaction_id) params.append('transaction_id', filters.transaction_id);
    params.append('page_size', String(filters?.limit || 20));

    const result = await this.client.get<{
      transaction_details: Array<{
        transaction_info: {
          transaction_id: string;
          transaction_status: string;
          transaction_amount: { currency_code: string; value: string };
          time_stamp: string;
          transaction_event_code?: string;
        };
      }>;
    }>(`/v1/reporting/transactions?${params.toString()}`);

    // Filter for refunds
    const refunds = (result.transaction_details || []).filter(
      (t: { transaction_info: { transaction_event_code?: string } }) =>
        t.transaction_info.transaction_event_code?.startsWith('T12') // Refund codes
    );

    return {
      success: true,
      action: 'list',
      data: refunds,
      message: `Found ${refunds.length} refunds`,
    };
  }

  private async getRefund(refundId: string): Promise<RefundOutput> {
    const refund = await this.client.get<{
      id: string;
      status: string;
      amount?: { currency_code: string; value: string };
      create_time: string;
    }>(`/v2/payments/refunds/${refundId}`);

    return {
      success: true,
      action: 'get',
      data: {
        refund_id: refund.id,
        status: refund.status,
        amount: refund.amount?.value,
        currency: refund.amount?.currency_code,
        created: refund.create_time,
      },
      message: `Refund ${refund.id}: ${refund.status}`,
    };
  }

  private async listDisputes(filters?: {
    start_date?: string;
    end_date?: string;
    limit?: number;
  }): Promise<RefundOutput> {
    const params = new URLSearchParams();
    params.append('page_size', String(filters?.limit || 20));
    if (filters?.start_date) params.append('start_time', filters.start_date);
    if (filters?.end_date) params.append('end_time', filters.end_date);

    const result = await this.client.get<{
      items?: Array<{
        dispute_id: string;
        status: string;
        reason: string;
        amount?: { currency_code: string; value: string };
        create_time: string;
      }>;
    }>(`/v1/customer/disputes?${params.toString()}`);

    return {
      success: true,
      action: 'dispute_list',
      data: result.items || [],
      message: `Found ${(result.items || []).length} disputes`,
    };
  }

  private async getDispute(disputeId: string): Promise<RefundOutput> {
    const dispute = await this.client.get<{
      dispute_id: string;
      status: string;
      reason: string;
      amount?: { currency_code: string; value: string };
      create_time: string;
    }>(`/v1/customer/disputes/${disputeId}`);

    return {
      success: true,
      action: 'dispute_get',
      data: dispute,
      message: `Dispute ${dispute.dispute_id}: ${dispute.status} - ${dispute.reason}`,
    };
  }

  private async acceptDispute(disputeId: string): Promise<RefundOutput> {
    await this.client.post(
      `/v1/customer/disputes/${disputeId}/accept-claim`,
      { note: 'Claim accepted by merchant' }
    );

    return {
      success: true,
      action: 'dispute_accept',
      data: { dispute_id: disputeId },
      message: `Dispute ${disputeId} accepted - refund will be issued to buyer`,
    };
  }
}

export const refundToolDefinition = {
  name: 'refund',
  description: `Handle refunds and disputes in PayPal.

Refund by order: { "action": "refund", "refund": { "order_id": "ORDER-XXX" } }
Partial refund: { "action": "refund", "refund": { "order_id": "ORDER-XXX", "amount": 50.00 } }
List disputes: { "action": "dispute_list" }
Accept dispute: { "action": "dispute_accept", "dispute_id": "DIS-XXX" }`,
  inputSchema: RefundInputSchema,
};
