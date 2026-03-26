# План: Улучшенный PayPal MCP Server

## Цель
Создать MCP сервер для PayPal с **минимальным количеством действий** для подключения платежей, но с **полной функциональностью подписок**.

---

## Анализ проблем официального PayPal MCP

### Недостатки:
1. **Слишком много инструментов** (25+) - сложно выбрать правильный
2. **Много обязательных параметров** - требует детального знания API
3. **Нет умных дефолтов** - каждая операция требует полного описания
4. **Разделены связанные операции** - create_order + capture_order вместо одного pay
5. **Слабая документация сильных сторон** - не очевидны возможности автоматизации

### Сильные стороны (недодокументированные):
1. **Автосоздание продуктов** - можно создавать продукты на лету при оплате
2. **Гибкие подписки** - поддержка trial, discount, billing cycles
3. **Webhooks** - уведомления о событиях
4. **Batch operations** - массовые операции
5. **Smart payment buttons** - интеграция с фронтендом

---

## Архитектура: "3+3" Model

### Принцип: 3 основных + 3 расширенных инструмента

```
┌─────────────────────────────────────────────────────────┐
│                    CORE TOOLS (3)                        │
├─────────────────────────────────────────────────────────┤
│  pay        → Оплата (one-time + auto-product)          │
│  subscribe  → Подписка (plan + subscription in one)     │
│  status     → Статус всего (orders, subs, invoices)     │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                   EXTENDED TOOLS (3)                     │
├─────────────────────────────────────────────────────────┤
│  catalog    → Управление каталогом (products, plans)    │
│  refund     → Возвраты и диспуты                        │
│  webhooks   → Настройка уведомлений                     │
└─────────────────────────────────────────────────────────┘
```

---

## Детальный дизайн инструментов

### 1. `pay` - Единый инструмент оплаты

**Философия**: "Опиши что продаёшь, остальное сделаем сами"

```typescript
interface PayInput {
  // Минимум - только сумма
  amount: number;
  currency?: string;  // default: "USD"

  // Опционально - товар (автосоздание)
  product?: {
    name: string;
    description?: string;
  };

  // Опционально - клиент
  customer?: {
    email?: string;
    name?: string;
  };

  // Опционально - настройки
  settings?: {
    capture?: boolean;        // auto-capture, default: true
    return_url?: string;
    cancel_url?: string;
  };
}
```

**Что делает один вызов:**
1. Создаёт продукт (если не существует)
2. Создаёт order
3. Captures payment (автоматически)
4. Возвращает ссылку на оплату ИЛИ статус completed

**Пример использования:**
```json
// Минимум
{ "amount": 99.00 }

// С товаром
{ "amount": 99.00, "product": { "name": "Pro License" } }

// Полный
{
  "amount": 99.00,
  "currency": "EUR",
  "product": { "name": "Pro License", "description": "Annual subscription" },
  "customer": { "email": "user@example.com" },
  "settings": { "return_url": "https://mysite.com/success" }
}
```

---

### 2. `subscribe` - Единый инструмент подписок

**Философия**: "Опиши периодичность и цену, план создадим автоматически"

```typescript
interface SubscribeInput {
  // Обязательное
  name: string;           // Название подписки
  price: number;          // Цена за период

  // Периодичность
  interval?: "day" | "week" | "month" | "year";  // default: "month"
  interval_count?: number;                        // default: 1

  // Опционально
  trial_days?: number;
  setup_fee?: number;
  currency?: string;      // default: "USD"

  // Товар
  product?: {
    name: string;
    description?: string;
  };

  // Для существующего клиента
  subscriber_id?: string;

  // Webhook для уведомлений
  webhook_url?: string;
}
```

**Что делает один вызов:**
1. Создаёт продукт (если нужно)
2. Создаёт план подписки
3. Активирует план
4. Создаёт subscription (если subscriber_id указан)
5. Возвращает plan_id И/ИЛИ subscription_id + approval_link

**Пример:**
```json
// Простая месячная подписка
{
  "name": "SaaS Pro",
  "price": 29.99
}

// С trial периодом
{
  "name": "Enterprise",
  "price": 199.00,
  "interval": "year",
  "trial_days": 14,
  "setup_fee": 499.00
}
```

---

### 3. `status` - Единый статус-чекер

**Философия**: "Один вызов - вся информация"

```typescript
interface StatusInput {
  // Что проверяем
  type?: "order" | "subscription" | "invoice" | "all";  // default: "all"

  // Идентификаторы
  id?: string;            // Конкретный ID
  email?: string;         // Все записи для email

  // Фильтры
  status?: "active" | "pending" | "completed" | "cancelled";
  limit?: number;         // default: 10
}
```

**Возвращает:**
```typescript
interface StatusOutput {
  orders?: Order[];
  subscriptions?: Subscription[];
  invoices?: Invoice[];

  // Агрегаты
  totals?: {
    revenue: number;
    active_subscriptions: number;
    pending_payments: number;
  };
}
```

---

### 4. `catalog` - Управление каталогом

