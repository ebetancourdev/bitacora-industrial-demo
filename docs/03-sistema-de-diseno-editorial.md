# 03 · Sistema de Diseño Editorial (`editorial-product-studio`)

> **Principio rector:** *Autoridad de ingeniería y claridad financiera.* La herramienta no debe parecer una hoja de cálculo genérica ni un ERP rígido: combina una estética de **revista técnica industrial** para presentar valor y reportes, con una **mesa de trabajo de papel cálido** libre de fatiga visual para la operación diaria.

---

## 1. Estrategia Dual-Theme (+ Modo Terreno)

| Superficie | Tema | Propósito | Fondo Base | Superficie / Card | Texto Principal | Acento Primario |
|---|---|---|---|---|---|---|
| **Propuesta Ejecutiva** | Showcase Editorial (Oscuro) | Presentar valor, arquitectura, ROI y planes incrementales al directorio/dueño. | `#111315` (Grafito) | `#191C20` | `#F5F2EB` (Marfil) | `#C86D3B` (Cobre industrial) |
| **Plataforma Oficina** | Work Mode (Papel cálido) | Operación diaria, consolidación financiera, facturación y reportes. | `#F6F3EC` (Papel) | `#FFFFFF` | `#17191C` (Tinta) | `#B85A28` (Cobre) + `#1E334A` (Pizarra) |
| **App Terreno (PWA)** | Field Mode (Alto contraste) | Ejecución en salas de máquinas oscuras o a pleno sol con botones ≥ 44 px. | `#111418` | `#1A1F26` | `#F5F2EB` | `#D47A42` / `#27A876` |

---

## 2. Tokens Semánticos (El color siempre significa algo)

Ningún color se utiliza de manera puramente decorativa en tablas ni KPIs:

- **Esmeralda (`#1A7F5A` / `#E4F3EC`):** Margen sobre meta, OT cerrada conforme, factura pagada, activo operativo.
- **Ámbar (`#C67A13` / `#FBF0DC`):** Margen bajo meta / alerta preventiva, OT en espera de repuesto, deuda por vencer o 1–60 días.
- **Carmesí (`#C43E3E` / `#FBEAEA`):** Prioridad P1 crítica, desviación presupuestaria severa, factura vencida (+60/+90 días), falla inminente.
- **Acero (`#2A5C8F` / `#E8F0F8`):** OT programada/en curso, mantenimiento preventivo, información operativa.
- **Cobre (`#B85A28` / `#F9ECE5`):** Acento de marca, acciones primarias de conversión, funciones destacadas de **Inteligencia Artificial** y Holding.
- **Pizarra (`#5B6472` / `#ECEEF1`):** Neutrales, borradores, ítems archivados o cerrados.

---

## 3. Tipografía Editorial y Precisión Numérica

| Rol | Familia | Uso Específico |
|---|---|---|
| **Display / Editorial** | `Newsreader` (400, 500, 600, italic) | Titulares de la Propuesta, encabezados de vista, nombres de empresas/edificios, portadas de Reportes Mensuales e Informes PDF. |
| **Interfaz / Operación** | `Plus Jakarta Sans` (400, 500, 600, 700, 800) | Navegación, botones, etiquetas, filtros, tarjetas y descripciones. |
| **Datos / Finanzas** | `JetBrains Mono` (`font-variant-numeric: tabular-nums`) | Montos CLP (`$1.850.000`), RUT (`76.542.310-8`), códigos de OT (`OT-2612-042`), folios (`F-48291`), porcentajes de margen y horas hombre (HH). |

> **Regla de oro:** Toda columna monetaria y de horas usa `tabular-nums` alineada a la derecha para lectura financiera instantánea.

---

## 4. Elevación, Bordes y Espaciado

- **Bordes Hairline en vez de sombras pesadas:** En Work Mode se privilegia `1px solid #E2DBD0` con radios limpios (`12px–16px`) y sombras ambientales muy suaves solo al hacer hover o abrir modales/drawers.
- **Jerarquía por escala y contraste:** Separadores finos, títulos serif generosos y etiquetas `eyebrow` en mayúsculas con `letter-spacing: 0.14em`.
- **Utilidades clave a 1 clic:** Tanto el **Selector de Empresa / Holding**, el **Escáner de Facturas IA**, el **Simulador de Plan** y el **Modo Terreno** están expuestos directamente en el shell principal sin esconderse en submenús.

---

## 5. Gramática de Movimiento (`Motion Grammar`)

- **Curva arquitectónica única:** `cubic-bezier(0.22, 1, 0.36, 1)` — precisa, firme y serena (sin rebotes artificiales).
- **Transiciones sutiles:** Entrada escalonada en tarjetas y hero (`0.4s–0.7s`), barras de margen con llenado fluido, y apertura suave de drawers/modales.
- **Accesibilidad obligatoria:** `@media (prefers-reduced-motion: reduce)` desactiva animaciones no esenciales de inmediato.
- **Impresión editorial (`@media print`):** Los reportes financieros mensuales y los informes de visita ocultando costos internos se imprimen limpios en PDF sin sidebar ni controles de UI.

---

## 6. Dirección Visual Cohesiva (SVG Editorial de Alta Precisión)

- **`/images/hero-industrial.svg`**: Ilustración arquitectónica editorial de una sala de máquinas y climatización industrial moderna (tuberías de acero cepillado y cobre, manómetros de precisión, retícula técnica y luz cálida direccional contra grafito profundo `#111315`).
- **`/images/sample-invoice-cl.svg`**: Facsímil vectorial realista de una factura electrónica chilena de repuestos industriales (*Importadora TermoClima Ltda.*, Folio `F-48291`), acompañado de 2 documentos adicionales para probar el **Escáner OCR con IA** en vivo.
