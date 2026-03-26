# PayPal MCP Enhanced

An enhanced Model Context Protocol (MCP) server for PayPal integration. Simplifies payment operations with minimal API calls while maintaining full PayPal functionality.

## What is MCP?

MCP (Model Context Protocol) is a standardized protocol that allows AI assistants to connect to external tools and services. With this MCP server, your AI assistant can:

- Create PayPal payment links
- Manage subscriptions
- Process refunds
- Check payment status
- Handle webhooks

All through natural language commands.

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│   AI Assistant  │ ◄──► │  PayPal MCP     │ ◄──► │   PayPal API    │
│  (Claude/Cursor)│      │  (this server)  │      │                 │
└─────────────────┘      └─────────────────┘      └─────────────────┘
```

## Features

- **🖥️ Full CLI Support** - Use PayPal directly from command line with intuitive commands
- **🤖 MCP Server** - Full AI assistant integration with Claude, Cursor, and more
- **7 Powerful Tools** - Cover payments, subscriptions, refunds, webhooks, and more
- **Auto-Create Products** - Products are created automatically when processing payments
- **Smart Defaults** - Minimal input required, sensible defaults applied
- **Full PayPal API Coverage** - Orders, subscriptions, products, plans, refunds, disputes, webhooks
- **Type-Safe** - Built with TypeScript and Zod validation

## Installation

### Quick Start with npx

```bash
npx paypal-mcp-enhanced
```

### Global Installation

```bash
npm install -g paypal-mcp-enhanced
paypal-mcp-enhanced
```

### Local Development

```bash
git clone <repo-url>
cd paypalMCP
npm install
npm run build
npm start
```

---

## CLI Usage

The PayPal MCP Enhanced includes a full-featured CLI for direct command-line access to all PayPal operations.

### General Syntax

```bash
paypal-mcp <command> [options]
```

### Commands Overview

| Command | Description | Example |
|---------|-------------|---------|
| `pay` | Create a payment order | `paypal-mcp pay --amount 99.00` |
| `capture` | Capture an approved order | `paypal-mcp capture --order-id ORDER-XXX` |
| `subscribe` | Create subscription plan | `paypal-mcp subscribe --name Pro --price 29.99` |
| `status` | Check order/subscription status | `paypal-mcp status --id ORDER-XXX` |
| `catalog` | Manage products and plans | `paypal-mcp catalog --action list` |
| `refund` | Process refunds | `paypal-mcp refund --order-id ORDER-XXX` |
| `webhooks` | Manage webhooks | `paypal-mcp webhooks --action list` |
| (no args) | Start MCP server | `paypal-mcp` |
| `--help` | Show help | `paypal-mcp --help` |
| `--version` | Show version | `paypal-mcp --version` |

### `pay` - Create Payments

**Options:**

| Option | Required | Default | Description |
|--------|----------|---------|-------------|
| `--amount` | ✅ | - | Payment amount (e.g., 99.00) |
| `--currency` | ❌ | USD | 3-letter currency code |
| `--product-name` | ❌ | - | Product name (auto-creates product) |
| `--product-desc` | ❌ | - | Product description |
| `--customer-email` | ❌ | - | Customer email for prefilled checkout |
| `--customer-name` | ❌ | - | Customer name |
| `--return-url` | ❌ | - | URL after successful payment |
| `--cancel-url` | ❌ | - | URL if customer cancels |
| `--no-capture` | ❌ | false | Don't auto-capture after approval |

**Examples:**

```bash
# Simple payment
paypal-mcp pay --amount 99.00

# Payment with product
paypal-mcp pay --amount 199.00 \
  --product-name "Enterprise License" \
  --product-desc "Full enterprise access"

# Payment with customer info
paypal-mcp pay --amount 49.99 \
  --product-name "Pro Plan" \
  --customer-email "user@example.com" \
  --customer-name "John Doe"

# Payment with custom URLs
paypal-mcp pay --amount 99.00 \
  --return-url "https://mysite.com/success" \
  --cancel-url "https://mysite.com/cancel"

# Different currency
paypal-mcp pay --amount 79.99 --currency EUR