```typescript
interface CatalogInput {
  action: "list" | "create" | "update" | "delete";

  // Для products
  product?: {
    id?: string;
    name: string;
    description?: string;
    type?: "PHYSICAL" | "DIGITAL" | "SERVICE";
    category?: string;
    image_url?: string;
    home_url?: string;
  };

  // Для plans
  plan?: {
    id?: string;
    product_id: string;
    name: string;
    billing_cycles: BillingCycle[];
    payment_preferences?: PaymentPreferences;
  };

  filters?: {
    type?: "products" | "plans";
    limit?: number;
  };
}
```

---

### 5. `refund` - Возвраты и диспуты

```typescript
interface RefundInput {
  action: "refund" | "list" | "dispute_list" | "dispute_accept";

  // Для возврата
  refund?: {
    order_id: string;
    amount?: number;      // partial if specified
    reason?: string;
  };

  // Фильтры
  filters?: {
    start_date?: string;
    end_date?: string;
    status?: string;
  };
}
```

---

### 6. `webhooks` - Управление уведомлениями

```typescript
interface WebhookInput {
  action: "create" | "list" | "delete" | "test";

  webhook?: {
    url: string;
    events?: string[];    // default: all payment events
  };

  id?: string;            // for delete/test
}
```

---

## Структура проекта

```
paypal-mcp-enhanced/
├── src/
│   ├── index.ts              # MCP server entry
│   ├── tools/
│   │   ├── pay.ts            # Единый инструмент оплаты
│   │   ├── subscribe.ts      # Подписки
│   │   ├── status.ts         # Статус
│   │   ├── catalog.ts        # Каталог
│   │   ├── refund.ts         # Возвраты
│   │   └── webhooks.ts       # Webhooks
│   ├── paypal/
│   │   ├── client.ts         # PayPal API client
│   │   ├── products.ts       # Product operations
│   │   ├── orders.ts         # Order operations
│   │   ├── subscriptions.ts  # Subscription operations
│   │   └── webhooks.ts       # Webhook handling
│   ├── utils/
│   │   ├── validators.ts     # Input validation
│   │   ├── transformers.ts   # Response transformation
│   │   └── errors.ts         # Error handling
│   └── types/
│       └── paypal.ts         # TypeScript types
├── package.json
├── tsconfig.json
└── README.md
```

---

## Умные дефолты

### Автоматические значения:
| Параметр | Дефолт | Логика |
|----------|--------|--------|
| `currency` | USD | Из конфига или USD |
| `capture` | true | Авто-захват платежа |
| `interval` | month | Самый частый сценарий |
| `interval_count` | 1 | Базовый период |
| `product.type` | DIGITAL | Для SaaS/online |
| `plan.status` | ACTIVE | Готов к использованию |

### Автосоздание:
1. **Продукт** → если не указан, создаётся "Virtual Product {timestamp}"
2. **План** → если не указан для подписки, создаётся базовый план
3. **Invoice** → опционально генерируется для каждой оплаты

---

## Сравнение с официальным MCP

| Операция | Официальный | Наш |
|----------|-------------|-----|
| Создать оплату | 2-3 вызова (product → order → capture) | **1 вызов** `pay` |
| Создать подписку | 3-4 вызова (product → plan → activate → subscribe) | **1 вызов** `subscribe` |
| Проверить статус | 3+ вызова (orders, subs, invoices отдельно) | **1 вызов** `status` |
| Общее количество инструментов | 25+ | **6** |

---

## Этапы разработки

### Phase 1: Core (2-3 дня)
- [ ] Базовая структура проекта
- [ ] PayPal client с auth
- [ ] `pay` tool
- [ ] `subscribe` tool
- [ ] `status` tool

### Phase 2: Extended (1-2 дня)
- [ ] `catalog` tool
- [ ] `refund` tool
- [ ] `webhooks` tool

### Phase 3: Polish (1 день)
- [ ] Error handling
- [ ] Input validation
- [ ] Documentation
- [ ] Tests

---

## Конфигурация

```json
{
  "mcpServers": {
    "paypal-enhanced": {
      "command": "npx",
      "args": ["paypal-mcp-enhanced"],
      "env": {
        "PAYPAL_CLIENT_ID": "...",
        "PAYPAL_CLIENT_SECRET": "...",
        "PAYPAL_ENVIRONMENT": "sandbox",
        "DEFAULT_CURRENCY": "USD",
        "AUTO_CREATE_PRODUCTS": "true",
        "AUTO_CAPTURE": "true"
      }
    }
  }
}
```

---

## Уникальные преимущества

1. **Минимум действий** - 1 вызов вместо 3-4
2. **Умные дефолты** - работает с минимумом параметров
3. **Автосоздание** - продукты и планы создаются автоматически
4. **Подписки first-class** - специализированный инструмент
5. **Агрегированный статус** - вся информация в одном месте
6. **Простота** - 6 инструментов вместо 25+

---

## Следующие шаги

1. Утвердить архитектуру
2. Начать Phase 1 разработку
3. Создать минимальный работающий `pay` tool
4. Добавить `subscribe` tool
5. Протестировать end-to-end
