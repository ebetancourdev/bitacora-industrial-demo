# 02 · Arquitectura Multi-Tenant y Modelo de Datos

> **Enfoque:** Arquitectura modular lista para escalar desde 1 empresa (Plan 1) hasta un Holding con múltiples razones sociales e Inteligencia Artificial aplicada (Plan 3), **sin rehacer la base de datos ni migrar código**.

---

## 1. Stack de Producción Recomendado

| Capa | Tecnología | Rol Principal |
|---|---|---|
| **Frontend Web / PWA** | React + TypeScript + Vite (o Next.js App Router) en **Netlify** | Oficina, Propuesta Ejecutiva, Consolidación Financiera, Portal Cliente y PWA Terreno offline-first. |
| **Base de Datos y Seguridad** | **Supabase (PostgreSQL)** con **Row-Level Security (RLS)** | Aislamiento estricto por `tenant_id` (empresa) y visibilidad agregada controlada por `holding_id`. |
| **Autenticación y Roles** | Supabase Auth + `tenant_memberships` | Un mismo usuario dueño puede alternar entre empresas o entrar en Vista Holding; un técnico solo ve sus OT. |
| **Almacenamiento Privado** | Supabase Storage + URLs firmadas | Respaldo de fotos de facturas/boletas, evidencia antes/después, firmas digitales e informes PDF. |
| **Automatización y Tiempo Real** | `pg_cron` + Edge Functions + Supabase Realtime | Generación automática de OTs preventivas, alertas de margen/SLA, snapshot mensual y despacho en vivo. |
| **Capa de Inteligencia Artificial** | Gemini Vision / LLM API vía Edge Function segura | Extracción OCR estructurada (JSON) de facturas/boletas, detección de desviaciones y proyecciones de falla. |
| **Alcance Excluido** | — | No se contempla **Finanzas Pro** ni integraciones con aplicaciones externas de terceros (conciliación bancaria Fintoc, WhatsApp, emisión DTE/APIs tributarias externas). El sistema exporta CSV/Excel limpio para el contador. |

---

## 2. Diagrama Entidad-Relación (Núcleo Multi-Tenant + P&L + IA)

```mermaid
erDiagram
    HOLDINGS ||--o{ TENANTS : agrupa
    HOLDINGS ||--o{ TENANT_MEMBERSHIPS : controla
    TENANTS ||--o{ TENANT_MEMBERSHIPS : autoriza
    TENANTS ||--o{ BUILDINGS : opera
    TENANTS ||--o{ TECHNICIANS : emplea
    TENANTS ||--o{ WORK_ORDERS : ejecuta
    TENANTS ||--o{ SUPPLIER_INVOICES : registra
    TENANTS ||--o{ CLIENT_INVOICES : emite

    BUILDINGS ||--o{ ASSETS : contiene
    BUILDINGS ||--o{ WORK_ORDERS : recibe

    WORK_ORDERS ||--o{ SUPPLIER_INVOICES : imputa_costo
    WORK_ORDERS ||--o{ AI_MARGIN_ALERTS : dispara
    CLIENT_INVOICES }o--o{ WORK_ORDERS : factura_1_a_N

    HOLDINGS {
        uuid id PK
        text name
        text owner_email
    }

    TENANTS {
        uuid id PK
        uuid holding_id FK
        text legal_name
        text rut
        text trade_line
        numeric target_margin_pct
    }

    WORK_ORDERS {
        uuid id PK
        uuid tenant_id FK
        uuid building_id FK
        uuid asset_id FK
        text code
        text type
        text priority
        text status
        numeric budget_income_clp
        numeric budget_cost_clp
        numeric target_margin_pct
        numeric hh_estimated
        numeric hh_actual
        text checkin_time
        text checkout_time
        text received_by
        text received_role
        text diagnosis
        text work_performed
    }

    SUPPLIER_INVOICES {
        uuid id PK
        uuid tenant_id FK
        uuid work_order_id FK
        text doc_type
        text folio
        text supplier_name
        text supplier_rut
        numeric net_clp
        numeric vat_clp
        numeric total_clp
        text origin_source
        text storage_path
    }

    CLIENT_INVOICES {
        uuid id PK
        uuid tenant_id FK
        uuid building_id FK
        text folio
        date issue_date
        date due_date
        numeric net_clp
        text status
    }

    AI_MARGIN_ALERTS {
        uuid id PK
        uuid tenant_id FK
        uuid work_order_id FK
        numeric projected_margin_pct
        numeric budget_variance_clp
        text root_cause
        text recommendation
    }
```

---

## 3. Reglas de Aislamiento Multi-Tenant (RLS)

