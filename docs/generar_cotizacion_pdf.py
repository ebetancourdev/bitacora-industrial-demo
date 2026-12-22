# -*- coding: utf-8 -*-
"""
Generador oficial de Cotización Comercial PDF — Bitácora Industrial
Motor: Python ReportLab (Platypus + Canvas vectorial A4, 3 páginas exactas).
Incluye 4 opciones incrementales:
  - Opción 1  · Base Operativa           ($650.000 + IVA)
  - Opción 1B · Base Multi-Empresa       ($800.000 + IVA)
  - Opción 2  · Multi-Empresa + Terreno  ($1.250.000 + IVA)
  - Opción 3  · Suite Inteligente IA     ($1.850.000 + IVA) ★ RECOMENDADA
Salidas:
  - <repo>/Cotizacion-Bitacora-Industrial.pdf
  - <repo>/web/public/Cotizacion-Bitacora-Industrial.pdf
"""

from pathlib import Path
import shutil

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    KeepTogether,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

# ---------------------------------------------------------------------------
# Rutas
# ---------------------------------------------------------------------------
ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_ROOT_PDF = ROOT_DIR / "Cotizacion-Bitacora-Industrial.pdf"
OUT_PUBLIC_PDF = ROOT_DIR / "web" / "public" / "Cotizacion-Bitacora-Industrial.pdf"
FONT_DIR = Path(r"C:\Windows\Fonts")

# ---------------------------------------------------------------------------
# Registro de fuentes TrueType (soporte completo es-CL: áéíóúñÁÉÍÓÚÑ¡¿)
# ---------------------------------------------------------------------------
FONT_MAP = {
    "Georgia": "georgia.ttf",
    "Georgia-Bold": "georgiab.ttf",
    "Georgia-Italic": "georgiai.ttf",
    "SegoeUI": "segoeui.ttf",
    "SegoeUI-Bold": "segoeuib.ttf",
    "SegoeUI-Italic": "segoeuii.ttf",
    "Consolas": "consola.ttf",
    "Consolas-Bold": "consolab.ttf",
}

for name, filename in FONT_MAP.items():
    font_path = FONT_DIR / filename
    if not font_path.exists():
        raise FileNotFoundError(f"No se encontró la fuente requerida: {font_path}")
    pdfmetrics.registerFont(TTFont(name, str(font_path)))

pdfmetrics.registerFontFamily(
    "SegoeUI",
    normal="SegoeUI",
    bold="SegoeUI-Bold",
    italic="SegoeUI-Italic",
    boldItalic="SegoeUI-Bold",
)
pdfmetrics.registerFontFamily(
    "Georgia",
    normal="Georgia",
    bold="Georgia-Bold",
    italic="Georgia-Italic",
    boldItalic="Georgia-Bold",
)

# ---------------------------------------------------------------------------
# Paleta Editorial (sincronizada con la demo web Bitácora Industrial)
# ---------------------------------------------------------------------------
C_GRAPHITE = colors.HexColor("#111315")
C_DARK_CARD = colors.HexColor("#17191C")
C_DARK_SURFACE = colors.HexColor("#22262C")
C_DARK_BORDER = colors.HexColor("#31363F")
C_DARK_MUTED = colors.HexColor("#A9B1BC")
C_DARK_TEXT = colors.HexColor("#E8ECEF")

C_INK = colors.HexColor("#17191C")
C_SLATE = colors.HexColor("#4B5563")
C_MUTED = colors.HexColor("#6B7280")

C_COPPER = colors.HexColor("#B85A28")
C_COPPER_LIGHT = colors.HexColor("#D97A45")
C_COPPER_SOFT = colors.HexColor("#FBF1EB")
C_COPPER_SOFT_ALT = colors.HexColor("#F6E7DC")

C_PAPER = colors.HexColor("#FAF8F3")
C_SURFACE = colors.HexColor("#F4F0E8")
C_SAND = colors.HexColor("#DDD5C7")
C_SAND_LIGHT = colors.HexColor("#EAE3D7")
C_WHITE = colors.HexColor("#FFFFFF")

C_EMERALD = colors.HexColor("#1A7F5A")
C_EMERALD_SOFT = colors.HexColor("#EAF6F0")
C_EMERALD_SOFT_ALT = colors.HexColor("#E0F1E9")
C_EMERALD_BORDER = colors.HexColor("#9CD1BA")

C_NAVY = colors.HexColor("#1E3A5F")
C_NAVY_SOFT = colors.HexColor("#EEF3F8")

# ---------------------------------------------------------------------------
# Geometría A4
# ---------------------------------------------------------------------------
PAGE_W, PAGE_H = A4  # 595.27 x 841.89 pt
MARGIN_X = 30.0
CONTENT_W = PAGE_W - 2 * MARGIN_X  # ~535.27 pt

FOLIO = "COT-2026-014"
DATE_STR = "Diciembre 2026"
VALIDITY_STR = "30 días corridos"
DEMO_URL = "https://bitacora-industrial-demo.netlify.app"


# ---------------------------------------------------------------------------
# Headers & Footers
# ---------------------------------------------------------------------------
def _draw_footer(canvas, page_num: int, total_pages: int = 3):
    canvas.saveState()
    y_line = 33.0
    canvas.setStrokeColor(C_SAND)
    canvas.setLineWidth(0.6)
    canvas.line(MARGIN_X, y_line, PAGE_W - MARGIN_X, y_line)

    canvas.setFont("SegoeUI", 7.1)
    canvas.setFillColor(C_MUTED)
    canvas.drawString(
        MARGIN_X,
        20.5,
        f"Bitácora Industrial  |  Propuesta Comercial {FOLIO}  |  Valores en CLP netos más IVA",
    )
    canvas.setFont("Consolas", 7.1)
    canvas.setFillColor(C_SLATE)
    canvas.drawRightString(PAGE_W - MARGIN_X, 20.5, f"Página {page_num} de {total_pages}")
    canvas.restoreState()


def draw_cover_page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(C_PAPER)
    canvas.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)

    # Banner superior arquitectónico
    banner_h = 114.0
    canvas.setFillColor(C_GRAPHITE)
    canvas.rect(0, PAGE_H - banner_h, PAGE_W, banner_h, stroke=0, fill=1)

    canvas.setFillColor(C_COPPER)
    canvas.rect(0, PAGE_H - 4.0, PAGE_W, 4.0, stroke=0, fill=1)

    canvas.setFillColor(C_COPPER_LIGHT)
    canvas.rect(MARGIN_X, PAGE_H - 96.0, 2.5, 65.0, stroke=0, fill=1)

    canvas.setFont("Consolas-Bold", 7.0)
    canvas.setFillColor(C_COPPER_LIGHT)
    canvas.drawString(MARGIN_X + 12, PAGE_H - 39.0, "PROPUESTA COMERCIAL Y COTIZACIÓN  ·  ES-CL")

    canvas.setFont("Georgia-Bold", 24.0)
    canvas.setFillColor(C_WHITE)
    canvas.drawString(MARGIN_X + 12, PAGE_H - 66.0, "Bitácora Industrial")

    # Subtítulo en 2 líneas limpias (amplio margen respecto a la caja derecha)
    canvas.setFont("SegoeUI", 8.6)
    canvas.setFillColor(C_DARK_MUTED)
    canvas.drawString(
        MARGIN_X + 12,
        PAGE_H - 83.0,
        "Plataforma de gestión operativa, financiera y multi-empresa",
    )
    canvas.drawString(
        MARGIN_X + 12,
        PAGE_H - 95.0,
        "para empresas de mantenimiento industrial",
    )

    # Caja de metadatos derecha
    meta_x = PAGE_W - MARGIN_X - 156.0
    meta_y = PAGE_H - 98.0
    meta_w = 156.0
    meta_h = 76.0
    canvas.setFillColor(C_DARK_SURFACE)
    canvas.setStrokeColor(C_DARK_BORDER)
    canvas.setLineWidth(0.75)
    canvas.roundRect(meta_x, meta_y, meta_w, meta_h, 5, stroke=1, fill=1)

    rows = [
        ("FOLIO", FOLIO),
        ("EMISIÓN", DATE_STR),
        ("VIGENCIA", VALIDITY_STR),
        ("MONEDA", "CLP (+ IVA 19%)"),
    ]
    ry = meta_y + meta_h - 15.5
    for label, val in rows:
        canvas.setFont("Consolas", 6.5)
        canvas.setFillColor(C_DARK_MUTED)
        canvas.drawString(meta_x + 10, ry, label)
        canvas.setFont("Consolas-Bold", 7.2)
        canvas.setFillColor(C_WHITE)
        canvas.drawRightString(meta_x + meta_w - 10, ry, val)
        ry -= 16.0

    # Franja fina bajo el banner con link demo en vivo
    strip_h = 21.0
    canvas.setFillColor(C_SURFACE)
    canvas.rect(0, PAGE_H - banner_h - strip_h, PAGE_W, strip_h, stroke=0, fill=1)
    canvas.setStrokeColor(C_SAND)
    canvas.setLineWidth(0.6)
    canvas.line(0, PAGE_H - banner_h - strip_h, PAGE_W, PAGE_H - banner_h - strip_h)

    canvas.setFont("SegoeUI-Bold", 7.0)
    canvas.setFillColor(C_SLATE)
    canvas.drawString(MARGIN_X, PAGE_H - banner_h - 13.5, "DEMO INTERACTIVA EN VIVO:")
    canvas.setFont("Consolas-Bold", 7.0)
    canvas.setFillColor(C_COPPER)
    canvas.drawString(MARGIN_X + 107, PAGE_H - banner_h - 13.5, DEMO_URL)
    canvas.linkURL(
        DEMO_URL,
        (MARGIN_X + 106, PAGE_H - banner_h - 17.5, MARGIN_X + 315, PAGE_H - banner_h - 5.5),
        relative=0,
    )
    canvas.setFont("SegoeUI", 6.9)
    canvas.setFillColor(C_MUTED)
    canvas.drawRightString(PAGE_W - MARGIN_X, PAGE_H - banner_h - 13.5, "Simulador incluido para las 4 opciones")

    _draw_footer(canvas, 1, 3)
    canvas.restoreState()


