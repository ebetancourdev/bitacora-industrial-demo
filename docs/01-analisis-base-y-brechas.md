# 01 · Análisis de la Conversación Base y Brechas Detectadas

> **Fuente analizada:** [chat-Software Mantenimiento Industrial.txt](../chat-Software%20Mantenimiento%20Industrial.txt) (2.011 líneas, 2 turnos: diseño conceptual + prototipo HTML v0.1).  
> **Objetivo:** Documentar fielmente la base existente y formalizar las 4 brechas críticas que separan la v0.1 de una plataforma comercial **multi-tenant, financieramente consolidada, asistida por IA y con dirección editorial de estudio**.

---

## 1. Inventario de la Base Previa ("Bitácora v0.1")

La conversación previa define una visión operativa sólida para una empresa única de mantención industrial en Chile (`es-CL`, CLP, normativa DS 10 / Ley 20.296 / SEC):

### Módulos propuestos (M1–M10 · 36 Requisitos Funcionales)

| Módulo | Requisitos | Alcance cubierto en la base |
|---|---|---|
| **M1 · Maestros y bitácora** | RF-01 a RF-03 | Jerarquía Cliente → Edificio → Sistema → Activo, línea de tiempo por edificio y contratos con bolsa de horas/SLA. |
| **M2 · Preventivo** | RF-04 a RF-07 | Planes con frecuencia y checklist, generación automática de OT, calendario semanal Drag & Drop y % cumplimiento. |
| **M3 · Correctivo** | RF-08 a RF-10 | Solicitudes multicanal, prioridades P1–P4 con SLA y trazabilidad de causa/solución/reincidencia. |
| **M4 · Ejecución en terreno (PWA)** | RF-11 a RF-16 | Check-in/out real, checklist móvil, fotos, gastos menores, HH productiva/traslado, firma en pantalla y modo offline. |
| **M5 · Costeo por intervención** | RF-17 a RF-20 | Costo HH versionado, materiales promedio, margen por OT y paso a estado *por facturar*. |
| **M6 · Facturación y cobranza** | RF-21 a RF-25 | Cotizaciones → OT, facturas por cobrar con estados y abonos, aging automático, recordatorios y DTE en fase 2. |
| **M7 · Compras e inventario** | RF-26 a RF-27 | Proveedores, órdenes de compra, bodega/vehículo y alerta de stock mínimo. |
| **M8 · Finanzas mensuales** | RF-28 a RF-32 | Cierre mensual congelado, EERR simple, rentabilidad por edificio, KPIs (MTTR, DSO, backlog) y exportación CSV. |
| **M9 · Cumplimiento normativo** | RF-33 a RF-34 | Calendario legal Chile: ascensores (Ley 20.296), calderas (DS 10), SEC, red contra incendio y DS 594. |
| **M10 · Portal cliente y admin** | RF-35 a RF-36 | Portal solo lectura + solicitudes, roles (gerente, coordinador, técnico, administrativo, cliente) y auditoría. |

### Requisitos no funcionales clave (RNF-01 a RNF-10)
- Mobile-first instalable (PWA) con cola offline en IndexedDB.
- RLS en Postgres, auditoría inmutable en movimientos de dinero y estados.
- Formatos `es-CL`: CLP, UF opcional, `dd-mm-aaaa`, zona horaria `America/Santiago`.
- Storage privado con URLs firmadas, backups PITR y exportación total de datos.
- `org_id` mencionado conceptualmente en RNF-10, aunque **no implementado** en el modelo operativo ni en la interfaz v0.1.

---

## 2. Diagnóstico de las 4 Brechas Críticas

La revisión del prototipo v0.1 y los nuevos requerimientos del cliente revelan cuatro vacíos esenciales:

### Brecha 1 · Multi-Tenant / Multi-Empresa Real (Holding + Razones Sociales)
- **Situación v0.1:** Todo el prototipo asume una única razón social (*"Andes Mantención Industrial SpA"*). No existe selector de empresa, aislamiento de datos por RUT ni vista consolidada para un dueño con dos o más compañías.
- **Impacto:** Un cliente con dos o más líneas de negocio (ej. Climatización HVAC + Vapor/Calderas) necesita contabilidad, facturación, técnicos y márgenes separados por RUT, además de una **Vista Consolidada Holding** para decidir dónde está ganando o perdiendo dinero en conjunto.
- **Solución implementada en Bitácora v2:** Modelo jerárquico `Holding → Tenants (Empresas)` con selector global en barra superior, creación de nuevas empresas en vivo, métricas comparativas entre razones sociales y preparación para aislamiento estricto con Row-Level Security (RLS) en Supabase.

