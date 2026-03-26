import { PayPalClient } from './client.js';
import {
  PayPalOrder,
  CreateOrderRequest,
  CaptureOrderResponse,
  PayPalPurchaseUnit,
} from '../types/paypal.js';

export class OrdersAPI {
  private clientRef: PayPalClient;

  constructor(client: PayPalClient) {
    this.clientRef = client;
  }

  /**
   * Create an order
   */
  async create(request: CreateOrderRequest): Promise<PayPalOrder> {
    const order: Record<string, unknown> = {
      intent: request.intent || 'CAPTURE',
      purchase_units: request.purchase_units,
    };

    if (request.payer) order.payer = request.payer;
    if (request.application_context) {
      order.application_context = request.application_context;
    }

    return this.clientRef.post<PayPalOrder>('/v2/checkout/orders', order);
  }

  /**
   * Get order by ID
   */
  async get(orderId: string): Promise<PayPalOrder> {
    return this.clientRef.get<PayPalOrder>(`/v2/checkout/orders/${orderId}`);
  }

  /**
   * Capture payment for an order
   */
  async capture(orderId: string): Promise<CaptureOrderResponse & { purchase_units: PayPalPurchaseUnitWithPayments[] }> {
    return this.clientRef.post<CaptureOrderResponse & { purchase_units: PayPalPurchaseUnitWithPayments[] }>(
      `/v2/checkout/orders/${orderId}/capture`
    );
  }

  /**
   * Authorize an order
   */
  async authorize(orderId: string): Promise<PayPalOrder> {
    return this.clientRef.post<PayPalOrder>(
      `/v2/checkout/orders/${orderId}/authorize`
    );
  }

  /**
   * Create simplified order for payment
   */
  async createSimple(
    amount: number,
    currency: string,
    options: {
      description?: string;
      customId?: string;
      invoiceId?: string;
      returnUrl?: string;
      cancelUrl?: string;
      payerEmail?: string;
      payerName?: string;
      brandName?: string;
    } = {}
  ): Promise<{
    order: PayPalOrder;
    paymentLink: string;
  }> {
    const purchaseUnit: PayPalPurchaseUnit = {
      amount: {
        currency_code: currency,
        value: amount.toFixed(2),
      },
    };

    if (options.description) purchaseUnit.description = options.description;
    if (options.customId) purchaseUnit.custom_id = options.customId;
    if (options.invoiceId) purchaseUnit.invoice_id = options.invoiceId;

    const request: CreateOrderRequest = {
      intent: 'CAPTURE',
      purchase_units: [purchaseUnit],
    };

    if (options.returnUrl || options.cancelUrl || options.brandName) {
      request.application_context = {
        return_url: options.returnUrl,
        cancel_url: options.cancelUrl,
        brand_name: options.brandName,
        user_action: 'PAY_NOW',
      };
    }

    if (options.payerEmail || options.payerName) {
      request.payer = {};
      if (options.payerEmail) request.payer.email_address = options.payerEmail;
      if (options.payerName) {
        const parts = options.payerName.split(' ');
        request.payer.name = {
          given_name: parts[0],
          surname: parts.slice(1).join(' ') || undefined,
        };
      }
    }

    const order = await this.create(request);

    // Find approval link
    const paymentLink = order.links.find(l => l.rel === 'approve')?.href || '';

    return { order, paymentLink };
  }
}

interface PayPalPurchaseUnitWithPayments extends PayPalPurchaseUnit {
  payments?: {
    captures?: Array<{
      id: string;
      status: string;
      amount: { currency_code: string; value: string };
    }>;
  };
}