def draw_inner_page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(C_PAPER)
    canvas.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)

    canvas.setFillColor(C_GRAPHITE)
    canvas.rect(0, PAGE_H - 3.5, PAGE_W, 3.5, stroke=0, fill=1)
    canvas.setFillColor(C_COPPER)
    canvas.rect(0, PAGE_H - 3.5, 118.0, 3.5, stroke=0, fill=1)

    y_hdr = PAGE_H - 29.0
    canvas.setFont("Georgia-Bold", 10.0)
    canvas.setFillColor(C_INK)
    canvas.drawString(MARGIN_X, y_hdr, "Bitácora Industrial")
    canvas.setFont("SegoeUI", 7.9)
    canvas.setFillColor(C_MUTED)
    canvas.drawString(MARGIN_X + 108, y_hdr + 0.5, "—  Propuesta Comercial y Cotización")

    canvas.setFont("Consolas-Bold", 7.5)
    canvas.setFillColor(C_COPPER)
    canvas.drawRightString(PAGE_W - MARGIN_X, y_hdr + 0.5, FOLIO)

    canvas.setStrokeColor(C_SAND)
    canvas.setLineWidth(0.6)
    canvas.line(MARGIN_X, y_hdr - 8.5, PAGE_W - MARGIN_X, y_hdr - 8.5)

    _draw_footer(canvas, doc.page, 3)
    canvas.restoreState()


# ---------------------------------------------------------------------------
# Estilos Tipográficos
# ---------------------------------------------------------------------------
S = {
    "eyebrow": ParagraphStyle(
        "eyebrow", fontName="Consolas-Bold", fontSize=6.9, leading=8.8, textColor=C_COPPER, spaceAfter=1.5
    ),
    "h1_sec": ParagraphStyle(
        "h1_sec", fontName="Georgia-Bold", fontSize=14.6, leading=17.8, textColor=C_INK, spaceAfter=3.5
    ),
    "h2_sec": ParagraphStyle(
        "h2_sec", fontName="Georgia-Bold", fontSize=11.0, leading=13.8, textColor=C_INK, spaceAfter=2.5
    ),
    "lead": ParagraphStyle(
        "lead", fontName="SegoeUI", fontSize=8.0, leading=11.3, textColor=C_SLATE, spaceAfter=0
    ),
    "body_sm": ParagraphStyle(
        "body_sm", fontName="SegoeUI", fontSize=6.95, leading=9.5, textColor=C_SLATE
    ),
    "body_dark_muted": ParagraphStyle(
        "body_dark_muted", fontName="SegoeUI", fontSize=6.95, leading=9.5, textColor=C_DARK_MUTED
    ),
    "opt_badge": ParagraphStyle(
        "opt_badge", fontName="Consolas-Bold", fontSize=6.4, leading=8.0, textColor=C_SLATE
    ),
    "opt_badge_emerald": ParagraphStyle(
        "opt_badge_emerald", fontName="Consolas-Bold", fontSize=6.4, leading=8.0, textColor=C_EMERALD
    ),
    "opt_badge_copper": ParagraphStyle(
        "opt_badge_copper", fontName="Consolas-Bold", fontSize=6.4, leading=8.0, textColor=C_COPPER_LIGHT
    ),
    "opt_title": ParagraphStyle(
        "opt_title", fontName="Georgia-Bold", fontSize=11.8, leading=14.0, textColor=C_INK, spaceBefore=1.5
    ),
    "opt_title_dark": ParagraphStyle(
        "opt_title_dark", fontName="Georgia-Bold", fontSize=11.8, leading=14.0, textColor=C_WHITE, spaceBefore=1.5
    ),
    "opt_price": ParagraphStyle(
        "opt_price", fontName="Consolas-Bold", fontSize=17.0, leading=19.2, textColor=C_INK
    ),
    "opt_price_dark": ParagraphStyle(
        "opt_price_dark", fontName="Consolas-Bold", fontSize=17.0, leading=19.2, textColor=C_WHITE
    ),
    "opt_iva": ParagraphStyle(
        "opt_iva", fontName="SegoeUI", fontSize=6.4, leading=8.0, textColor=C_MUTED
    ),
    "opt_iva_dark": ParagraphStyle(
        "opt_iva_dark", fontName="SegoeUI", fontSize=6.4, leading=8.0, textColor=C_DARK_MUTED
    ),
    "opt_upgrade": ParagraphStyle(
        "opt_upgrade", fontName="SegoeUI-Bold", fontSize=6.5, leading=8.4, textColor=C_EMERALD
    ),
    "opt_upgrade_dark": ParagraphStyle(
        "opt_upgrade_dark", fontName="SegoeUI-Bold", fontSize=6.5, leading=8.4, textColor=C_COPPER_LIGHT
    ),
    "bullet": ParagraphStyle(
        "bullet", fontName="SegoeUI", fontSize=6.85, leading=9.2, textColor=C_INK, leftIndent=8, firstLineIndent=-8, spaceAfter=1.9
    ),
    "bullet_dark": ParagraphStyle(
        "bullet_dark", fontName="SegoeUI", fontSize=6.85, leading=9.2, textColor=C_DARK_TEXT, leftIndent=8, firstLineIndent=-8, spaceAfter=1.9
    ),
    "th_left": ParagraphStyle(
        "th_left", fontName="SegoeUI-Bold", fontSize=7.0, leading=9.0, textColor=C_WHITE, alignment=TA_LEFT
    ),
    "th_center": ParagraphStyle(
        "th_center", fontName="SegoeUI-Bold", fontSize=6.9, leading=8.9, textColor=C_WHITE, alignment=TA_CENTER
    ),
    "th_right": ParagraphStyle(
        "th_right", fontName="SegoeUI-Bold", fontSize=7.0, leading=9.0, textColor=C_WHITE, alignment=TA_RIGHT
    ),
    "td_left": ParagraphStyle(
        "td_left", fontName="SegoeUI", fontSize=7.1, leading=9.0, textColor=C_INK, alignment=TA_LEFT
    ),
    "td_left_bold": ParagraphStyle(
        "td_left_bold", fontName="SegoeUI-Bold", fontSize=7.1, leading=9.0, textColor=C_INK, alignment=TA_LEFT
    ),
    "td_center": ParagraphStyle(
        "td_center", fontName="SegoeUI", fontSize=6.9, leading=8.8, textColor=C_SLATE, alignment=TA_CENTER
    ),
    "td_center_ok": ParagraphStyle(
        "td_center_ok", fontName="SegoeUI-Bold", fontSize=6.9, leading=8.8, textColor=C_EMERALD, alignment=TA_CENTER
    ),
    "td_center_hi": ParagraphStyle(
        "td_center_hi", fontName="SegoeUI-Bold", fontSize=6.9, leading=8.8, textColor=C_COPPER, alignment=TA_CENTER
    ),
    "td_center_no": ParagraphStyle(
        "td_center_no", fontName="SegoeUI", fontSize=7.1, leading=8.8, textColor=colors.HexColor("#9CA3AF"), alignment=TA_CENTER
    ),
    "td_mono": ParagraphStyle(
        "td_mono", fontName="Consolas", fontSize=7.2, leading=9.0, textColor=C_INK, alignment=TA_RIGHT
    ),
    "td_mono_bold": ParagraphStyle(
        "td_mono_bold", fontName="Consolas-Bold", fontSize=7.4, leading=9.0, textColor=C_INK, alignment=TA_RIGHT
    ),
    "pillar_val": ParagraphStyle(
        "pillar_val", fontName="Consolas-Bold", fontSize=10.8, leading=13.0, textColor=C_INK, alignment=TA_LEFT
    ),
    "pillar_desc": ParagraphStyle(
        "pillar_desc", fontName="SegoeUI", fontSize=6.55, leading=8.9, textColor=C_SLATE
    ),
    "sig_lbl": ParagraphStyle(
        "sig_lbl", fontName="Consolas-Bold", fontSize=6.5, leading=8.2, textColor=C_MUTED, spaceAfter=2
    ),
    "sig_val": ParagraphStyle(
        "sig_val", fontName="SegoeUI", fontSize=7.6, leading=10.0, textColor=C_INK
    ),
}