# Manual capture (for order verification)
paypal-mcp pay --amount 99.00 --no-capture
```

**Output:**

```json
{
  "success": true,
  "order_id": "5O190127TN364715T",
  "status": "CREATED",
  "amount": "99.00",
  "currency": "USD",
  "payment_link": "https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T",
  "product_id": "PROD-ABC123",
  "message": "Payment link created. Customer should visit: https://...",
  "captured": false
}
```

### `capture` - Capture Orders

**Options:**

| Option | Required | Description |
|--------|----------|-------------|
| `--order-id` | ✅ | PayPal order ID to capture |

**Example:**

```bash
paypal-mcp capture --order-id 5O190127TN364715T
```

### `subscribe` - Create Subscriptions

**Options:**

| Option | Required | Default | Description |
|--------|----------|---------|-------------|
| `--name` | ✅ | - | Plan name |
| `--price` | ✅ | - | Price per billing cycle |
| `--interval` | ❌ | month | Billing interval: day, week, month, year |
| `--trial-days` | ❌ | - | Trial period in days |
| `--subscriber-email` | ❌ | - | Start subscription for this email |

**Examples:**

```bash
# Simple monthly subscription
paypal-mcp subscribe --name "Pro Plan" --price 29.99

# Yearly subscription
paypal-mcp subscribe --name "Annual Pro" --price 299.00 --interval year

# With trial period
paypal-mcp subscribe --name "Enterprise" --price 199.00 \
  --interval month --trial-days 14

# Create plan and start subscription
paypal-mcp subscribe --name "Pro Plan" --price 29.99 \
  --subscriber-email "user@example.com"
```

### `status` - Check Status

**Options:**

| Option | Required | Default | Description |
|--------|----------|---------|-------------|
| `--id` | ❌ | - | Specific ID to query |
| `--type` | ❌ | all | Type: order, subscription, invoice, all |
| `--status` | ❌ | - | Filter by status |
| `--limit` | ❌ | 20 | Max results to return |

**Examples:**

```bash
# Get overview of all activity
paypal-mcp status

# Check specific order
paypal-mcp status --id 5O190127TN364715T --type order

# List active subscriptions
paypal-mcp status --type subscription --status active

# List recent orders
paypal-mcp status --type order --limit 50
```

### `catalog` - Manage Products & Plans

**Options:**

| Option | Required | Default | Description |
|--------|----------|---------|-------------|
| `--action` | ❌ | list | Action: list, create, delete |
| `--type` | ❌ | products | Type: products, plans |
| `--product-name` | ❌ | - | Product name (for create) |
| `--product-desc` | ❌ | - | Product description (for create) |

**Examples:**

```bash
# List all products
paypal-mcp catalog --action list --type products

# List subscription plans
paypal-mcp catalog --action list --type plans

# Create a product
paypal-mcp catalog --action create --type products \
  --product-name "Premium Widget" \
  --product-desc "High-quality widget with premium features"
```

### `refund` - Process Refunds

**Options:**

| Option | Required | Description |
|--------|----------|-------------|
| `--action` | ❌ | Action: refund, dispute_list, dispute_accept (default: refund) |
| `--order-id` | For refund | Order ID to refund |
| `--amount` | ❌ | Partial refund amount |
| `--dispute-id` | For disputes | Dispute ID |

**Examples:**

```bash
# Full refund
paypal-mcp refund --order-id 5O190127TN364715T

# Partial refund
paypal-mcp refund --order-id 5O190127TN364715T --amount 25.00

# List disputes
paypal-mcp refund --action dispute_list

# Accept dispute
paypal-mcp refund --action dispute_accept --dispute-id DIS-123456
```

### `webhooks` - Manage Webhooks

**Options:**

| Option | Required | Description |
|--------|----------|-------------|
| `--action` | ❌ | Action: list, create, delete, test (default: list) |
| `--url` | For create | Webhook URL |
| `--name` | ❌ | Webhook name |
| `--webhook-id` | For delete/test | Webhook ID |

**Examples:**

```bash
# List webhooks
paypal-mcp webhooks --action list

# Create webhook
paypal-mcp webhooks --action create \
  --url "https://mysite.com/webhook/paypal" \
  --name "Order Notifications"

# Test webhook
paypal-mcp webhooks --action test --webhook-id WH-123456

