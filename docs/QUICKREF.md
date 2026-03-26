# Quick Reference Card

## Credentials Checklist

```
┌────────────────────────────────────────────────────────────┐
│  📍 PayPal Developer Dashboard                             │
│  https://developer.paypal.com/                             │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  1. Log in → My Apps & Credentials                         │
│  2. Create App (Sandbox for testing, Live for production)  │
│  3. Copy:                                                  │
│     ☐ Client ID     → PAYPAL_CLIENT_ID                     │
│     ☐ Secret        → PAYPAL_CLIENT_SECRET                 │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

## Config Template

```json
{
  "mcpServers": {
    "paypal-enhanced": {
      "command": "node",
      "args": ["/PATH/TO/paypal-mcp-enhanced/dist/index.js"],
      "env": {
        "PAYPAL_CLIENT_ID": "PASTE_HERE",
        "PAYPAL_CLIENT_SECRET": "PASTE_HERE",
        "PAYPAL_ENVIRONMENT": "sandbox",
        "DEFAULT_CURRENCY": "USD"
      }
    }
  }
}
```

## Test Command

```
Create a PayPal payment for $10
```

## Tools (7)

| Tool | One-liner |
|------|-----------|
| pay | `{ "amount": 99 }` |
| capture | `{ "order_id": "ORDER-XXX" }` |
| subscribe | `{ "name": "Pro", "price": 29.99 }` |
| status | `{ "type": "all" }` |
| catalog | `{ "action": "list", "type": "products" }` |
| refund | `{ "action": "refund", "refund": { "order_id": "..." } }` |
| webhooks | `{ "action": "list" }` |

## Sandbox Login

- **URL:** https://www.sandbox.paypal.com
- **Credentials:** Developer Dashboard → Sandbox → Accounts