# ---------------------------------------------------------------------------
# Tarjeta de opción (2×2 en Página 1, sin mutación de internals de Table)
# ---------------------------------------------------------------------------
def build_option_card(
    width: float,
    variant: str,  # 'standard' | 'emerald' | 'dark'
    eyebrow: str,
    title: str,
    subtitle: str,
    price: str,
    timeline: str,
    scope_tag: str,
    payment_line: str,
    upgrade_line: str,
    includes_heading: str,
    features: list[str],
    pill_text: str | None = None,
    extra_spacer: float = 0.0,
) -> Table:
    dark = variant == "dark"
    emerald = variant == "emerald"

    p_badge = S["opt_badge_copper"] if dark else (S["opt_badge_emerald"] if emerald else S["opt_badge"])
    p_title = S["opt_title_dark"] if dark else S["opt_title"]
    p_price = S["opt_price_dark"] if dark else S["opt_price"]
    p_iva = S["opt_iva_dark"] if dark else S["opt_iva"]
    p_upg = S["opt_upgrade_dark"] if dark else S["opt_upgrade"]
    p_sub = S["body_dark_muted"] if dark else S["body_sm"]
    p_bul = S["bullet_dark"] if dark else S["bullet"]
    bullet_color = "#D97A45" if dark else ("#1A7F5A" if emerald else "#B85A28")

    divider_color = C_DARK_BORDER if dark else C_SAND_LIGHT
    bg_color = C_DARK_CARD if dark else C_WHITE
    border_color = C_COPPER if dark else (C_EMERALD_BORDER if emerald else C_SAND)
    border_w = 1.6 if dark else (1.2 if emerald else 0.75)

    inner_w = width - 20.0

    # Encabezado con píldora opcional
    if pill_text:
        pill_bg = C_COPPER if dark else C_EMERALD
        pill_w = 88.0 if emerald else 72.0
        pill = Table(
            [[Paragraph(f"<font color='#FFFFFF'>{pill_text}</font>", ParagraphStyle(
                "pill", fontName="Consolas-Bold", fontSize=5.55, leading=6.8, alignment=TA_CENTER
            ))]],
            colWidths=[pill_w],
        )
        pill.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), pill_bg),
            ("TOPPADDING", (0, 0), (-1, -1), 2.3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2.3),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ]))
        header_el = Table([[Paragraph(eyebrow, p_badge), pill]], colWidths=[inner_w - pill_w, pill_w])
        header_el.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
    else:
        header_el = Paragraph(eyebrow, p_badge)

    # Fila precio + badge plazo/alcance lado a lado (aprovecha el ancho 2×2)
    tag_bg = C_DARK_SURFACE if dark else (C_EMERALD_SOFT if emerald else C_NAVY_SOFT)
    tag_tc = C_COPPER_LIGHT if dark else (C_EMERALD if emerald else C_NAVY)
    price_band = Table(
        [[
            Paragraph(
                f"{price}<br/><font name='SegoeUI' size='6.0' color='{(C_DARK_MUTED if dark else C_MUTED).hexval()}'>CLP netos + IVA · pago único</font>",
                ParagraphStyle(
                    "pbp",
                    fontName="Consolas-Bold",
                    fontSize=15.5,
                    leading=11.0,
                    textColor=C_WHITE if dark else C_INK,
                ),
            ),
            Table(
                [[Paragraph(
                    f"<font color='{tag_tc.hexval()}'><b>{scope_tag}</b></font><br/>"
                    f"<font color='{(C_DARK_TEXT if dark else C_SLATE).hexval()}' face='Consolas-Bold' size='6.2'>{timeline}</font>",
                    ParagraphStyle("scb", fontName="SegoeUI", fontSize=6.3, leading=8.4, alignment=TA_RIGHT),
                )]],
                colWidths=[inner_w * 0.44],
                style=TableStyle([
                    ("BACKGROUND", (0, 0), (-1, -1), tag_bg),
                    ("LEFTPADDING", (0, 0), (-1, -1), 6),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                    ("TOPPADDING", (0, 0), (-1, -1), 3.8),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 3.8),
                ]),
            ),
        ]],
        colWidths=[inner_w * 0.56, inner_w * 0.44],
    )
    price_band.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))

    # Caja pago 50/50 + upgrade
    pay_bg = C_DARK_SURFACE if dark else C_PAPER
    pay_bd = C_DARK_BORDER if dark else C_SAND_LIGHT
    pay_box = Table(
        [
            [Paragraph(payment_line, ParagraphStyle(
                "payline",
                fontName="Consolas",
                fontSize=6.25,
                leading=8.2,
                textColor=C_DARK_TEXT if dark else C_INK,
            ))],
            [Paragraph(upgrade_line, p_upg)],
        ],
        colWidths=[inner_w],
    )
    pay_box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), pay_bg),
        ("BOX", (0, 0), (-1, -1), 0.55, pay_bd),
        ("LEFTPADDING", (0, 0), (-1, -1), 6.5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6.5),
        ("TOPPADDING", (0, 0), (-1, 0), 4.0),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 1.0),
        ("TOPPADDING", (0, 1), (-1, 1), 1.0),
        ("BOTTOMPADDING", (0, 1), (-1, 1), 4.0),
    ]))

    rows = [
        [header_el],
        [Paragraph(title, p_title)],
        [Paragraph(subtitle, p_sub)],
        [Spacer(1, 5)],
        [price_band],
        [Spacer(1, 5)],
        [pay_box],
        [Spacer(1, 5.5)],
        [Paragraph(
            f"<b>{includes_heading}</b>",
            ParagraphStyle(
                "inch",
                fontName="Consolas-Bold",
                fontSize=6.05,
                leading=7.8,
                textColor=C_COPPER_LIGHT if dark else (C_EMERALD if emerald else C_COPPER),
                spaceAfter=1.8,
            ),
        )],
    ]

    for feat in features:
        rows.append([Paragraph(f"<font color='{bullet_color}'><b>•</b></font>  {feat}", p_bul)])

    if extra_spacer > 0.2:
        rows.append([Spacer(1, extra_spacer)])
    else:
        rows.append([Spacer(1, 2.0)])

    rows.append([Paragraph(
        "Garantía 6 meses ($0)  ·  Hosting $0/mes  ·  Soporte mes 7: <b>$45.000 + IVA/mes</b>",
        ParagraphStyle(
            "cf",
            fontName="SegoeUI",
            fontSize=5.85,
            leading=7.8,
            textColor=C_DARK_MUTED if dark else C_MUTED,
        ),
    )])

    footer_idx = len(rows) - 1
    card = Table(rows, colWidths=[width])
    card.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg_color),
        ("BOX", (0, 0), (-1, -1), border_w, border_color),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, 0), 8.5),
        ("TOPPADDING", (0, 2), (-1, 2), 1.5),
        ("LINEABOVE", (0, footer_idx), (-1, footer_idx), 0.55, divider_color),
        ("TOPPADDING", (0, footer_idx), (-1, footer_idx), 5.0),
        ("BOTTOMPADDING", (0, footer_idx), (-1, footer_idx), 7.5),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    return card