# Delete webhook
paypal-mcp webhooks --action delete --webhook-id WH-123456
```

---

## Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PAYPAL_CLIENT_ID` | Yes | - | PayPal API Client ID |
| `PAYPAL_CLIENT_SECRET` | Yes | - | PayPal API Client Secret |
| `PAYPAL_ENVIRONMENT` | No | `sandbox` | `sandbox` or `live` |
| `DEFAULT_CURRENCY` | No | `USD` | Default currency code |
| `AUTO_CAPTURE` | No | `true` | Auto-capture approved payments |
| `AUTO_CREATE_PRODUCTS` | No | `true` | Auto-create products when needed |

### Getting PayPal Credentials

1. Go to [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/)
2. Create a new app or use an existing one
3. Copy the **Client ID** and **Client Secret**
4. For testing, use sandbox credentials; for production, use live credentials

## MCP Client Setup

### Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `~/.config/Claude/claude_desktop_config.json` (Linux):

```json
{
  "mcpServers": {
    "paypal": {
      "command": "npx",
      "args": ["-y", "paypal-mcp-enhanced"],
      "env": {
        "PAYPAL_CLIENT_ID": "your_client_id",
        "PAYPAL_CLIENT_SECRET": "your_client_secret",
        "PAYPAL_ENVIRONMENT": "sandbox"
      }
    }
  }
}
```

### Claude Code

Create `.mcp.json` in your project:

```json
{
  "mcpServers": {
    "paypal": {
      "command": "npx",
      "args": ["-y", "paypal-mcp-enhanced"],
      "env": {
        "PAYPAL_CLIENT_ID": "your_client_id",
        "PAYPAL_CLIENT_SECRET": "your_client_secret"
      }
    }
  }
}
```

### Cursor

Create `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "paypal": {
      "command": "npx",
      "args": ["-y", "paypal-mcp-enhanced"],
      "env": {
        "PAYPAL_CLIENT_ID": "your_client_id",
        "PAYPAL_CLIENT_SECRET": "your_client_secret"
      }
    }
  }
}
```

### Using mcp-config CLI

This project includes `mcp-config`, a CLI tool for managing MCP server configurations across different AI platforms.

#### Install the CLI

```bash
cd mcp-config
npm install
npm run build
npm link  # Makes 'mcp-config' available globally
```

#### Configure PayPal MCP

**Interactive mode:**
```bash
cd /path/to/your/project
mcp-config add paypal
# Follow prompts for command, args, and environment variables
```

**Non-interactive mode:**
```bash
mcp-config add paypal \
  --command npx \
  --args="-y,paypal-mcp-enhanced" \
  --env PAYPAL_CLIENT_ID=your_client_id \
  --env PAYPAL_CLIENT_SECRET=your_secret \
  --env PAYPAL_ENVIRONMENT=sandbox
```

#### Platform-specific configuration

```bash
# For Cursor
mcp-config add paypal --platform cursor --command npx --args="-y,paypal-mcp-enhanced" --env PAYPAL_CLIENT_ID=xxx --env PAYPAL_CLIENT_SECRET=xxx

# For VS Code Copilot
mcp-config add paypal --platform vscode-copilot --command npx --args="-y,paypal-mcp-enhanced" --env PAYPAL_CLIENT_ID=xxx --env PAYPAL_CLIENT_SECRET=xxx

# For Claude Desktop (global)
mcp-config add paypal --platform claude-desktop --global --command npx --args="-y,paypal-mcp-enhanced" --env PAYPAL_CLIENT_ID=xxx --env PAYPAL_CLIENT_SECRET=xxx
```

#### Verify configuration

```bash
mcp-config list
```

See [mcp-config/README.md](mcp-config/README.md) for full documentation.

## Tools Reference

### `pay` - Create Payment

Create a PayPal payment with a single call. Auto-creates products if provided.

**Minimal:**
```json
{ "amount": 99.00 }
```

**With product:**
```json
{
  "amount": 99.00,
  "product": {
    "name": "Pro License",
    "description": "Annual license for Pro features"
  }
}
```

