# Bitácora Industrial · Propuesta y Plataforma Multi-Empresa

Propuesta comercial incremental y demostración interactiva de **Bitácora Industrial**, plataforma de gestión operativa y consolidación financiera para empresas de mantenimiento industrial con una o más razones sociales (arquitectura multi-tenant / Holding).

## Qué incluye la demo
- **Propuesta Ejecutiva Interactiva** (tema editorial oscuro): 3 planes incrementales (`$650.000`, `$1.250.000` y `$1.850.000` CLP + IVA) y calculadora interactiva de retorno (ROI).
- **Multi-Tenant real (Holding + Empresas por RUT):** selector superior para alternar entre empresas o vista consolidada, y creación de nuevas empresas en vivo.
- **Consolidación de Gastos, Facturas y Beneficios por OT:** presupuesto vs. real, HH efectivas, facturas de compra, boletas de terreno, subcontratos, factura de venta vinculada y margen neto en tiempo real.
- **Historial Completo de Visitas:** check-in/out, diagnóstico, trabajo ejecutado, checklist ítem por ítem, evidencia fotográfica, recepción/firma digital e informe imprimible en PDF.
- **Agenda Drag & Drop e Inventario incluidos desde el Plan Base.**
- **App Móvil Terreno (PWA):** ejecución en 5 pasos en modo oscuro de alto contraste con firma del cliente.
- **Portal Cliente:** vista de solo lectura e ingreso de solicitudes.
- **Inteligencia Artificial (Plan 3):** Escáner OCR de facturas/boletas e imputación directa a OT + Centinela de presupuestos y márgenes bajos con cálculo de adicional sugerido.

## Estructura del repositorio
- `docs/` — Análisis base, arquitectura multi-tenant, sistema de diseño editorial y propuesta comercial.
- `content/seed-data.json` — Dataset de demostración validado (separado del código de UI).
- `web/` — Aplicación React 19 + TypeScript + Vite + Tailwind CSS v4.

## Desarrollo local
```bash
cd web
npm install
npm run dev
```

## Compilación de producción
```bash
cd web
npx tsc --noEmit
npm run build
```