def build_equal_pair(width: float, gap: float, spec_a: dict, spec_b: dict) -> Table:
    """Construye dos tarjetas lado a lado con exactamente la misma altura sin mutar internals."""
    a = build_option_card(width=width, **spec_a)
    b = build_option_card(width=width, **spec_b)
    ha = a.wrap(width, 1000)[1]
    hb = b.wrap(width, 1000)[1]
    if ha < hb - 0.5:
        a = build_option_card(width=width, extra_spacer=(hb - ha + 2.0), **spec_a)
    elif hb < ha - 0.5:
        b = build_option_card(width=width, extra_spacer=(ha - hb + 2.0), **spec_b)

    row_tbl = Table([[a, "", b]], colWidths=[width, gap, width])
    row_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return row_tbl


# ---------------------------------------------------------------------------
# Página 1 — Resumen Ejecutivo + Grilla 2×2 de 4 Opciones + 3 Pilares
# ---------------------------------------------------------------------------
def build_page_1() -> list:
    story = []

    story.append(Paragraph("INVERSIÓN ESCALABLE  ·  4 ALTERNATIVAS INCREMENTALES", S["eyebrow"]))
    story.append(Paragraph("Elige el punto de partida ideal para tu operación", S["h1_sec"]))
    story.append(Paragraph(
        "Cuatro opciones incrementales sobre una misma arquitectura profesional: puedes iniciar con 1 empresa "
        "o partir directamente en modo multi-empresa (<b>Opción 1B</b>) y escalar después hacia App Terreno, "
        "Portal Cliente e Inteligencia Artificial pagando solo la diferencia, sin rehacer nada.",
        S["lead"],
    ))
    story.append(Spacer(1, 10))

    gap = 10.0
    card_w = (CONTENT_W - gap) / 2.0  # ~262.63 pt

    spec_1 = dict(
        variant="standard",
        eyebrow="OPCIÓN 1",
        title="Base Operativa",
        subtitle="Orden completo para 1 empresa con costos y beneficios reales por cada visita.",
        price="$650.000",
        timeline="4 semanas",
        scope_tag="1 empresa activa",
        payment_line="<b>50% inicio:</b> $325.000  |  <b>50% entrega:</b> $325.000",
        upgrade_line="Punto de partida · BD lista para escalar a multi-empresa.",
        includes_heading="MÓDULOS INCLUIDOS:",
        features=[
            "<b>1 empresa</b> activa (clientes, edificios, activos y bitácora).",
            "<b>Historial completo de visitas</b> con checklist e informe PDF.",
            "OTs preventivas y correctivas + <b>Agenda Drag &amp; Drop (HH)</b>.",
            "<b>Inventario</b> de bodega central y vehículos (alerta stock mín.).",
            "Consolidación financiera por OT (HH, facturas y beneficio neto).",
            "Cuentas por cobrar (Aging) y exportación CSV para contador.",
        ],
    )

    spec_1b = dict(
        variant="emerald",
        eyebrow="OPCIÓN 1B",
        title="Base Multi-Empresa",
        subtitle="Toda la operación base más hasta 3 razones sociales y Vista Holding.",
        price="$800.000",
        timeline="4–5 semanas",
        scope_tag="Hasta 3 empresas",
        pill_text="INICIO MULTI-EMPRESA",
        payment_line="<b>50% inicio:</b> $400.000  |  <b>50% entrega:</b> $400.000",
        upgrade_line="Upgrade desde Opción 1: +$150.000 + IVA",
        includes_heading="TODO LO DE OPCIÓN 1, MÁS:",
        features=[
            "<b>Hasta 3 empresas</b> aisladas por RUT con seguridad RLS.",
            "<b>Selector superior y Vista Consolidada Holding</b> en vivo.",
            "Consolidación de gastos, facturas y beneficio por empresa y Holding.",
            "Edificios, agenda Drag &amp; Drop, inventario y reportes separados por RUT.",
            "Base lista para sumar App Terreno, Portal Cliente o IA después.",
        ],
    )

    spec_2 = dict(
        variant="standard",
        eyebrow="OPCIÓN 2",
        title="Multi-Empresa + Terreno",
        subtitle="Coordina cuadrillas desde el móvil y entrega portal propio a tus clientes.",
        price="$1.250.000",
        timeline="6 semanas",
        scope_tag="Hasta 3 empresas",
        payment_line="<b>50% inicio:</b> $625.000  |  <b>50% entrega:</b> $625.000",
        upgrade_line="Upgrade desde Opción 1B: +$450.000 + IVA",
        includes_heading="TODO LO DE OPCIÓN 1B, MÁS:",
        features=[
            "Roles granulares por empresa (Gerencia, Coord., Admin., Técnico).",
            "<b>App Móvil Terreno (PWA):</b> agenda mensual, horas por OT, estado, trabajo realizado, gastos y firma digital.",
            "<b>Portal Cliente</b> de solo lectura (sin costos ni márgenes internos).",
            "Descuento automático de inventario desde terreno.",
            "Reporte ejecutivo mensual en PDF editorial.",
        ],
    )

    spec_3 = dict(
        variant="dark",
        eyebrow="OPCIÓN 3",
        title="Suite Inteligente IA",
        subtitle="Automatiza facturas y protege el margen real de tu holding.",
        price="$1.850.000",
        timeline="8 semanas",
        scope_tag="Hasta 6 emp. + IA",
        pill_text="RECOMENDADA",
        payment_line="<b>50% inicio:</b> $925.000  |  <b>50% entrega:</b> $925.000",
        upgrade_line="Upgrade desde Opción 2: +$600.000 + IVA",
        includes_heading="TODO LO DE OPCIONES 1, 1B Y 2, MÁS:",
        features=[
            "<b>Hasta 6 empresas</b> en Holding con EERR consolidado.",
            "<b>Escáner IA OCR de facturas y boletas:</b> foto/PDF → RUT, folio, ítems, neto, IVA y total directo a la OT.",
            "<b>Centinela IA de Presupuesto y Margen:</b> alerta temprana de desviaciones y adicional sugerido.",
            "Cierre mensual congelado y auditoría completa por usuario.",
        ],
    )

    story.append(build_equal_pair(card_w, gap, spec_1, spec_1b))
    story.append(Spacer(1, 9))
    story.append(build_equal_pair(card_w, gap, spec_2, spec_3))
    story.append(Spacer(1, 11))

    # Franja inferior de 3 pilares comerciales
    p_gap = 9.0
    p_w = (CONTENT_W - 2 * p_gap) / 3.0

    def pillar(lbl: str, val: str, desc: str, accent: colors.Color) -> Table:
        t = Table(
            [
                [Paragraph(lbl, ParagraphStyle("pl", fontName="Consolas-Bold", fontSize=6.2, leading=7.8, textColor=accent))],
                [Paragraph(val, S["pillar_val"])],
                [Paragraph(desc, S["pillar_desc"])],
            ],
            colWidths=[p_w],
        )
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
            ("BOX", (0, 0), (-1, -1), 0.7, C_SAND),
            ("LINEABOVE", (0, 0), (-1, 0), 2.3, accent),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, 0), 7),
            ("TOPPADDING", (0, 1), (-1, 1), 1.5),
            ("TOPPADDING", (0, 2), (-1, 2), 2.5),
            ("BOTTOMPADDING", (0, 2), (-1, 2), 7.5),
        ]))
        return t

    pillars_tbl = Table(
        [[
            pillar(
                "HOSTING Y BASE DE DATOS",
                "$0 / mes",
                "Online desde el día 1 en Netlify + Supabase (capa gratuita). Cuentas a nombre del cliente.",
                C_EMERALD,
            ),
            "",
            pillar(
                "GARANTÍA Y SOPORTE",
                "6 meses $0",
                "Garantía total incluida por 6 meses. Desde el mes 7: soporte opcional $45.000 + IVA/mes.",
                C_NAVY,
            ),
            "",
            pillar(
                "FORMA DE PAGO",
                "50% / 50%",
                "50% de adelanto para iniciar el desarrollo y 50% restante contra entrega en producción.",
                C_COPPER,
            ),
        ]],
        colWidths=[p_w, p_gap, p_w, p_gap, p_w],
    )
    pillars_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(pillars_tbl)
    story.append(Spacer(1, 9))

    note_tbl = Table(
        [[Paragraph(
            "<b>¿Cómo decidir?</b> Si quieres partir con tus empresas separadas al menor costo inicial, "
            "la <b>Opción 1B ($800.000 + IVA)</b> incluye toda la operación base más multi-empresa y Vista Holding. "
            "Si buscas máximo retorno desde el primer mes eliminando digitación manual y fugas de margen, "
            "la <b>Opción 3 · Suite Inteligente IA ($1.850.000 + IVA)</b> se paga sola en menos de 2 meses.",
            ParagraphStyle("note1", fontName="SegoeUI", fontSize=7.0, leading=10.0, textColor=C_SLATE),
        )]],
        colWidths=[CONTENT_W],
    )
    note_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_SURFACE),
        ("LINEBEFORE", (0, 0), (0, -1), 3.0, C_COPPER),
        ("BOX", (0, 0), (-1, -1), 0.5, C_SAND),
        ("LEFTPADDING", (0, 0), (-1, -1), 11),
        ("RIGHTPADDING", (0, 0), (-1, -1), 11),
        ("TOPPADDING", (0, 0), (-1, -1), 6.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6.5),
    ]))
    story.append(note_tbl)

    return story


