# PayPal MCP Enhanced - Guía de Configuración

## Obtener Credenciales de PayPal (Paso a Paso)

### Paso 1: Crear Cuenta de Desarrollador PayPal

1. Ve a **https://developer.paypal.com/**
2. Haz clic en **"Log into Dashboard"** (arriba a la derecha)
3. Inicia sesión con tu cuenta PayPal o crea una nueva

### Paso 2: Crear una Aplicación Sandbox (para pruebas)

1. Después de iniciar sesión, ve a **My Apps & Credentials**
2. Asegúrate de que la pestaña **"Sandbox"** esté seleccionada (arriba)
3. Haz clic en **"Create App"**
4. Ingresa el nombre: `paypal-mcp-enhanced`
5. Haz clic en **"Create App"**

### Paso 3: Obtener Tus Credenciales

Después de crear la aplicación, verás:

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
│  [Show] ← Haz clic aquí para revelar                    │
└─────────────────────────────────────────────────────────┘
```

**Copia estos valores:**
- **Client ID** → Este es tu `PAYPAL_CLIENT_ID`
- **Secret** → Este es tu `PAYPAL_CLIENT_SECRET` (haz clic en "Show" para revelarlo)

### Paso 4: Crear Aplicación Live (para producción)

1. Cambia a la pestaña **"Live"** en My Apps & Credentials
2. Repite los pasos 2-3 para obtener credenciales de producción

⚠️ **¡Nunca compartas tu Secret!** Mantenlo seguro.

---

## Configuración

### Para Claude Desktop

Edita: `~/Claude/claude_desktop_config.json`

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

Agrega esta configuración:

```json
{
  "mcpServers": {
    "paypal-enhanced": {
      "command": "node",
      "args": ["/RUTA/ABSOLUTA/A/paypal-mcp-enhanced/dist/index.js"],
      "env": {
        "PAYPAL_CLIENT_ID": "TU_CLIENT_ID_SANDBOX_AQUI",
        "PAYPAL_CLIENT_SECRET": "TU_CLIENT_SECRET_SANDBOX_AQUI",
        "PAYPAL_ENVIRONMENT": "sandbox",
        "DEFAULT_CURRENCY": "USD"
      }
    }
  }
}
```

### Para Producción (Modo Live)

```json
{
  "mcpServers": {
    "paypal-enhanced": {
      "command": "node",
      "args": ["/RUTA/ABSOLUTA/A/paypal-mcp-enhanced/dist/index.js"],
      "env": {
        "PAYPAL_CLIENT_ID": "TU_CLIENT_ID_LIVE_AQUI",
        "PAYPAL_CLIENT_SECRET": "TU_CLIENT_SECRET_LIVE_AQUI",
        "PAYPAL_ENVIRONMENT": "live",
        "DEFAULT_CURRENCY": "USD"
      }
    }
  }
}
```

---

## Referencia de Variables de Entorno

| Variable | Requerido | Descripción | Ejemplo |
|----------|-----------|-------------|---------|
| `PAYPAL_CLIENT_ID` | ✅ Sí | Client ID de la App PayPal | `AaBbCc...` |
| `PAYPAL_CLIENT_SECRET` | ✅ Sí | Secret de la App PayPal | `EFGhIJ...` |
| `PAYPAL_ENVIRONMENT` | No | `sandbox` o `live` | `sandbox` |
| `DEFAULT_CURRENCY` | No | Código de moneda predeterminado | `USD`, `EUR`, `MXN` |
| `AUTO_CAPTURE` | No | Capturar pagos automáticamente | `true` |
| `AUTO_CREATE_PRODUCTS` | No | Crear productos automáticamente | `true` |

---

## Probar Tu Configuración

Después de configurar, reinicia Claude Desktop y prueba:

```
Crear un pago PayPal por $10.00
```

Deberías recibir un enlace de pago como:
```
https://www.sandbox.paypal.com/checkoutnow?token=ORDER-XXX
```

---

## Cuentas de Prueba Sandbox

PayPal proporciona cuentas de prueba para testing en sandbox:

1. Ve a **Developer Dashboard** → **Sandbox** → **Accounts**
2. Verás dos cuentas de prueba:
   - **Cuenta Business** (comercio) - para recibir pagos
   - **Cuenta Personal** (comprador) - para hacer pagos

3. Haz clic en la cuenta personal para ver:
   - **Email** (ej.: `sb-buyer@personal.example.com`)
   - **Password** (haz clic para revelar)

Usa estas credenciales para iniciar sesión en `https://www.sandbox.paypal.com` durante las pruebas.

---

## Solución de Problemas

### Error "Invalid Client Id"
- Verifica que hayas copiado el Client ID completo
- Asegúrate de usar credenciales Sandbox con `PAYPAL_ENVIRONMENT=sandbox`

### Error "Authentication failed"
- Verifica que el Client Secret sea correcto (sin espacios extra)
- Revisa que tu aplicación esté activa en el Developer Dashboard

### Error "Environment mismatch"
- Asegúrate de que `PAYPAL_ENVIRONMENT` coincida con el tipo de credenciales
- Credenciales Sandbox ≠ Credenciales Live

### El enlace de pago no funciona
- Para Sandbox: Usa las cuentas de prueba sandbox (ver arriba)
- Para Live: Asegúrate de que tu cuenta business de PayPal esté verificada

---

## Mejores Prácticas de Seguridad

1. ✅ **Nunca subas credenciales** a git
2. ✅ **Usa variables de entorno** (no hardcodeadas)
3. ✅ **Usa Sandbox** para desarrollo/pruebas
4. ✅ **Rota los secrets** si se comprometen
5. ✅ **Restringe permisos** de la app en PayPal Dashboard
6. ✅ **Habilita verificación de webhooks** en producción

---

## Referencia Rápida

| Entorno | URL de Credenciales | Sitio PayPal |
|---------|---------------------|--------------|
| Sandbox | developer.paypal.com | sandbox.paypal.com |
| Live | developer.paypal.com | paypal.com |

---

## Siguientes Pasos

1. ✅ Obtener credenciales del PayPal Developer Dashboard
2. ✅ Agregar a la configuración de Claude Desktop
3. ✅ Reiniciar Claude Desktop
4. ✅ Probar con: "Crear pago PayPal por $10"
5. ✅ Usar cuenta de prueba sandbox para completar el pago
