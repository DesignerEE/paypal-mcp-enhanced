# Tarjeta de Referencia Rápida

## Lista de Credenciales

```
┌────────────────────────────────────────────────────────────┐
│  📍 Panel de Desarrollador PayPal                          │
│  https://developer.paypal.com/                             │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  1. Iniciar sesión → My Apps & Credentials                 │
│  2. Crear App (Sandbox para pruebas, Live para producción) │
│  3. Copiar:                                                │
│     ☐ Client ID     → PAYPAL_CLIENT_ID                     │
│     ☐ Secret        → PAYPAL_CLIENT_SECRET                 │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

## Plantilla de Configuración

```json
{
  "mcpServers": {
    "paypal-enhanced": {
      "command": "node",
      "args": ["/RUTA/A/paypal-mcp-enhanced/dist/index.js"],
      "env": {
        "PAYPAL_CLIENT_ID": "PEGAR_AQUI",
        "PAYPAL_CLIENT_SECRET": "PEGAR_AQUI",
        "PAYPAL_ENVIRONMENT": "sandbox",
        "DEFAULT_CURRENCY": "USD"
      }
    }
  }
}
```

## Comando de Prueba

```
Crear un pago PayPal por $10
```

## Herramientas (7)

| Herramienta | Una línea |
|-------------|-----------|
| pay | `{ "amount": 99 }` |
| capture | `{ "order_id": "ORDER-XXX" }` |
| subscribe | `{ "name": "Pro", "price": 29.99 }` |
| status | `{ "type": "all" }` |
| catalog | `{ "action": "list", "type": "products" }` |
| refund | `{ "action": "refund", "refund": { "order_id": "..." } }` |
| webhooks | `{ "action": "list" }` |

## Login Sandbox

- **URL:** https://www.sandbox.paypal.com
- **Credenciales:** Developer Dashboard → Sandbox → Accounts