# ---------------------------------------------------------------------------
# Página 2 — Matriz Comparativa (5 columnas) + 2 Callouts + Bloque ROI
# ---------------------------------------------------------------------------
def build_page_2() -> list:
    story = [PageBreak()]

    story.append(Paragraph("ALCANCE DETALLADO  ·  MÓDULO A MÓDULO", S["eyebrow"]))
    story.append(Paragraph("Matriz comparativa de funcionalidades", S["h1_sec"]))
    story.append(Paragraph(
        "Comparativa exacta de las 4 alternativas. Cada nivel conserva el 100% de las capacidades del nivel "
        "anterior e incorpora nuevas herramientas de consolidación multi-empresa, terreno e inteligencia artificial.",
        S["lead"],
    ))
    story.append(Spacer(1, 9))

    col_w = [
        CONTENT_W * 0.36,
        CONTENT_W * 0.145,
        CONTENT_W * 0.16,
        CONTENT_W * 0.165,
        CONTENT_W * 0.17,
    ]

    def ok(txt="Incluido"):
        return Paragraph(txt, S["td_center_ok"])

    def hi(txt="Incluido"):
        return Paragraph(txt, S["td_center_hi"])

    def no():
        return Paragraph("—", S["td_center_no"])

    data = [
        [
            Paragraph("MÓDULO / CAPACIDAD", S["th_left"]),
            Paragraph("OP. 1 · BASE<br/><font size='5.9' color='#CBD5E1'>$650.000 + IVA</font>", S["th_center"]),
            Paragraph("OP. 1B · MULTI<br/><font size='5.9' color='#B8DFCE'>$800.000 + IVA</font>", S["th_center"]),
            Paragraph("OP. 2 · TERRENO<br/><font size='5.9' color='#CBD5E1'>$1.250.000 + IVA</font>", S["th_center"]),
            Paragraph("OP. 3 · SUITE IA<br/><font size='5.9' color='#F7C6A8'>$1.850.000 + IVA</font>", S["th_center"]),
        ],
        [
            Paragraph("<b>Empresas incluidas (por RUT)</b>", S["td_left"]),
            Paragraph("<b>1 empresa</b>", S["td_center"]),
            Paragraph("<b>Hasta 3</b>", S["td_center_ok"]),
            Paragraph("<b>Hasta 3</b>", S["td_center"]),
            Paragraph("<b>Hasta 6</b>", S["td_center_hi"]),
        ],
        [
            Paragraph("Vista Holding consolidada", S["td_left"]),
            no(), ok("Holding"), ok("Holding"), hi("Holding + EERR"),
        ],
        [
            Paragraph("Clientes, edificios, activos y bitácora", S["td_left"]),
            ok(), ok(), ok(), hi(),
        ],
        [
            Paragraph("<b>Historial de visitas</b> + informe PDF", S["td_left"]),
            ok(), ok(), ok(), hi(),
        ],
        [
            Paragraph("OTs y consolidación financiera por OT", S["td_left"]),
            ok(), ok("Por RUT/Hold."), ok("Por RUT/Hold."), hi("+ Alertas IA"),
        ],
        [
            Paragraph("<b>Agenda Drag &amp; Drop</b> (HH)", S["td_left"]),
            ok(), ok(), ok(), hi(),
        ],
        [
            Paragraph("<b>Inventario</b> bodega y vehículos", S["td_left"]),
            ok(), ok(), ok("Auto-desc."), hi("Auto-desc."),
        ],
        [
            Paragraph("Aging cobranza y CSV contador", S["td_left"]),
            ok(), ok(), ok(), hi(),
        ],
        [
            Paragraph("<b>App Terreno (PWA):</b> mes, HH y firma", S["td_left"]),
            no(), no(), ok(), hi(),
        ],
        [
            Paragraph("<b>Portal Cliente</b> (sin márgenes internos)", S["td_left"]),
            no(), no(), ok(), hi(),
        ],
        [
            Paragraph("<b>Escáner IA OCR</b> facturas y boletas", S["td_left"]),
            no(), no(), no(), hi("Incluido"),
        ],
        [
            Paragraph("<b>Centinela IA</b> presupuesto y margen", S["td_left"]),
            no(), no(), no(), hi("Incluido"),
        ],
        [
            Paragraph("Cierre congelado y auditoría usuario", S["td_left"]),
            no(), no(), no(), hi("Incluido"),
        ],
        [
            Paragraph("Hosting Netlify + BD Supabase gratis", S["td_left_bold"]),
            ok("$0 / mes"), ok("$0 / mes"), ok("$0 / mes"), hi("$0 / mes"),
        ],
        [
            Paragraph("Garantía primeros 6 meses", S["td_left_bold"]),
            ok("Incluida $0"), ok("Incluida $0"), ok("Incluida $0"), hi("Incluida $0"),
        ],
        [
            Paragraph("Soporte opcional desde el 7° mes", S["td_left_bold"]),
            Paragraph("$45.000/mes", S["td_center"]),
            Paragraph("$45.000/mes", S["td_center"]),
            Paragraph("$45.000/mes", S["td_center"]),
            Paragraph("$45.000/mes", S["td_center_hi"]),
        ],
    ]

    matrix = Table(data, colWidths=col_w, repeatRows=1)
    style_cmds = [
        ("BACKGROUND", (0, 0), (1, 0), C_GRAPHITE),
        ("BACKGROUND", (2, 0), (2, 0), C_EMERALD),
        ("BACKGROUND", (3, 0), (3, 0), C_GRAPHITE),
        ("BACKGROUND", (4, 0), (4, 0), C_COPPER),
        ("TOPPADDING", (0, 0), (-1, 0), 7.5),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 7.5),
        ("LEFTPADDING", (0, 0), (-1, 0), 5.5),
        ("RIGHTPADDING", (0, 0), (-1, 0), 5.5),
        ("LEFTPADDING", (0, 1), (-1, -1), 6),
        ("RIGHTPADDING", (0, 1), (-1, -1), 5.5),
        ("TOPPADDING", (0, 1), (-1, -1), 4.9),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 4.9),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.45, C_SAND),
        ("BOX", (0, 0), (-1, -1), 0.8, C_GRAPHITE),
        ("LINEBEFORE", (4, 0), (4, -1), 1.0, C_COPPER),
        ("LINEAFTER", (4, 0), (4, -1), 1.0, C_COPPER),
        ("LINEABOVE", (0, 14), (-1, 14), 1.0, C_SAND),
    ]
    for r in range(1, len(data)):
        bg_row = C_WHITE if r % 2 == 1 else C_SURFACE
        style_cmds.append(("BACKGROUND", (0, r), (1, r), bg_row))
        style_cmds.append(("BACKGROUND", (2, r), (2, r), C_EMERALD_SOFT if r % 2 == 1 else C_EMERALD_SOFT_ALT))
        style_cmds.append(("BACKGROUND", (3, r), (3, r), bg_row))
        style_cmds.append(("BACKGROUND", (4, r), (4, r), C_COPPER_SOFT if r % 2 == 1 else C_COPPER_SOFT_ALT))
    matrix.setStyle(TableStyle(style_cmds))
    story.append(matrix)
    story.append(Spacer(1, 12))

    # 2 Recuadros de valor clave
    box_gap = 10.0
    box_w = (CONTENT_W - box_gap) / 2.0

    def info_box(tag: str, title: str, text: str, accent: colors.Color) -> Table:
        t = Table(
            [
                [Paragraph(tag, ParagraphStyle("it", fontName="Consolas-Bold", fontSize=6.2, leading=7.8, textColor=accent))],
                [Paragraph(title, ParagraphStyle("itt", fontName="Georgia-Bold", fontSize=10.2, leading=12.6, textColor=C_INK))],
                [Paragraph(text, ParagraphStyle("itx", fontName="SegoeUI", fontSize=7.1, leading=10.0, textColor=C_SLATE))],
            ],
            colWidths=[box_w],
        )
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
            ("BOX", (0, 0), (-1, -1), 0.7, C_SAND),
            ("LINEBEFORE", (0, 0), (0, -1), 2.8, accent),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("TOPPADDING", (0, 0), (-1, 0), 8),
            ("TOPPADDING", (0, 1), (-1, 1), 2),
            ("TOPPADDING", (0, 2), (-1, 2), 2.5),
            ("BOTTOMPADDING", (0, 2), (-1, 2), 8.5),
        ]))
        return t

    boxes = Table(
        [[
            info_box(
                "RENTABILIDAD OPERATIVA",
                "Consolidación real por intervención",
                "Cada Orden de Trabajo reúne en una sola ficha: horas hombre reales, facturas de proveedores, "
                "boletas de terreno y factura de venta emitida. Así conoces el beneficio neto y margen real "
                "de cada visita, edificio y empresa antes del cierre mensual.",
                C_COPPER,
            ),
            "",
            info_box(
                "CONFIDENCIALIDAD GARANTIZADA",
                "Privacidad total en Portal Cliente",
                "La vista de clientes es estrictamente de solo lectura y nunca expone costos internos, "
                "facturas de proveedores ni márgenes de ganancia. Tu cliente visualiza únicamente la fecha, "
                "horas hombre utilizadas, trabajo realizado, checklist, recepción y su factura asociada.",
                C_EMERALD,
            ),
        ]],
        colWidths=[box_w, box_gap, box_w],
    )
    boxes.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(boxes)
    story.append(Spacer(1, 12))

    # Bloque ROI Opción 3 (Suite IA)
    roi_inner_w = CONTENT_W - 28
    roi_cols = [roi_inner_w * 0.30, roi_inner_w * 0.30, roi_inner_w * 0.40]

    roi_header = Paragraph(
        "<font color='#D97A45' face='Consolas-Bold' size='6.5'>RETORNO DE INVERSIÓN ESTIMADO  ·  OPCIÓN 3 (SUITE IA)</font><br/>"
        "<font color='#FFFFFF' face='Georgia-Bold' size='12.5'>¿Por qué la Suite Inteligente IA se paga sola?</font><br/>"
        "<font color='#A9B1BC' face='SegoeUI' size='7.2'>Escenario referencial conservador para una operación de 35 OTs/mes y 50 facturas o boletas de proveedor.</font>",
        ParagraphStyle("roih", leading=12.8),
    )

    roi_metrics = Table(
        [[
            Paragraph(
                "<font color='#D97A45' face='Consolas-Bold' size='6.1'>CENTINELA DE MARGEN IA</font><br/>"
                "<font color='#FFFFFF' face='Consolas-Bold' size='14.0'>~$320.000/mes</font><br/>"
                "<font color='#A9B1BC' face='SegoeUI' size='6.5'>Margen recuperado detectando presupuestos cortos y adicionales a tiempo.</font>",
                ParagraphStyle("rm1", leading=12.0),
            ),
            Paragraph(
                "<font color='#D97A45' face='Consolas-Bold' size='6.1'>AHORRO DIGITACIÓN OCR</font><br/>"
                "<font color='#FFFFFF' face='Consolas-Bold' size='14.0'>~$260.000/mes</font><br/>"
                "<font color='#A9B1BC' face='SegoeUI' size='6.5'>Menos horas administrativas digitando RUT, folios, ítems y montos.</font>",
                ParagraphStyle("rm2", leading=12.0),
            ),
            Table(
                [[Paragraph(
                    "<font color='#F7C6A8' face='Consolas-Bold' size='6.1'>IMPACTO TOTAL ESTIMADO</font><br/>"
                    "<font color='#FFFFFF' face='Consolas-Bold' size='15.5'>~$580.000/mes</font><br/>"
                    "<font color='#EAF6F0' face='SegoeUI-Bold' size='6.8'>Payback vs. Opción 2: ~1 a 2 meses</font>",
                    ParagraphStyle("rm3", leading=13.0, alignment=TA_LEFT),
                )]],
                colWidths=[roi_cols[2] - 8],
            ),
        ]],
        colWidths=roi_cols,
    )
    roi_metrics.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (1, 0), 9),
        ("BACKGROUND", (2, 0), (2, 0), C_DARK_SURFACE),
        ("BOX", (2, 0), (2, 0), 1.0, C_COPPER),
        ("LEFTPADDING", (2, 0), (2, 0), 9),
        ("RIGHTPADDING", (2, 0), (2, 0), 9),
        ("TOPPADDING", (2, 0), (2, 0), 7),
        ("BOTTOMPADDING", (2, 0), (2, 0), 7),
    ]))

    roi_card = Table([[roi_header], [Spacer(1, 6)], [roi_metrics]], colWidths=[CONTENT_W])
    roi_card.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_GRAPHITE),
        ("BOX", (0, 0), (-1, -1), 1.2, C_COPPER),
        ("LINEABOVE", (0, 0), (-1, 0), 3.0, C_COPPER),
        ("LEFTPADDING", (0, 0), (-1, -1), 14),
        ("RIGHTPADDING", (0, 0), (-1, -1), 14),
        ("TOPPADDING", (0, 0), (-1, 0), 11),
        ("BOTTOMPADDING", (0, -1), (-1, -1), 12),
    ]))
    story.append(roi_card)
    story.append(Spacer(1, 7))
    story.append(Paragraph(
        "* Cálculo ilustrativo basado en volumen operativo medio de empresas de mantenimiento industrial en Chile. "
        "Puedes ajustar OTs, facturas y número de empresas en la calculadora interactiva de la demo web.",
        ParagraphStyle("disc", fontName="SegoeUI-Italic", fontSize=6.6, leading=9.0, textColor=C_MUTED),
    ))

    return story