1. **Toda tabla operativa y financiera lleva `tenant_id NOT NULL`** (y las vistas agregadas se cruzan con `tenants.holding_id`).
2. **Política de lectura estándar:** Un usuario solo lee filas donde `tenant_id` pertenezca a sus registros activos en `tenant_memberships`.
3. **Rol Holding / Dirección:** Los usuarios con permiso `holding_admin` pueden consultar y consolidar KPIs de todos los `tenants` del mismo `holding_id`, manteniendo siempre trazabilidad por RUT y empresa emisora.
4. **Rol Técnico:** Acceso restringido exclusivamente a las OTs asignadas (`assigned_tech_id = auth.uid()` o `secondary_tech_id = auth.uid()`), ocultando información comercial sensible del holding.
5. **Rol Portal Cliente:** Acceso de solo lectura a su edificio/contratos, sin costos internos, HH empresa ni márgenes.

---

## 4. Motor de Consolidación Financiera por Intervención

Todas las vistas (Dashboard, Consolidación, Edificios, Reporte Mensual y Centinela IA) consumen las **mismas fórmulas deterministas** en pesos chilenos netos (sin IVA para rentabilidad real; IVA desglosado aparte para flujo tributario):

- **`costo_hh_ot`**: `hh_efectivas × costo_hh_empresa_versionado`  
  *(Si la OT está abierta, usa `max(hh_est, hh_real)` para proyectar riesgo real antes del cierre; si está cerrada, usa `hh_real`).*
- **`facturas_compra_ot`**: `SUM(supplier_invoices.net_clp WHERE doc_type = 'factura_compra')`
- **`gastos_terreno_ot`**: `SUM(supplier_invoices.net_clp WHERE doc_type = 'boleta_terreno')`
- **`subcontratos_ot`**: `SUM(supplier_invoices.net_clp WHERE doc_type = 'subcontrato')`
- **`costo_total_ot`**: `costo_hh_ot + facturas_compra_ot + gastos_terreno_ot + subcontratos_ot`
- **`desviacion_presupuesto`**: `costo_total_ot - budget_cost_clp`  
  *(Positivo = sobrecosto sobre lo presupuestado; Negativo = ahorro).*
- **`beneficio_neto_ot`**: `budget_income_clp - costo_total_ot`
- **`margen_real_pct`**: `(beneficio_neto_ot / budget_income_clp) × 100`

### Reglas del Centinela IA de Presupuestos
Una OT dispara una alerta automática cuando se cumple cualquiera de las siguientes condiciones:
- `margen_real_pct < target_margin_pct` (bajo la meta de rentabilidad de la empresa).
- `costo_total_ot > budget_cost_clp × 1.05` (desviación mayor al 5% sobre el costo presupuestado).
- `hh_efectivas > hh_estimated × 1.15` (sobreconsumo de horas hombre en terreno).

La recomendación operativa calcula automáticamente el **Presupuesto Adicional Sugerido** necesario para restaurar el margen objetivo:

```text
ingreso_objetivo = costo_total_ot / (1 - target_margin_pct / 100)
adicional_sugerido = MAX(0, ROUND_UP(ingreso_objetivo - budget_income_clp, 1000))
```

---

## 5. Flujo de Escáner OCR de Facturas con IA

```mermaid
sequenceDiagram
    participant U as Administrativo / Técnico
    participant UI as Escáner OCR (Web / PWA)
    participant EF as Edge Function (IA)
    participant DB as Postgres + Storage

    U->>UI: Toma foto o sube imagen/PDF de factura
    UI->>EF: Envía imagen codificada + tenant_id
    EF->>EF: Extracción estructurada (RUT, Folio, Ítems, Neto, IVA, Total)
    EF-->>UI: JSON validado + OT sugerida por activo/proveedor
    U->>UI: Revisa, ajusta si corresponde y confirma imputación
    UI->>DB: Guarda archivo en Storage privado + inserta supplier_invoices
    DB-->>UI: Recalcula costo total, beneficio neto, margen y alertas IA en vivo
```

---

## 6. Separación Contenido vs. Aplicación

Siguiendo `editorial-product-studio`:
- `docs/` contiene la verdad arquitectónica, diseño y propuesta comercial.
- `content/seed-data.json` concentra los datos maestros de demostración (Holding, empresas, edificios, activos, OTs, facturas de compra/venta, muestras OCR, predicciones IA y planes comerciales).
- `web/` consume `@content/seed-data.json` y mantiene el estado interactivo persistido localmente en `localStorage` (`bitacora-editorial-v2`), permitiendo probar la demo completa sin dependencias externas.
