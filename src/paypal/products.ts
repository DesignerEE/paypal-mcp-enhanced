import { PayPalClient } from './client.js';
import {
  PayPalProduct,
  CreateProductRequest,
} from '../types/paypal.js';

export class ProductsAPI {
  constructor(private client: PayPalClient) {}

  /**
   * Create a product (auto-generates ID if not provided)
   */
  async create(request: CreateProductRequest): Promise<PayPalProduct> {
    const product: Record<string, unknown> = {
      id: request.id || this.generateProductId(),
      name: request.name,
      type: request.type || 'DIGITAL',
    };

    if (request.description) product.description = request.description;
    if (request.category) product.category = request.category;
    if (request.image_url) product.image_url = request.image_url;
    if (request.home_url) product.home_url = request.home_url;

    return this.client.post<PayPalProduct>('/v1/catalogs/products', product);
  }

  /**
   * Get product by ID
   */
  async get(productId: string): Promise<PayPalProduct> {
    return this.client.get<PayPalProduct>(`/v1/catalogs/products/${productId}`);
  }

  /**
   * List products
   */
  async list(page = 1, pageSize = 20): Promise<{ products: PayPalProduct[] }> {
    return this.client.get<{ products: PayPalProduct[] }>(
      `/v1/catalogs/products?page=${page}&page_size=${pageSize}&total_required=true`
    );
  }

  /**
   * Find or create product by name
   */
  async findOrCreate(name: string, description?: string): Promise<PayPalProduct> {
    // Try to find existing product
    const { products } = await this.list(1, 100);
    const existing = products.find(p =>
      p.name.toLowerCase() === name.toLowerCase()
    );

    if (existing) {
      return existing;
    }

    // Create new product
    return this.create({
      name,
      description: description || `Auto-created: ${name}`,
      type: 'DIGITAL',
    });
  }

  private generateProductId(): string {
    return `PROD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  }
}