# ---------------------------------------------------------------------------
# Página 3 — Condiciones Comerciales + Tabla de Pagos (4 opciones) + Firma
# ---------------------------------------------------------------------------
def build_page_3() -> list:
    story = [PageBreak()]

    story.append(Paragraph("CONDICIONES COMERCIALES  ·  CIERRE Y FIRMA", S["eyebrow"]))
    story.append(Paragraph("Condiciones claras, sin costos ocultos", S["h1_sec"]))
    story.append(Paragraph(
        "Resumen contractual de infraestructura, garantía, soporte opcional post-garantía, calendario de pagos "
        "de las 4 opciones y aceptación formal de la alternativa seleccionada.",
        S["lead"],
    ))
    story.append(Spacer(1, 10))

    g_gap = 10.0
    g_w = (CONTENT_W - g_gap) / 2.0

    def term_card(num: str, title: str, badge: str, text: str, accent: colors.Color) -> Table:
        hdr = Table(
            [[
                Paragraph(f"<font color='{accent.hexval()}'><b>{num}</b></font>  <b>{title}</b>", ParagraphStyle(
                    "tct", fontName="SegoeUI-Bold", fontSize=8.3, leading=10.2, textColor=C_INK
                )),
                Paragraph(badge, ParagraphStyle(
                    "tcb", fontName="Consolas-Bold", fontSize=6.3, leading=8.0, textColor=accent, alignment=TA_RIGHT
                )),
            ]],
            colWidths=[(g_w - 22) * 0.72, (g_w - 22) * 0.28],
        )
        hdr.setStyle(TableStyle([
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        t = Table(
            [[hdr], [Paragraph(text, ParagraphStyle("tcx", fontName="SegoeUI", fontSize=7.15, leading=10.0, textColor=C_SLATE))]],
            colWidths=[g_w],
        )
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
            ("BOX", (0, 0), (-1, -1), 0.7, C_SAND),
            ("LINEABOVE", (0, 0), (-1, 0), 2.2, accent),
            ("LEFTPADDING", (0, 0), (-1, -1), 11),
            ("RIGHTPADDING", (0, 0), (-1, -1), 11),
            ("TOPPADDING", (0, 0), (-1, 0), 8.5),
            ("TOPPADDING", (0, 1), (-1, 1), 3.5),
            ("BOTTOMPADDING", (0, 1), (-1, 1), 8.5),
        ]))
        return t

    terms_grid = Table(
        [
            [
                term_card(
                    "01",
                    "Hosting y Base de Datos",
                    "$0 / MES",
                    "Publicación online incluida en <b>Netlify</b> con base de datos PostgreSQL en <b>Supabase</b> "
                    "(capa gratuita), disponible 24/7 desde navegador y móvil. Las cuentas quedan creadas "
                    "directamente a nombre del cliente.",
                    C_EMERALD,
                ),
                "",
                term_card(
                    "02",
                    "Garantía de 6 Meses",
                    "INCLUIDA $0",
                    "Desde la entrega en producción cuentas con <b>6 meses de garantía sin costo</b> que cubren "
                    "corrección de errores, estabilidad del sistema y acompañamiento técnico sobre los módulos "
                    "entregados.",
                    C_NAVY,
                ),
            ],
            [Spacer(1, 8), "", Spacer(1, 8)],
            [
                term_card(
                    "03",
                    "Soporte Opcional (Mes 7+)",
                    "$45.000/MES",
                    "Finalizada la garantía de 6 meses, puedes contratar de forma opcional un plan de soporte "
                    "continuo con tarifa plana de <b>$45.000 + IVA/mes</b> para cualquiera de las 4 opciones "
                    "(atención prioritaria, monitoreo y ajustes menores).",
                    C_COPPER,
                ),
                "",
                term_card(
                    "04",
                    "Escalabilidad Incremental",
                    "SOLO DIF.",
                    "Puedes subir de nivel pagando solo la diferencia: <b>1 → 1B (+$150.000)</b>, "
                    "<b>1B → 2 (+$450.000)</b> o <b>2 → 3 (+$600.000)</b> + IVA, preservando el 100% "
                    "de tus clientes, activos, historial y documentos.",
                    C_GRAPHITE,
                ),
            ],
        ],
        colWidths=[g_w, g_gap, g_w],
    )
    terms_grid.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(terms_grid)
    story.append(Spacer(1, 13))

    # Tabla resumen de pagos (4 filas)
    story.append(Paragraph("Resumen de inversión y calendario de pagos (50% / 50%)", S["h2_sec"]))
    story.append(Spacer(1, 3))

    p_cols = [
        CONTENT_W * 0.275,
        CONTENT_W * 0.14,
        CONTENT_W * 0.15,
        CONTENT_W * 0.15,
        CONTENT_W * 0.125,
        CONTENT_W * 0.16,
    ]
    pay_data = [
        [
            Paragraph("OPCIÓN", S["th_left"]),
            Paragraph("VALOR NETO", S["th_right"]),
            Paragraph("50% ADELANTO", S["th_right"]),
            Paragraph("50% ENTREGA", S["th_right"]),
            Paragraph("PLAZO", S["th_center"]),
            Paragraph("SOPORTE MES 7+", S["th_right"]),
        ],
        [
            Paragraph("<b>Opción 1 · Base Operativa</b><br/><font size='6.0' color='#6B7280'>1 empresa</font>", S["td_left"]),
            Paragraph("$650.000", S["td_mono_bold"]),
            Paragraph("$325.000", S["td_mono"]),
            Paragraph("$325.000", S["td_mono"]),
            Paragraph("4 semanas", S["td_center"]),
            Paragraph("$45.000 / mes", S["td_mono"]),
        ],
        [
            Paragraph("<b>Opción 1B · Base Multi-Empresa</b><br/><font size='6.0' color='#1A7F5A'>Hasta 3 empresas · solo multi</font>", S["td_left"]),
            Paragraph("<font color='#1A7F5A'>$800.000</font>", S["td_mono_bold"]),
            Paragraph("$400.000", S["td_mono"]),
            Paragraph("$400.000", S["td_mono"]),
            Paragraph("4–5 semanas", S["td_center_ok"]),
            Paragraph("$45.000 / mes", S["td_mono"]),
        ],
        [
            Paragraph("<b>Opción 2 · Multi + Terreno</b><br/><font size='6.0' color='#6B7280'>Hasta 3 empresas + PWA + Portal</font>", S["td_left"]),
            Paragraph("$1.250.000", S["td_mono_bold"]),
            Paragraph("$625.000", S["td_mono"]),
            Paragraph("$625.000", S["td_mono"]),
            Paragraph("6 semanas", S["td_center"]),
            Paragraph("$45.000 / mes", S["td_mono"]),
        ],
        [
            Paragraph("<b>Opción 3 · Suite IA  </b><font color='#B85A28' size='5.9'><b>RECOM.</b></font><br/><font size='6.0' color='#6B7280'>Hasta 6 empresas + OCR / IA</font>", S["td_left"]),
            Paragraph("<font color='#B85A28'>$1.850.000</font>", S["td_mono_bold"]),
            Paragraph("$925.000", S["td_mono_bold"]),
            Paragraph("$925.000", S["td_mono_bold"]),
            Paragraph("8 semanas", S["td_center_hi"]),
            Paragraph("$45.000 / mes", S["td_mono"]),
        ],
    ]
    pay_table = Table(pay_data, colWidths=p_cols)
    pay_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), C_GRAPHITE),
        ("BACKGROUND", (0, 1), (-1, 1), C_WHITE),
        ("BACKGROUND", (0, 2), (-1, 2), C_EMERALD_SOFT),
        ("BACKGROUND", (0, 3), (-1, 3), C_SURFACE),
        ("BACKGROUND", (0, 4), (-1, 4), C_COPPER_SOFT),
        ("BOX", (0, 0), (-1, -1), 0.8, C_GRAPHITE),
        ("GRID", (0, 0), (-1, -1), 0.45, C_SAND),
        ("LINEABOVE", (0, 4), (-1, 4), 1.0, C_COPPER),
        ("LINEBELOW", (0, 4), (-1, 4), 1.0, C_COPPER),
        ("LEFTPADDING", (0, 0), (-1, -1), 6.5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6.5),
        ("TOPPADDING", (0, 0), (-1, 0), 7.0),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 7.0),
        ("TOPPADDING", (0, 1), (-1, -1), 6.0),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 6.0),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(pay_table)
    story.append(Spacer(1, 6.5))
    story.append(Paragraph(
        "• Todos los montos están expresados en pesos chilenos (CLP) netos más IVA (19%). "
        "• El adelanto del 50% habilita el inicio del desarrollo y la configuración del entorno online. "
        "• El 50% final se factura contra entrega operativa y puesta en marcha en producción. "
        "• Vigencia de la cotización: 30 días corridos desde su emisión.",
        ParagraphStyle("notes3", fontName="SegoeUI", fontSize=6.85, leading=9.9, textColor=C_SLATE),
    ))
    story.append(Spacer(1, 13))

    # 3 Pasos
    s_gap = 8.0
    s_w = (CONTENT_W - 2 * s_gap) / 3.0

    def step_box(num: str, title: str, desc: str) -> Table:
        t = Table(
            [
                [Paragraph(f"PASO {num}", ParagraphStyle("sn", fontName="Consolas-Bold", fontSize=6.2, leading=7.8, textColor=C_COPPER))],
                [Paragraph(title, ParagraphStyle("st2", fontName="SegoeUI-Bold", fontSize=7.9, leading=10.0, textColor=C_INK))],
                [Paragraph(desc, ParagraphStyle("sd", fontName="SegoeUI", fontSize=6.7, leading=9.3, textColor=C_SLATE))],
            ],
            colWidths=[s_w],
        )
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_SURFACE),
            ("BOX", (0, 0), (-1, -1), 0.55, C_SAND),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, 0), 6.5),
            ("TOPPADDING", (0, 1), (-1, 1), 1.5),
            ("TOPPADDING", (0, 2), (-1, 2), 2),
            ("BOTTOMPADDING", (0, 2), (-1, 2), 7.5),
        ]))
        return t

    story.append(Paragraph("Cómo comenzamos", S["h2_sec"]))
    story.append(Spacer(1, 3))
    steps_tbl = Table(
        [[
            step_box("01", "Aprobación y adelanto", "Selección de opción, firma de esta cotización y transferencia del 50% inicial."),
            "",
            step_box("02", "Configuración y carga", "Despliegue en Netlify + Supabase, alta de empresas, usuarios, edificios y activos."),
            "",
            step_box("03", "Entrega y garantía", "Capacitación guiada al equipo, pago del 50% final e inicio de 6 meses de garantía."),
        ]],
        colWidths=[s_w, s_gap, s_w, s_gap, s_w],
    )
    steps_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(steps_tbl)
    story.append(Spacer(1, 14))

    # Bloque formal de Aceptación y Firma con 4 casillas vectoriales en sub-grilla 2×2
    def checkbox_opt(label: str, color_hex: str = "#17191C", bold: bool = False, width_lbl: float = 165.0) -> Table:
        box = Table([[""]], colWidths=[9.5], rowHeights=[9.5])
        box.setStyle(TableStyle([
            ("BOX", (0, 0), (-1, -1), 1.05, colors.HexColor(color_hex)),
            ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
        txt_style = ParagraphStyle(
            "cbl",
            fontName="SegoeUI-Bold" if bold else "SegoeUI",
            fontSize=7.4,
            leading=9.6,
            textColor=colors.HexColor(color_hex),
        )
        wrap = Table([[box, Paragraph(label, txt_style)]], colWidths=[15.0, width_lbl])
        wrap.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
        return wrap

    cb_inner = CONTENT_W - 24
    cb_grid = Table(
        [
            [
                checkbox_opt("Opción 1 · Base Operativa  ($650.000 + IVA)", width_lbl=cb_inner * 0.46),
                checkbox_opt("Opción 1B · Base Multi-Empresa  ($800.000 + IVA)", color_hex="#1A7F5A", bold=True, width_lbl=cb_inner * 0.46),
            ],
            [
                checkbox_opt("Opción 2 · Multi + Terreno  ($1.250.000 + IVA)", width_lbl=cb_inner * 0.46),
                checkbox_opt("Opción 3 · Suite IA  ($1.850.000 + IVA)", color_hex="#B85A28", bold=True, width_lbl=cb_inner * 0.46),
            ],
        ],
        colWidths=[cb_inner * 0.50, cb_inner * 0.50],
    )
    cb_grid.setStyle(TableStyle([
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 3.0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.0),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))

    cb_block = Table(
        [
            [Paragraph("<b>SELECCIONA LA OPCIÓN APROBADA:</b>", ParagraphStyle(
                "cbsel", fontName="Consolas-Bold", fontSize=6.4, leading=8.2, textColor=C_MUTED
            ))],
            [cb_grid],
        ],
        colWidths=[cb_inner],
    )
    cb_block.setStyle(TableStyle([
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 2),
    ]))

    fields_tbl = Table(
        [
            [
                Paragraph("RAZÓN SOCIAL CLIENTE", S["sig_lbl"]),
                Paragraph("RUT EMPRESA", S["sig_lbl"]),
                Paragraph("FECHA APROBACIÓN", S["sig_lbl"]),
            ],
            [
                Paragraph("&nbsp;", S["sig_val"]),
                Paragraph("&nbsp;", S["sig_val"]),
                Paragraph("&nbsp;", S["sig_val"]),
            ],
        ],
        colWidths=[cb_inner * 0.50, cb_inner * 0.26, cb_inner * 0.24],
    )
    fields_tbl.setStyle(TableStyle([
        ("LINEBELOW", (0, 1), (0, 1), 0.7, C_SAND),
        ("LINEBELOW", (1, 1), (1, 1), 0.7, C_SAND),
        ("LINEBELOW", (2, 1), (2, 1), 0.7, C_SAND),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (1, -1), 12),
        ("RIGHTPADDING", (2, 0), (2, -1), 0),
        ("TOPPADDING", (0, 0), (-1, 0), 4),
        ("BOTTOMPADDING", (0, 1), (-1, 1), 6),
    ]))

    sigs_tbl = Table(
        [
            [Spacer(1, 24), "", Spacer(1, 24)],
            [
                Paragraph("<b>Firma y Timbre Cliente</b><br/><font color='#6B7280' size='6.5'>Nombre / Cargo Representante Legal</font>", ParagraphStyle(
                    "sc", fontName="SegoeUI", fontSize=7.3, leading=10.0, textColor=C_INK, alignment=TA_CENTER
                )),
                "",
                Paragraph("<b>Firma Proveedor</b><br/><font color='#6B7280' size='6.5'>Bitácora Industrial · Desarrollo de Software</font>", ParagraphStyle(
                    "sp", fontName="SegoeUI", fontSize=7.3, leading=10.0, textColor=C_INK, alignment=TA_CENTER
                )),
            ],
        ],
        colWidths=[cb_inner * 0.44, cb_inner * 0.12, cb_inner * 0.44],
    )
    sigs_tbl.setStyle(TableStyle([
        ("LINEABOVE", (0, 1), (0, 1), 0.85, C_INK),
        ("LINEABOVE", (2, 1), (2, 1), 0.85, C_INK),
        ("TOPPADDING", (0, 1), (-1, 1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
    ]))

    accept_card = Table(
        [
            [Paragraph(
                f"ACEPTACIÓN FORMAL DE PROPUESTA  ·  {FOLIO}",
                ParagraphStyle("ach", fontName="Consolas-Bold", fontSize=6.9, leading=8.8, textColor=C_WHITE),
            )],
            [cb_block],
            [fields_tbl],
            [sigs_tbl],
        ],
        colWidths=[CONTENT_W],
    )
    accept_card.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), C_GRAPHITE),
        ("BACKGROUND", (0, 1), (-1, -1), C_WHITE),
        ("BOX", (0, 0), (-1, -1), 0.9, C_GRAPHITE),
        ("LINEBELOW", (0, 1), (-1, 1), 0.5, C_SAND_LIGHT),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, 0), 7),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 7),
        ("TOPPADDING", (0, 1), (-1, 1), 8),
        ("BOTTOMPADDING", (0, 1), (-1, 1), 8),
        ("TOPPADDING", (0, 2), (-1, 2), 6),
        ("BOTTOMPADDING", (0, 2), (-1, 2), 4),
        ("TOPPADDING", (0, 3), (-1, 3), 5),
        ("BOTTOMPADDING", (0, 3), (-1, 3), 11),
    ]))
    story.append(KeepTogether([accept_card]))

    return story


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main():
    doc = BaseDocTemplate(
        str(OUT_ROOT_PDF),
        pagesize=A4,
        title="Cotización Comercial — Bitácora Industrial (COT-2026-014)",
        author="Bitácora Industrial",
        subject="Propuesta comercial incremental de 4 opciones: Base, Base Multi-Empresa, Multi + Terreno y Suite Inteligente IA",
    )

    frame_cover = Frame(
        MARGIN_X,
        42.0,
        CONTENT_W,
        PAGE_H - 135.0 - 13.0 - 42.0,
        leftPadding=0,
        rightPadding=0,
        topPadding=0,
        bottomPadding=0,
        id="cover_frame",
    )
    frame_inner = Frame(
        MARGIN_X,
        42.0,
        CONTENT_W,
        PAGE_H - 44.0 - 11.0 - 42.0,
        leftPadding=0,
        rightPadding=0,
        topPadding=0,
        bottomPadding=0,
        id="inner_frame",
    )

    doc.addPageTemplates([
        PageTemplate(id="CoverPage", frames=[frame_cover], onPage=draw_cover_page),
        PageTemplate(id="InnerPage", frames=[frame_inner], onPage=draw_inner_page),
    ])

    story = []
    story.extend(build_page_1())
    story.append(NextPageTemplate("InnerPage"))
    story.extend(build_page_2())
    story.extend(build_page_3())

    doc.build(story)

    OUT_PUBLIC_PDF.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(OUT_ROOT_PDF, OUT_PUBLIC_PDF)

    print(f"PDF generado correctamente: {OUT_ROOT_PDF} ({OUT_ROOT_PDF.stat().st_size:,} bytes)")
    print(f"Copia publicada en web/public: {OUT_PUBLIC_PDF} ({OUT_PUBLIC_PDF.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
