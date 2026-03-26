import { PayPalConfig, PayPalToken, PayPalError } from '../types/paypal.js';

export class PayPalClient {
  private config: PayPalConfig;
  private token: PayPalToken | null = null;
  private tokenExpiry: number = 0;

  private get baseUrl(): string {
    return this.config.environment === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';
  }

  constructor(config: PayPalConfig) {
    this.config = {
      defaultCurrency: 'USD',
      autoCapture: true,
      autoCreateProducts: true,
      ...config,
    };
  }

  private async getAccessToken(): Promise<string> {
    // Check if token is still valid (with 60s buffer)
    if (this.token && Date.now() < this.tokenExpiry - 60000) {
      return this.token.access_token;
    }

    const credentials = Buffer.from(
      `${this.config.clientId}:${this.config.clientSecret}`
    ).toString('base64');

    const response = await fetch(`${this.baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: 'grant_type=client_credentials',
    });

    if (!response.ok) {
      const error = await response.json() as PayPalError;
      throw new PayPalClientError('Failed to get access token', error);
    }

    this.token = await response.json() as PayPalToken;
    this.tokenExpiry = Date.now() + (this.token.expires_in * 1000);

    return this.token.access_token;
  }

  async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const accessToken = await this.getAccessToken();

    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'PayPal-Request-Id': `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new PayPalClientError(
        `PayPal API error: ${response.status}`,
        data as PayPalError
      );
    }

    return data as T;
  }

  // Convenience methods
  async get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  async patch<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body);
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }

  get config_defaults() {
    return {
      defaultCurrency: this.config.defaultCurrency,
      autoCapture: this.config.autoCapture,
      autoCreateProducts: this.config.autoCreateProducts,
    };
  }
}

export class PayPalClientError extends Error {
  constructor(
    message: string,
    public readonly details: PayPalError | null
  ) {
    super(message);
    this.name = 'PayPalClientError';
  }

  toString(): string {
    let msg = this.message;
    if (this.details) {
      msg += `\nDebug ID: ${this.details.debug_id}`;
      if (this.details.details) {
        for (const detail of this.details.details) {
          msg += `\n  - ${detail.issue}: ${detail.description || ''}`;
        }
      }
    }
    return msg;
  }
}
