# PayPal MCP Enhanced - Setup Guide

## Getting PayPal Credentials (Step by Step)

### Step 1: Create PayPal Developer Account

1. Go to **https://developer.paypal.com/**
2. Click **"Log into Dashboard"** (top right)
3. Log in with your PayPal account or create a new one

### Step 2: Create a Sandbox Application (for testing)

1. After logging in, go to **My Apps & Credentials**
2. Make sure **"Sandbox"** tab is selected (top toggle)
3. Click **"Create App"**
4. Enter app name: `paypal-mcp-enhanced`
5. Click **"Create App"**

### Step 3: Get Your Credentials

After creating the app, you'll see:

```
┌─────────────────────────────────────────────────────────┐
│  Client ID                                               │
│  ┌─────────────────────────────────────────────────────┐│
│  │ AaBbCcDdEeFf123456789012345678901234567890123456... ││
│  └─────────────────────────────────────────────────────┘│
│                                                          │
│  Secret                                                  │
│  ┌─────────────────────────────────────────────────────┐│
│  •••••••••••••••••••••••••••••••••••••••••••••••••••• ││
│  └─────────────────────────────────────────────────────┘│
│  [Show] ← Click this to reveal                          │
└─────────────────────────────────────────────────────────┘
```

**Copy these values:**
- **Client ID** → This is your `PAYPAL_CLIENT_ID`
- **Secret** → This is your `PAYPAL_CLIENT_SECRET` (click "Show" to reveal)

### Step 4: Create Live Application (for production)

1. Toggle to **"Live"** tab in My Apps & Credentials
2. Repeat steps 2-3 to get production credentials

⚠️ **Never share your Secret!** Keep it secure.

---

## Configuration

### For Claude Desktop

Edit: `~/Claude/claude_desktop_config.json`

**macOS:**
```bash
code ~/Library/Application\ Support/Claude/claude_desktop_config.json
```

**Windows:**
```bash
code %APPDATA%\Claude\claude_desktop_config.json
```

**Linux:**
```bash
code ~/.config/Claude/claude_desktop_config.json
```

Add this configuration:

```json
{
  "mcpServers": {
    "paypal-enhanced": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/paypal-mcp-enhanced/dist/index.js"],
      "env": {
        "PAYPAL_CLIENT_ID": "YOUR_SANDBOX_CLIENT_ID_HERE",
        "PAYPAL_CLIENT_SECRET": "YOUR_SANDBOX_CLIENT_SECRET_HERE",
        "PAYPAL_ENVIRONMENT": "sandbox",
        "DEFAULT_CURRENCY": "USD"
      }
    }
  }
}
```

### For Production (Live Mode)

```json
{
  "mcpServers": {
    "paypal-enhanced": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/paypal-mcp-enhanced/dist/index.js"],
      "env": {
        "PAYPAL_CLIENT_ID": "YOUR_LIVE_CLIENT_ID_HERE",
        "PAYPAL_CLIENT_SECRET": "YOUR_LIVE_CLIENT_SECRET_HERE",
        "PAYPAL_ENVIRONMENT": "live",
        "DEFAULT_CURRENCY": "USD"
      }
    }
  }
}
```

---

## Environment Variables Reference

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `PAYPAL_CLIENT_ID` | ✅ Yes | PayPal App Client ID | `AaBbCc...` |
| `PAYPAL_CLIENT_SECRET` | ✅ Yes | PayPal App Secret | `EFGhIJ...` |
| `PAYPAL_ENVIRONMENT` | No | `sandbox` or `live` | `sandbox` |
| `DEFAULT_CURRENCY` | No | Default currency code | `USD`, `EUR` |
| `AUTO_CAPTURE` | No | Auto-capture payments | `true` |
| `AUTO_CREATE_PRODUCTS` | No | Auto-create products | `true` |

---

## Testing Your Setup

After configuration, restart Claude Desktop and try:

```
Create a PayPal payment for $10.00
```

You should receive a payment link like:
```
https://www.sandbox.paypal.com/checkoutnow?token=ORDER-XXX
```

---

## Sandbox Testing Accounts

PayPal provides test accounts for sandbox testing:

1. Go to **Developer Dashboard** → **Sandbox** → **Accounts**
2. You'll see two test accounts:
   - **Business account** (merchant) - for receiving payments
   - **Personal account** (buyer) - for making payments

3. Click on personal account to see:
   - **Email** (e.g., `sb-buyer@personal.example.com`)
   - **Password** (click to reveal)

Use these credentials to log in at `https://www.sandbox.paypal.com` during testing.

---

## Troubleshooting

### "Invalid Client Id" Error
- Double-check you copied the full Client ID
- Make sure you're using Sandbox credentials with `PAYPAL_ENVIRONMENT=sandbox`

### "Authentication failed" Error
- Verify Client Secret is correct (no extra spaces)
- Check that your app is active in Developer Dashboard

### "Environment mismatch" Error
- Ensure `PAYPAL_ENVIRONMENT` matches your credentials type
- Sandbox credentials ≠ Live credentials

### Payment link doesn't work
- For Sandbox: Use sandbox test accounts (see above)
- For Live: Ensure your PayPal business account is verified

---

## Security Best Practices

1. ✅ **Never commit credentials** to git
2. ✅ **Use environment variables** (not hardcoded)
3. ✅ **Use Sandbox** for development/testing
4. ✅ **Rotate secrets** if compromised
5. ✅ **Restrict app permissions** in PayPal Dashboard
6. ✅ **Enable webhook verification** in production

---

## Quick Reference

| Environment | Credentials URL | PayPal Site |
|-------------|-----------------|-------------|
| Sandbox | developer.paypal.com | sandbox.paypal.com |
| Live | developer.paypal.com | paypal.com |

---

## Next Steps

1. ✅ Get credentials from PayPal Developer Dashboard
2. ✅ Add to Claude Desktop config
3. ✅ Restart Claude Desktop
4. ✅ Test with: "Create PayPal payment for $10"
5. ✅ Use sandbox test account to complete payment
