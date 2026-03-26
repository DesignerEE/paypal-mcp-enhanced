// PayPal API Types

export interface PayPalConfig {
  clientId: string;
  clientSecret: string;
  environment: 'sandbox' | 'live';
  defaultCurrency?: string;
  autoCapture?: boolean;
  autoCreateProducts?: boolean;
}

export interface PayPalToken {
  access_token: string;
  token_type: string;
  expires_in: number;
  app_id: string;
}

// Product
export interface PayPalProduct {
  id: string;
  name: string;
  description?: string;
  type: 'PHYSICAL' | 'DIGITAL' | 'SERVICE';
  category?: string;
  image_url?: string;
  home_url?: string;
  create_time: string;
  update_time: string;
}

export interface CreateProductRequest {
  id?: string;
  name: string;
  description?: string;
  type?: 'PHYSICAL' | 'DIGITAL' | 'SERVICE';
  category?: string;
  image_url?: string;
  home_url?: string;
}

// Order
export interface PayPalAmount {
  currency_code: string;
  value: string;
}

export interface PayPalPurchaseUnit {
  reference_id?: string;
  amount: PayPalAmount;
  description?: string;
  custom_id?: string;
  invoice_id?: string;
  soft_descriptor?: string;
  items?: PayPalItem[];
}

export interface PayPalItem {
  name: string;
  quantity: string;
  unit_amount: PayPalAmount;
  description?: string;
  sku?: string;
  category?: 'DIGITAL_GOODS' | 'PHYSICAL_GOODS';
}

export interface PayPalOrder {
  id: string;
  status: PayPalOrderStatus;
  intent: 'CAPTURE' | 'AUTHORIZE';
  purchase_units: PayPalPurchaseUnit[];
  payer?: PayPalPayer;
  create_time: string;
  update_time: string;
  links: PayPalLink[];
}

export type PayPalOrderStatus =
  | 'CREATED'
  | 'SAVED'
  | 'APPROVED'
  | 'VOIDED'
  | 'COMPLETED'
  | 'PAYER_ACTION_REQUIRED';

export interface PayPalPayer {
  name?: { given_name?: string; surname?: string };
  email_address?: string;
  payer_id?: string;
  address?: PayPalAddress;
}

export interface PayPalAddress {
  address_line_1?: string;
  address_line_2?: string;
  admin_area_1?: string;
  admin_area_2?: string;
  postal_code?: string;
  country_code?: string;
}

export interface PayPalLink {
  href: string;
  rel: string;
  method?: string;
}

// Create Order Request
export interface CreateOrderRequest {
  intent?: 'CAPTURE' | 'AUTHORIZE';
  purchase_units: PayPalPurchaseUnit[];
  payer?: {
    email_address?: string;
    name?: { given_name?: string; surname?: string };
  };
  application_context?: {
    brand_name?: string;
    return_url?: string;
    cancel_url?: string;
    user_action?: 'CONTINUE' | 'PAY_NOW';
  };
}

// Captured Payment
export interface CapturedPayment {
  id: string;
  status: 'COMPLETED' | 'DECLINED' | 'FAILED' | 'PENDING';
  amount: PayPalAmount;
  final_capture?: boolean;
  seller_protection?: {
    status: string;
    dispute_categories: string[];
  };
  create_time: string;
  update_time: string;
}

export interface CaptureOrderResponse {
  id: string;
  status: PayPalOrderStatus;
  purchase_units: PayPalPurchaseUnit[];
}

// Error
export interface PayPalError {
  name: string;
  message: string;
  debug_id?: string;
  details?: Array<{
    issue: string;
    description?: string;
    field?: string;
    value?: string;
  }>;
  links?: PayPalLink[];
}