**Full options:**
```json
{
  "amount": 99.00,
  "currency": "EUR",
  "product": {
    "name": "Pro License",
    "description": "Annual license",
    "category": "SOFTWARE"
  },
  "customer": {
    "email": "user@example.com",
    "name": "John Doe"
  },
  "settings": {
    "return_url": "https://mysite.com/success",
    "cancel_url": "https://mysite.com/cancel",
    "brand_name": "My Company"
  }
}
```

**Returns:**
- `order_id` - PayPal order ID
- `payment_link` - URL for customer to complete payment
- `product_id` - ID of created product (if auto-created)

---

### `capture` - Capture Payment

Capture an approved PayPal order after customer completes payment.

```json
{ "order_id": "ORDER-XXX" }
```

**Returns:**
- `status` - Capture status
- `transaction_id` - PayPal transaction ID
- `amount` - Captured amount

---

### `subscribe` - Create Subscription

Create a subscription plan and optionally start a subscription.

**Minimal (creates plan):**
```json
{
  "name": "Pro Plan",
  "price": 29.99
}
```

**With interval:**
```json
{
  "name": "Enterprise",
  "price": 199.00,
  "interval": "year"
}
```

**With trial:**
```json
{
  "name": "Enterprise",
  "price": 199.00,
  "interval": "year",
  "trial_days": 14
}
```

**Start subscription for customer:**
```json
{
  "name": "Pro Plan",
  "price": 29.99,
  "subscriber_email": "user@example.com",
  "subscriber_name": "John Doe"
}
```

**Returns:**
- `plan_id` - Created plan ID
- `subscription_id` - Subscription ID (if subscriber provided)
- `approval_link` - URL for customer approval (if subscription started)

---

### `status` - Check Status

Get comprehensive status of orders, subscriptions, and invoices.

**Check specific order:**
```json
{
  "id": "ORDER-XXX",
  "type": "order"
}
```

**Check subscription:**
```json
{
  "id": "SUB-XXX",
  "type": "subscription"
}
```

**List all (aggregated):**
```json
{
  "type": "all",
  "limit": 20
}
```

**Filter by status:**
```json
{
  "type": "subscription",
  "status": "active"
}
```

**Returns:**
- Aggregated totals (revenue, active subscriptions)
- List of matching items with details

---

### `catalog` - Manage Products & Plans

Manage PayPal products and subscription plans.

**List products:**
```json
{
  "action": "list",
  "type": "products"
}
```

**Create product:**
```json
{
  "action": "create",
  "type": "products",
  "product": {
    "name": "My Product",
    "description": "Product description",
    "category": "SOFTWARE",
    "type": "DIGITAL"
  }
}
```

**Get specific product:**
```json
{
  "action": "get",
  "type": "products",
  "id": "PROD-XXX"
}
```

**List subscription plans:**
```json
{
  "action": "list",
  "type": "plans",
  "product_id": "PROD-XXX"
}
```

---

### `refund` - Handle Refunds & Disputes

Process refunds and manage disputes.

**Full refund:**
```json
{
  "action": "refund",
  "refund": {
    "order_id": "ORDER-XXX"
  }
}
```

**Partial refund:**
```json
{
  "action": "refund",
  "refund": {
    "order_id": "ORDER-XXX",
    "amount": 50.00,
    "reason": "Partial service"
  }
}
```

**List disputes:**
```json
{
  "action": "dispute_list"
}
```

**Get dispute details:**
```json
{
  "action": "dispute_get",
  "dispute_id": "DIS-XXX"
}
```

**Accept dispute:**
```json
{
  "action": "dispute_accept",
  "dispute_id": "DIS-XXX"
}
```

---

### `webhooks` - Manage Webhooks

Create and manage PayPal webhook notifications.

**Create webhook:**
```json
{
  "action": "create",
  "webhook": {
    "url": "https://example.com/webhook",
    "name": "My Webhook",
    "event_types": ["PAYMENT.CAPTURE.COMPLETED", "PAYMENT.CAPTURE.DENIED"]
  }
}
```

**List webhooks:**
```json
{
  "action": "list"
}
```

**Get webhook details:**
```json
{
  "action": "get",
  "webhook": {
    "id": "WH-XXX"
  }
}
```

**Delete webhook:**
```json
{
  "action": "delete",
  "webhook": {
    "id": "WH-XXX"
  }
}
```

