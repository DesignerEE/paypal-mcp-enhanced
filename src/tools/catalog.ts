import { z } from 'zod';
import { PayPalClient } from '../paypal/client.js';

// Input schema
export const CatalogInputSchema = z.object({
  action: z.enum(['list', 'get', 'create', 'update', 'delete']),

  // Product
  product: z.object({
    id: z.string().optional(),
    name: z.string().optional(),
    description: z.string().optional(),
    type: z.enum(['PHYSICAL', 'DIGITAL', 'SERVICE']).optional(),
    category: z.string().optional(),
    image_url: z.string().url().optional(),
    home_url: z.string().url().optional(),
  }).optional(),

  // Plan
  plan: z.object({
    id: z.string().optional(),
    product_id: z.string().optional(),
    name: z.string().optional(),
    description: z.string().optional(),
    billing_cycles: z.array(z.object({
      frequency: z.object({
        interval_unit: z.enum(['DAY', 'WEEK', 'MONTH', 'YEAR']),
        interval_count: z.number(),
      }),
      tenure_type: z.enum(['TRIAL', 'REGULAR']),
      sequence: z.number(),
      total_cycles: z.number(),
      pricing_scheme: z.object({
        fixed_price: z.object({
          currency_code: z.string(),
          value: z.string(),
        }),
      }),
    })).optional(),
  }).optional(),

  // Filters
  type: z.enum(['products', 'plans']).optional(),
  limit: z.number().int().min(1).max(100).default(20),
  page: z.number().int().min(1).default(1),
});

export type CatalogInput = z.infer<typeof CatalogInputSchema>;

export interface CatalogOutput {
  success: boolean;
  action: string;
  type: string;
  data?: unknown;
  message: string;
}

/**
 * Catalog Tool - Manage products and subscription plans
 */
export class CatalogTool {
  private client: PayPalClient;

  constructor(client: PayPalClient) {
    this.client = client;
  }

  async execute(input: unknown): Promise<CatalogOutput> {
    const parsed = CatalogInputSchema.parse(input);
    const { action, product, plan, type, limit, page } = parsed;

    try {
      // Products
      if (type === 'products' || !type) {
        if (action === 'list') {
          return await this.listProducts(page, limit);
        }
        if (action === 'get' && product?.id) {
          return await this.getProduct(product.id);
        }
        if (action === 'create' && product?.name) {
          return await this.createProduct({
            name: product.name,
            description: product.description,
            type: product.type,
            category: product.category,
            image_url: product.image_url,
            home_url: product.home_url,
          });
        }
        if (action === 'update' && product?.id) {
          return await this.updateProduct(product.id, product);
        }
      }

      // Plans
      if (type === 'plans') {
        if (action === 'list') {
          return await this.listPlans(page, limit);
        }
        if (action === 'get' && plan?.id) {
          return await this.getPlan(plan.id);
        }
        if (action === 'create' && plan?.product_id && plan.name && plan.billing_cycles) {
          return await this.createPlan({
            product_id: plan.product_id,
            name: plan.name,
            description: plan.description,
            billing_cycles: plan.billing_cycles,
          });
        }
        if (action === 'update' && plan?.id) {
          return await this.updatePlan(plan.id, plan);
        }
      }

      return {
        success: false,
        action,
        type: type || 'unknown',
        message: `Invalid action/type combination`,
      };

    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return {
        success: false,
        action,
        type: type || 'unknown',
        message: `Error: ${message}`,
      };
    }
  }

  // Product operations
  private async listProducts(page: number, limit: number): Promise<CatalogOutput> {
    const result = await this.client.get<{
      products: Array<{
        id: string;
        name: string;
        description?: string;
        type: string;
        category?: string;
        create_time: string;
      }>;
      total_items: number;
    }>(`/v1/catalogs/products?page=${page}&page_size=${limit}&total_required=true`);

    return {
      success: true,
      action: 'list',
      type: 'products',
      data: result.products,
      message: `Found ${result.products.length} products`,
    };
  }

  private async getProduct(id: string): Promise<CatalogOutput> {
    const product = await this.client.get<{
      id: string;
      name: string;
      description?: string;
      type: string;
      category?: string;
      image_url?: string;
      home_url?: string;
      create_time: string;
    }>(`/v1/catalogs/products/${id}`);

    return {
      success: true,
      action: 'get',
      type: 'products',
      data: product,
      message: `Product: ${product.name}`,
    };
  }

