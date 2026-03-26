import { z } from 'zod';
import { PayPalClient, PayPalClientError } from '../paypal/client.js';
import { ProductsAPI } from '../paypal/products.js';
import { OrdersAPI } from '../paypal/orders.js';

// Input schema for pay tool
export const PayInputSchema = z.object({
  // Required: amount
  amount: z.number().positive('Amount must be positive'),

  // Optional: currency (default USD)
  currency: z.string().length(3).default('USD'),

  // Optional: product info (auto-creates if provided)
  product: z.object({
    name: z.string(),
    description: z.string().optional(),
  }).optional(),

  // Optional: customer info
  customer: z.object({
    email: z.string().email().optional(),
    name: z.string().optional(),
  }).optional(),

  // Optional: payment settings
  settings: z.object({
    capture: z.boolean().default(true),
    return_url: z.string().url().optional(),
    cancel_url: z.string().url().optional(),
    brand_name: z.string().optional(),
    custom_id: z.string().optional(),
    invoice_id: z.string().optional(),
  }).optional(),
});

export type PayInput = z.infer<typeof PayInputSchema>;

// Output schema
export interface PayOutput {
  success: boolean;
  order_id: string;
  status: string;
  amount: string;
  currency: string;
  payment_link: string;
  product_id?: string;
  message: string;
  captured: boolean;
}

interface SettingsType {
  capture?: boolean;
  return_url?: string;
  cancel_url?: string;
  brand_name?: string;
  custom_id?: string;
  invoice_id?: string;
}

/**
 * Pay Tool - Single call payment creation
 */
export class PayTool {
  private client: PayPalClient;
  private products: ProductsAPI;
  private orders: OrdersAPI;

  constructor(client: PayPalClient) {
    this.client = client;
    this.products = new ProductsAPI(client);
    this.orders = new OrdersAPI(client);
  }

  async execute(input: unknown): Promise<PayOutput> {
    const parsed = PayInputSchema.parse(input);
    const { amount, currency, product, customer } = parsed;
    const settings: SettingsType = parsed.settings || {};

    const {
      capture = true,
      return_url,
      cancel_url,
      brand_name,
      custom_id,
      invoice_id,
    } = settings;

    let productId: string | undefined;

    try {
      // Auto-create product if provided
      if (product && this.client.config_defaults.autoCreateProducts) {
        const created = await this.products.findOrCreate(
          product.name,
          product.description
        );
        productId = created.id;
      }

      // Create order
      const { order, paymentLink } = await this.orders.createSimple(
        amount,
        currency,
        {
          description: product?.name || `Payment of ${amount} ${currency}`,
          customId: custom_id || productId,
          invoiceId: invoice_id,
          returnUrl: return_url,
          cancelUrl: cancel_url,
          brandName: brand_name,
          payerEmail: customer?.email,
          payerName: customer?.name,
        }
      );

      return {
        success: true,
        order_id: order.id,
        status: order.status,
        amount: amount.toFixed(2),
        currency,
        payment_link: paymentLink,
        product_id: productId,
        message: `Payment link created. Customer should visit: ${paymentLink}`,
        captured: false,
      };

    } catch (error) {
      if (error instanceof PayPalClientError) {
        throw new Error(`PayPal error: ${error.toString()}`);
      }
      throw error;
    }
  }

  /**
   * Capture an approved order
   */
  async capture(orderId: string): Promise<{
    success: boolean;
    order_id: string;
    status: string;
    captured: boolean;
    transaction_id?: string;
  }> {
    try {
      const result = await this.orders.capture(orderId);

      const purchaseUnit = result.purchase_units[0] as {
        payments?: { captures?: Array<{ id: string; status: string }> }
      };
      const captureData = purchaseUnit?.payments?.captures?.[0];

      return {
        success: captureData?.status === 'COMPLETED',
        order_id: result.id,
        status: result.status,
        captured: captureData?.status === 'COMPLETED',
        transaction_id: captureData?.id,
      };

    } catch (error) {
      if (error instanceof PayPalClientError) {
        throw new Error(`Capture failed: ${error.toString()}`);
      }
      throw error;
    }
  }

  /**
   * Get order status
   */
  async status(orderId: string): Promise<{
    order_id: string;
    status: string;
    amount: string;
    currency: string;
    captured: boolean;
  }> {
    const order = await this.orders.get(orderId);

    const purchaseUnit = order.purchase_units[0] as {
      amount: { value: string; currency_code: string };
      payments?: { captures?: Array<{ status: string }> };
    };
    const captureData = purchaseUnit?.payments?.captures?.[0];

    return {
      order_id: order.id,
      status: order.status,
      amount: purchaseUnit?.amount.value || '0',
      currency: purchaseUnit?.amount.currency_code || 'USD',
      captured: captureData?.status === 'COMPLETED',
    };
  }
}

// Tool definition for MCP
export const payToolDefinition = {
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
After approval, use capture to finalize, or set up webhooks for automatic processing.`,
  inputSchema: PayInputSchema,
};
