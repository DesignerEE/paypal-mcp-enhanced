import { z } from 'zod';
import { PayPalClient, PayPalClientError } from '../paypal/client.js';

// Input schema for subscribe tool
export const SubscribeInputSchema = z.object({
  // Required
  name: z.string().min(1, 'Subscription name is required'),
  price: z.number().positive('Price must be positive'),

  // Frequency
  interval: z.enum(['day', 'week', 'month', 'year']).default('month'),
  interval_count: z.number().int().positive().default(1),

  // Optional
  currency: z.string().length(3).default('USD'),
  trial_days: z.number().int().min(0).optional(),
  setup_fee: z.number().min(0).optional(),

  // Product
  product: z.object({
    name: z.string(),
    description: z.string().optional(),
  }).optional(),

  // Customer for immediate subscription
  subscriber_email: z.string().email().optional(),

  // Settings
  settings: z.object({
    return_url: z.string().url().optional(),
    cancel_url: z.string().url().optional(),
    auto_bill_outstanding: z.boolean().default(true),
    payment_failure_threshold: z.number().int().default(3),
  }).optional(),
});

export type SubscribeInput = z.infer<typeof SubscribeInputSchema>;

export interface SubscribeOutput {
  success: boolean;
  plan_id: string;
  plan_name: string;
  product_id: string;
  billing_cycle: string;
  price: string;
  currency: string;
  subscription_id?: string;
  approval_link?: string;
  message: string;
}

interface SubscribeSettings {
  return_url?: string;
  cancel_url?: string;
  auto_bill_outstanding?: boolean;
  payment_failure_threshold?: number;
}

/**
 * Subscribe Tool - Create subscription plans and subscriptions in one call
 */
export class SubscribeTool {
  private client: PayPalClient;

  constructor(client: PayPalClient) {
    this.client = client;
  }

  async execute(input: unknown): Promise<SubscribeOutput> {
    const parsed = SubscribeInputSchema.parse(input);
    const {
      name,
      price,
      interval,
      interval_count,
      currency,
      trial_days,
      setup_fee,
      product,
      subscriber_email,
    } = parsed;

    const settings: SubscribeSettings = parsed.settings || {};

    try {
      // Step 1: Create product (always auto-create for subscriptions)
      let productId: string;
      if (product) {
        const createdProduct = await this.createProduct(
          product.name,
          product.description
        );
        productId = createdProduct.id;
      } else {
        // Create default product
        const createdProduct = await this.createProduct(
          `Subscription: ${name}`,
          `Auto-created subscription product`
        );
        productId = createdProduct.id;
      }

      // Step 2: Create billing plan
      const plan = await this.createPlan({
        productId,
        name,
        price,
        currency,
        interval,
        intervalCount: interval_count,
        trialDays: trial_days,
        setupFee: setup_fee,
      });

      // Step 3: If subscriber_email provided, create subscription
      let subscriptionId: string | undefined;
      let approvalLink: string | undefined;

      if (subscriber_email) {
        const subscription = await this.createSubscription({
          planId: plan.id,
          subscriberEmail: subscriber_email,
          returnUrl: settings.return_url,
          cancelUrl: settings.cancel_url,
        });
        subscriptionId = subscription.id;
        approvalLink = subscription.links.find((l: { rel: string; href: string }) => l.rel === 'approve')?.href;
      }

      return {
        success: true,
        plan_id: plan.id,
        plan_name: name,
        product_id: productId,
        billing_cycle: `${interval_count} ${interval}${interval_count > 1 ? 's' : ''}`,
        price: price.toFixed(2),
        currency,
        subscription_id: subscriptionId,
        approval_link: approvalLink,
        message: approvalLink
          ? `Subscription created. Customer should approve at: ${approvalLink}`
          : `Plan created. Use plan_id to create subscriptions.`,
      };

    } catch (error) {
      if (error instanceof PayPalClientError) {
        throw new Error(`PayPal error: ${error.toString()}`);
      }
      throw error;
    }
  }

  private async createProduct(name: string, description?: string) {
    const productId = `PROD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    return this.client.post<{ id: string }>('/v1/catalogs/products', {
      id: productId,
      name,
      description: description || `Subscription product: ${name}`,
      type: 'SERVICE',
      category: 'SOFTWARE',
    });
  }

  private async createPlan(options: {
    productId: string;
    name: string;
    price: number;
    currency: string;
    interval: string;
    intervalCount: number;
    trialDays?: number;
    setupFee?: number;
  }) {
    const planId = `PLAN-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const billingCycles: unknown[] = [];

    // Trial cycle if specified
    if (options.trialDays && options.trialDays > 0) {
      billingCycles.push({
        frequency: {
          interval_unit: 'DAY',
          interval_count: options.trialDays,
        },
        tenure_type: 'TRIAL',
        sequence: 1,
        total_cycles: 1,
        pricing_scheme: {
          fixed_price: {
            currency_code: options.currency,
            value: '0',
          },
        },
      });
    }

    // Regular billing cycle
    billingCycles.push({
      frequency: {
        interval_unit: options.interval.toUpperCase(),
        interval_count: options.intervalCount,
      },
      tenure_type: 'REGULAR',
      sequence: billingCycles.length + 1,
      total_cycles: 0, // Infinite
      pricing_scheme: {
        fixed_price: {
          currency_code: options.currency,
          value: options.price.toFixed(2),
        },
      },
    });

    // Setup fee if specified
    const paymentPreferences: Record<string, unknown> = {
      auto_bill_outstanding: true,
      setup_fee_failure_action: 'CONTINUE',
      payment_failure_threshold: 3,
    };

    if (options.setupFee && options.setupFee > 0) {
      paymentPreferences.setup_fee = {
        currency_code: options.currency,
        value: options.setupFee.toFixed(2),
      };
    }

    return this.client.post<{ id: string }>('/v1/billing/plans', {
      id: planId,
      product_id: options.productId,
      name: options.name,
      description: `${options.name} - ${options.interval}ly subscription`,
      billing_cycles: billingCycles,
      payment_preferences: paymentPreferences,
    });
  }

  private async createSubscription(options: {
    planId: string;
    subscriberEmail: string;
    returnUrl?: string;
    cancelUrl?: string;
  }) {
    const body: Record<string, unknown> = {
      plan_id: options.planId,
      subscriber: {
        email_address: options.subscriberEmail,
      },
    };

    const applicationContext: Record<string, unknown> = {
      user_action: 'SUBSCRIBE_NOW',
    };

    if (options.returnUrl) {
      applicationContext.return_url = options.returnUrl;
    }
    if (options.cancelUrl) {
      applicationContext.cancel_url = options.cancelUrl;
    }

    if (Object.keys(applicationContext).length > 1) {
      body.application_context = applicationContext;
    }

    return this.client.post<{ id: string; links: { rel: string; href: string }[] }>(
      '/v1/billing/subscriptions',
      body
    );
  }
}

export const subscribeToolDefinition = {
  name: 'subscribe',
  description: `Create a subscription plan and optionally start a subscription in one call.

Minimal: { "name": "Pro Plan", "price": 29.99 }
With trial: { "name": "Enterprise", "price": 199, "interval": "year", "trial_days": 14 }
With subscriber: { "name": "Pro", "price": 29.99, "subscriber_email": "user@example.com" }

Returns plan_id and optionally subscription_id with approval_link for the customer.`,
  inputSchema: SubscribeInputSchema,
};