**Test webhook:**
```json
{
  "action": "test",
  "webhook": {
    "id": "WH-XXX",
    "event_type": "PAYMENT.CAPTURE.COMPLETED"
  }
}
```

## Example Usage with AI

Once configured in your MCP client, you can use natural language:

```
"Create a $99 payment link for my Pro License product"
→ Uses 'pay' tool, returns payment_link

"Check the status of order ORDER-ABC123"
→ Uses 'status' tool with type: "order"

"Create a monthly subscription plan for $29.99 called Starter Plan"
→ Uses 'subscribe' tool

"Refund order ORDER-ABC123 partially for $50"
→ Uses 'refund' tool with partial amount

"List all my PayPal products"
→ Uses 'catalog' tool with action: "list"
```

## How It Works

### Payment Flow

```
1. You: "Create a $99 payment for Pro License"
   ↓
2. AI calls 'pay' tool with amount and product info
   ↓
3. PayPal MCP creates order, returns payment_link
   ↓
4. You share payment_link with customer
   ↓
5. Customer pays via PayPal
   ↓
6. You: "Capture order ORDER-XXX"
   ↓
7. AI calls 'capture' tool, payment is finalized
```

### Subscription Flow

```
1. You: "Create a $29/month Pro Plan subscription"
   ↓
2. AI calls 'subscribe' tool
   ↓
3. PayPal MCP creates product + plan
   ↓
4. Returns plan_id and approval_link (if subscriber provided)
   ↓
5. Customer approves subscription
   ↓
6. Use 'status' tool to check subscription state
```

## Comparison with Official PayPal MCP

| Feature | Official PayPal MCP | PayPal MCP Enhanced |
|---------|---------------------|---------------------|
| Tools count | 20+ granular tools | 7 unified tools |
| Product creation | Manual, separate calls | Automatic with payment |
| Subscription setup | 3+ API calls | 1 call |
| Status checking | Separate endpoints | Aggregated view |
| Webhooks | Not included | Full support |
| Refunds & Disputes | Partial | Complete |
| Learning curve | High (many tools) | Low (intuitive tools) |

## Development

```bash
# Install dependencies
npm install

# Development mode (watch)
npm run dev

# Development CLI
npm run dev:cli -- pay --amount 99.00

# Build
npm run build

# Run MCP server
npm start

# Run CLI
npm run cli -- pay --amount 99.00
```

## Project Structure

```
paypalMCP/
├── src/
│   ├── index.ts              # MCP server entry point
│   ├── cli.ts                # CLI entry point
│   ├── tools/
│   │   ├── pay.ts            # Payment tool
│   │   ├── subscribe.ts      # Subscription tool
│   │   ├── status.ts         # Status tool
│   │   ├── catalog.ts        # Catalog management
│   │   ├── refund.ts         # Refunds & disputes
│   │   └── webhooks.ts       # Webhook management
│   ├── paypal/
│   │   ├── client.ts         # PayPal API client
│   │   ├── products.ts       # Products API wrapper
│   │   └── orders.ts         # Orders API wrapper
│   └── types/
│       └── paypal.ts         # TypeScript definitions
├── dist/                     # Compiled JavaScript
│   ├── index.js              # MCP server
│   └── cli.js                # CLI binary
├── mcp-config/               # CLI config tool
├── .env.example              # Environment variables template
├── package.json
└── README.md
```

## Troubleshooting

### "PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are required"

Set the environment variables in your MCP client configuration or export them before running.

### "Invalid credentials"

1. Verify your credentials in the PayPal Developer Dashboard
2. Ensure you're using sandbox credentials with `PAYPAL_ENVIRONMENT=sandbox`
3. Check for typos in the credentials

### Payment link not working

1. Ensure the order wasn't already captured
2. Check that `PAYPAL_ENVIRONMENT` matches your credentials (sandbox vs live)
3. Verify the customer is using the correct PayPal sandbox account for testing

### Webhook not receiving events

1. Verify the webhook URL is publicly accessible
2. Use a service like ngrok for local testing
3. Check PayPal webhook logs in Developer Dashboard

## Documentation

| Language | File |
|----------|------|
| Quick Reference | [docs/QUICKREF.md](docs/QUICKREF.md) |
| Setup Guide | [docs/SETUP.md](docs/SETUP.md) |

## License

MIT