### Brecha 2 · Consolidación de Gastos, Facturas y Beneficios + Historial Completo de Visitas
- **Situación v0.1:** Cada OT solo guarda un arreglo plano de `mats` y un número suelto de `terceros`/`viaticos`. No vincula **facturas de proveedores ni boletas de gasto** como documentos auditables, no compara **presupuesto vs. costo real**, no enlaza de forma bidireccional las **facturas de venta**, y **carece de un Historial de Visitas dedicado** donde auditar cada intervención ejecutada con todos sus detalles.
- **Impacto:** Gerencia y administración pierden horas cuadrando carpetas para responder preguntas básicas: *"¿Qué facturas respaldan el gasto de esta caldera?"*, *"¿Cuánto ganamos realmente después de pagar al soldador externo y las HH?"*, *"¿Qué se hizo exactamente en la última visita, quién firmó y qué puntos quedaron pendientes?"*.
- **Solución implementada en Bitácora v2:**
  - Vista **Consolidación por Intervención** + **Expediente Financiero en cada OT** (presupuesto vs. real, HH, facturas de compra/boletas/subcontratos, factura de venta vinculada, beneficio neto y margen real %).
  - Vista dedicada **Historial de Visitas** con ficha completa por visita realizada: horarios de check-in/check-out, duración efectiva, técnico(s), diagnóstico y trabajos ejecutados, checklist completo (`Conforme / No conforme / No aplica`), evidencia fotográfica, recepción/firma del cliente, costos/facturas/beneficio e **Informe PDF imprimible sin costos internos**.

### Brecha 3 · Inteligencia Artificial Aplicada a Margen, Captura y Confiabilidad
- **Situación v0.1:** 0 funciones de IA. Todo el ingreso de facturas es manual, las pérdidas de margen se descubren al cierre de mes (cuando ya es tarde para renegociar) y la mantención preventiva es estrictamente por calendario fijo.
- **Solución implementada en Bitácora v2 (Plan 3 · Suite IA):**
  1. **Escáner OCR de Facturas y Boletas con IA:** Permite subir una foto o PDF de una factura/boleta y extraer automáticamente RUT proveedor, folio, fecha, ítems, neto, IVA y total, imputándola directo a la OT correspondiente.
  2. **Centinela IA de Presupuestos y Márgenes Bajos:** Monitorea desviaciones en tiempo real antes de cerrar la OT, explica la causa del sobrecosto y habilita en 1 clic la emisión de un **Presupuesto Adicional**.

> *Nota de alcance:* La **proyección predictiva de fallas** queda fuera de esta primera versión para garantizar entregas medibles, confiables y de retorno inmediato.

### Brecha 4 · Dirección Visual y Experiencia Editorial (`editorial-product-studio`)
- **Situación v0.1:** Un archivo HTML monolítico de 2.011 líneas con estética SaaS genérica azul/navy y sin separación entre la presentación comercial ejecutiva y la herramienta operativa.
- **Solución implementada en Bitácora v2:** Arquitectura modular React + TypeScript + Vite con sistema dual-theme:
  - **Showcase Editorial (oscuro grafito + cobre industrial)** para la Propuesta Comercial Interactiva.
  - **Work Mode (papel cálido `#F6F3EC` + tinta `#17191C`)** sin fatiga visual para operación y finanzas.
  - **Field Mode (alto contraste oscuro `#111418`)** para técnicos en terreno.

---

## 3. Evolución Resumida (v0.1 → Bitácora v2)

| Dimensión | Base v0.1 (Chat previo) | Bitácora v2 (Propuesta + Demo) |
|---|---|---|
| Modelo de negocio | 1 empresa única | **Multi-tenant real (Holding + N empresas con RUT propio)** |
| Consolidación OT | Costeo básico sin documentos | **P&L unitario completo: presupuesto vs. real + facturas compra/venta + beneficio** |
| Trazabilidad de visitas | Sin vista consolidada de visitas cerradas | **Historial de Visitas con diagnóstico, checklist, horarios, firma e informe PDF** |
| Módulos propuestos | Etiquetas artificiales de "Fase 2" | **Todo módulo presentado en la propuesta se entrega dentro de los 3 planes** *(se excluyen Finanzas Pro e integraciones externas como Fintoc o WhatsApp)* |
| Carga de facturas | 100% manual | **Escáner OCR con IA desde imagen/foto + validación humana** |
| Alertas de margen | Ninguna (reactivo a fin de mes) | **Centinela IA en tiempo real + flujo de adicional** |
| Mantenimiento | Preventivo por calendario fijo | **Preventivo y correctivo con Agenda Drag & Drop e Inventario desde Plan Base** |
| Propuesta comercial | Ausente | **3 planes incrementales ($750k / $1.25M / $1.85M CLP) + calculadora ROI** |
| Stack y diseño | HTML monolítico genérico | **React 19 + TS + Vite + sistema editorial dual-theme** |
