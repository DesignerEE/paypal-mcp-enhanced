# PayPal MCP (Model Context Protocol) Research Report

## 1. PayPal's Official MCP Server Implementation

### Overview
PayPal officially launched their MCP server rollout in 2025 to enable **agentic commerce** - allowing AI agents to interact with PayPal services through natural language. PayPal provides **two official deployment options**:

### Official Resources
- **GitHub Repository**: [paypal/paypal-mcp-server](https://github.com/paypal/paypal-mcp-server)
- **Documentation**: [docs.paypal.ai/developer/tools/ai/mcp-quickstart](https://docs.paypal.ai/developer/tools/ai/mcp-quickstart)
- **Community Blog**: [PayPal Begins Rollout of MCP Servers](https://developer.paypal.com/community/blog/paypal-model-context-protocol/)
- **Agent Toolkit**: [paypal/agent-toolkit](https://github.com/paypal/agent-toolkit)

### Deployment Options

#### A. Local MCP Server (Agent Toolkit)
- Self-hosted on developer's machine
- Full control over configuration
- Requires Node.js 18+
- Uses `@paypal/mcp` npm package

#### B. Remote MCP Server (Cloud-Hosted)
- PayPal-hosted endpoints
- OAuth authentication via PayPal login
- Supports seamless cross-device continuity
- **Sandbox**: `https://mcp.sandbox.paypal.com`
- **Production**: `https://mcp.paypal.com`

---

## 2. Configuration with Claude and AI Tools

### Claude Desktop Configuration

#### Local MCP Server Setup

Add to `~/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "paypal": {
      "command": "npx",
      "args": [
        "-y",
        "@paypal/mcp",
        "--tools=all"
      ],
      "env": {
        "PAYPAL_ACCESS_TOKEN": "YOUR_PAYPAL_ACCESS_TOKEN",
        "PAYPAL_ENVIRONMENT": "SANDBOX"
      }
    }
  }
}
```

#### Remote MCP Server Setup (SSE Transport)

```json
{
  "mcpServers": {
    "paypal-mcp-server": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://mcp.sandbox.paypal.com/sse"
      ]
    }
  }
}
```

#### Remote MCP Server Setup (Streamable HTTP)

```json
{
  "mcpServers": {
    "paypal-mcp-server": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://mcp.sandbox.paypal.com/http"
      ]
    }
  }
}
```

### Supported MCP Clients
- **Claude Desktop** (Anthropic)
- **Cursor AI**
- **Cline**
- **GitHub Copilot**
- **Google ADK** (Agent Development Kit)

### Google ADK Integration Example

```python
from google.adk.agents import Agent
from google.adk.tools.mcp_tool import McpToolset
from google.adk.tools.mcp_tool.mcp_session_manager import StdioConnectionParams
from mcp import StdioServerParameters

PAYPAL_ENVIRONMENT = "SANDBOX"
PAYPAL_ACCESS_TOKEN = "YOUR_PAYPAL_ACCESS_TOKEN"

root_agent = Agent(
    model="gemini-2.5-pro",
    name="paypal_agent",
    instruction="Help users manage their PayPal account",
    tools=[
        McpToolset(
            connection_params=StdioConnectionParams(
                server_params=StdioServerParameters(
                    command="npx",
                    args=["-y", "@paypal/mcp", "--tools=all"],
                    env={
                        "PAYPAL_ACCESS_TOKEN": PAYPAL_ACCESS_TOKEN,
                        "PAYPAL_ENVIRONMENT": PAYPAL_ENVIRONMENT,
                    }
                ),
                timeout=300,
            ),
        )
    ],
)
```

---

## 3. Available Tools/Functions

The official PayPal MCP server exposes **25+ tools** across 7 categories:

### 📄 Invoices (7 tools)
| Tool | Description |
|------|-------------|
| `create_invoice` | Create a new invoice |
| `list_invoices` | List invoices with pagination/filtering |
| `get_invoice` | Retrieve specific invoice details |
| `send_invoice` | Send invoice to recipients |
| `send_invoice_reminder` | Send payment reminder |
| `cancel_sent_invoice` | Cancel a sent invoice |
| `generate_invoice_qr_code` | Generate QR code for invoice |

### 💳 Payments (5 tools)
| Tool | Description |
|------|-------------|
| `create_order` | Create a new order |
| `get_order` | Retrieve order details |
| `pay_order` | Capture authorized payment |
| `create_refund` | Process a refund |
| `get_refund` | Get refund details |

### 📊 Catalog Management (4 tools)
| Tool | Description |
|------|-------------|
| `create_product` | Add product to catalog |
| `list_products` | List products with filtering |
| `show_product_details` | Get product info |
| `update_product` | Modify existing product |

### 🔄 Subscription Management (7 tools)
| Tool | Description |
|------|-------------|
| `create_subscription_plan` | Create new plan |
| `list_subscription_plans` | List available plans |
| `show_subscription_plan_details` | Get plan details |
| `update_plan` | Modify existing plan |
| `create_subscription` | Subscribe a customer |
| `show_subscription_details` | Get subscription info |
| `update_subscription` | Modify subscription |
| `cancel_subscription` | Cancel active subscription |

### ⚠️ Dispute Management (3 tools)
| Tool | Description |
|------|-------------|
| `list_disputes` | View all disputes |
| `get_dispute` | Get dispute details |
| `accept_dispute_claim` | Resolve in buyer's favor |

### 📦 Shipment Tracking (2 tools)
| Tool | Description |
|------|-------------|
| `create_shipment_tracking` | Add tracking record |
| `get_shipment_tracking` | Retrieve tracking info |

### 📈 Reporting & Insights (2 tools)
| Tool | Description |
|------|-------------|
| `list_transactions` | View transaction history |
| `get_merchant_insights` | Business analytics |

### Tool Selection
Enable specific tools using `--tools` flag:
```bash
# Enable all tools
npx -y @paypal/mcp --tools=all

# Enable specific tools only
npx -y @paypal/mcp --tools=invoices.create,invoices.send,orders.create
```

Tool identifiers use dot notation:
- `invoices.create`, `invoices.list`, `invoices.send`
- `orders.create`, `orders.get`, `orders.capture`
- `products.create`, `products.list`
- `subscriptionPlans.create`, `subscriptions.create`

---

## 4. Authentication & API Integration Patterns

### Authentication Methods

#### Method 1: Access Token (Local Server)
1. Get Client ID and Secret from [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/)
2. Generate access token via OAuth2:

```bash
curl -v https://api-m.sandbox.paypal.com/v1/oauth2/token \
  -H "Accept: application/json" \
  -H "Accept-Language: en_US" \
  -u "CLIENT_ID:CLIENT_SECRET" \
  -d "grant_type=client_credentials"
```

3. Use token in `PAYPAL_ACCESS_TOKEN` environment variable

#### Method 2: OAuth with PayPal Login (Remote Server)
- Automatic authentication via PayPal login page
- Consent-based authorization
- Tokens stored in `~/.mcp-auth`
- Cross-device session continuity

### Environment Configuration

| Variable | Description | Values |
|----------|-------------|--------|
| `PAYPAL_ACCESS_TOKEN` | OAuth access token | Generated token |
| `PAYPAL_ENVIRONMENT` | API environment | `SANDBOX` or `PRODUCTION` |
| `PAYPAL_CLIENT_ID` | App client ID (alternative auth) | From Developer Dashboard |
| `PAYPAL_CLIENT_SECRET` | App client secret | From Developer Dashboard |

### Token Lifecycle
- **Sandbox tokens**: Valid 3-8 hours
- **Production tokens**: Valid 8 hours
- **Recommendation**: Implement automatic token refresh

### Security Best Practices
1. Store credentials in environment variables, never in code
2. Use sandbox environment for development
3. Implement token refresh logic
4. Use `--tools` flag to limit permissions to only needed functions
5. Secure `~/.mcp-auth` directory for remote auth tokens

---

## 5. Open Source Implementations & Examples

### Official PayPal Repositories

| Repository | Description | Language |
|------------|-------------|----------|
| [paypal/paypal-mcp-server](https://github.com/paypal/paypal-mcp-server) | Official MCP server | TypeScript |
| [paypal/agent-toolkit](https://github.com/paypal/agent-toolkit) | Agent framework integration toolkit | TypeScript |

### Community Implementations

| Repository | Author | Description | License |
|------------|--------|-------------|---------|
| [DynamicEndpoints/Paypal-MCP](https://github.com/DynamicEndpoints/Paypal-MCP) | DynamicEndpoints | Extended MCP with additional features | MIT |
| [kumartheashwani/paypal-java-mcp-server](https://github.com/kumartheashwani/paypal-java-mcp-server) | kumartheashwani | Java-based MCP implementation | - |
| [akramIOT/paypal_mcp_server](https://github.com/akramIOT/paypal_mcp_server) | akramIOT | Unofficial PayPal MCP server | - |

### Docker Images
- `acuvity/mcp-server-paypal` - Containerized PayPal MCP server

### Community Resources
- **Smithery Registry**: `@DynamicEndpoints/Paypal-MCP` - One-click installation for Claude Desktop
- **MCP Hub**: [aimcp.info](https://www.aimcp.info/en/g/8e5d1f9c-7d2f-45c0-9276-b39dfc7c4295)
- **MCP.so**: [PayPal MCP listing](https://mcp.so/server/PayPal-MCP)
- **Remote MCP**: [remote-mcp.com/servers/paypal](https://www.remote-mcp.com/servers/paypal)
- **LobeHub**: [PayPal MCP Server](https://lobehub.com/mcp/dynamicendpoints-paypal-mcp)

### Extended Features (Community)

The DynamicEndpoints implementation adds:
- **Payment Tokens**: `create_payment_token`
- **Payouts**: `create_payout` for batch payments
- **Partner Referrals**: Partner onboarding
- **Web Profiles**: Customized checkout experiences
- **Enhanced Error Handling**: Input validation and sanitization

---

## Quick Start Commands

```bash
# Run official PayPal MCP server locally
npx -y @paypal/mcp --tools=all PAYPAL_ACCESS_TOKEN="YOUR_TOKEN" PAYPAL_ENVIRONMENT="SANDBOX"

# Install via Smithery (community)
npx -y @smithery/cli install @DynamicEndpoints/Paypal-MCP --client claude
```

---

## Summary

PayPal's official MCP server provides a robust, production-ready implementation for integrating PayPal services with AI agents. The dual deployment model (local vs. remote) offers flexibility for different use cases. The comprehensive toolset covers invoicing, payments, subscriptions, disputes, and reporting - enabling full agentic commerce workflows.

**Key URLs**:
- Main Portal: https://mcp.paypal.com
- Documentation: https://docs.paypal.ai/developer/tools/ai/mcp-quickstart
- GitHub: https://github.com/paypal/paypal-mcp-server
- Developer Dashboard: https://developer.paypal.com/dashboard/

---

*Research conducted via Kimi AI agent with web search and fetch capabilities.*