  private async createProduct(data: {
    name: string;
    description?: string;
    type?: 'PHYSICAL' | 'DIGITAL' | 'SERVICE';
    category?: string;
    image_url?: string;
    home_url?: string;
  }): Promise<CatalogOutput> {
    const id = `PROD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const product = await this.client.post<{
      id: string;
      name: string;
    }>('/v1/catalogs/products', {
      id,
      name: data.name,
      description: data.description || data.name,
      type: data.type || 'DIGITAL',
      category: data.category || 'SOFTWARE',
      image_url: data.image_url,
      home_url: data.home_url,
    });

    return {
      success: true,
      action: 'create',
      type: 'products',
      data: product,
      message: `Created product: ${product.name} (${product.id})`,
    };
  }

  private async updateProduct(id: string, data: Record<string, unknown>): Promise<CatalogOutput> {
    // PayPal uses PATCH for updates
    const patches = Object.entries(data)
      .filter(([key]) => key !== 'id')
      .map(([path, value]) => ({
        op: 'replace',
        path: `/${path}`,
        value,
      }));

    await this.client.patch(`/v1/catalogs/products/${id}`, patches);

    return {
      success: true,
      action: 'update',
      type: 'products',
      data: { id },
      message: `Updated product ${id}`,
    };
  }

  // Plan operations
  private async listPlans(page: number, limit: number): Promise<CatalogOutput> {
    const result = await this.client.get<{
      plans: Array<{
        id: string;
        product_id: string;
        name: string;
        status: string;
        create_time: string;
      }>;
      total_items: number;
    }>(`/v1/billing/plans?page=${page}&page_size=${limit}&total_required=true`);

    return {
      success: true,
      action: 'list',
      type: 'plans',
      data: result.plans,
      message: `Found ${result.plans?.length || 0} plans`,
    };
  }

  private async getPlan(id: string): Promise<CatalogOutput> {
    const plan = await this.client.get<{
      id: string;
      product_id: string;
      name: string;
      status: string;
      billing_cycles: unknown[];
      create_time: string;
    }>(`/v1/billing/plans/${id}`);

    return {
      success: true,
      action: 'get',
      type: 'plans',
      data: plan,
      message: `Plan: ${plan.name}`,
    };
  }

  private async createPlan(data: {
    product_id: string;
    name: string;
    description?: string;
    billing_cycles: unknown[];
  }): Promise<CatalogOutput> {
    const id = `PLAN-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const plan = await this.client.post<{ id: string; name: string }>(
      '/v1/billing/plans',
      {
        id,
        product_id: data.product_id,
        name: data.name,
        description: data.description || data.name,
        billing_cycles: data.billing_cycles,
        payment_preferences: {
          auto_bill_outstanding: true,
          setup_fee_failure_action: 'CONTINUE',
        },
      }
    );

    return {
      success: true,
      action: 'create',
      type: 'plans',
      data: plan,
      message: `Created plan: ${plan.name} (${plan.id})`,
    };
  }

  private async updatePlan(id: string, data: Record<string, unknown>): Promise<CatalogOutput> {
    const patches = Object.entries(data)
      .filter(([key]) => key !== 'id')
      .map(([path, value]) => ({
        op: 'replace',
        path: `/${path}`,
        value,
      }));

    await this.client.patch(`/v1/billing/plans/${id}`, patches);

    return {
      success: true,
      action: 'update',
      type: 'plans',
      data: { id },
      message: `Updated plan ${id}`,
    };
  }
}

export const catalogToolDefinition = {
  name: 'catalog',
  description: `Manage PayPal products and subscription plans.

Products:
- List: { "action": "list", "type": "products" }
- Get: { "action": "get", "type": "products", "product": { "id": "PROD-XXX" } }
- Create: { "action": "create", "type": "products", "product": { "name": "My Product", "type": "DIGITAL" } }

Plans:
- List: { "action": "list", "type": "plans" }
- Get: { "action": "get", "type": "plans", "plan": { "id": "PLAN-XXX" } }`,
  inputSchema: CatalogInputSchema,
};
