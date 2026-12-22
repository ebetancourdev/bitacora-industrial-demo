# -*- coding: utf-8 -*-
"""
Generador oficial de Cotización Comercial PDF — Bitácora Industrial
Diseño editorial minimalista, limpio y luminoso (SIN fondos negros).
Motor: Python ReportLab (Platypus + NumberedCanvas A4, 5 páginas amplias).
Folio: COT-2026-015
  - Plan 1 · Plan Base Operativo MVP   ($800.000 CLP)
  - Plan 2 · Modelo Full Suite + IA    ($1.400.000 CLP) [Recomendada]
  - 3 Módulos Extra opcionales         (+$350.000 / +$250.000 / +$200.000)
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
from reportlab.pdfgen import canvas as pdfcanvas
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    KeepTogether,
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
# Fuentes TrueType (soporte completo es-CL)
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
# Paleta Minimalista Clara (CERO fondos negros / oscuros)
# ---------------------------------------------------------------------------
C_WHITE = colors.HexColor("#FFFFFF")
C_TINT = colors.HexColor("#F6F7F9")
C_TINT_SOFT = colors.HexColor("#FAFAFA")
C_LINE = colors.HexColor("#E4E4E7")
C_LINE_STRONG = colors.HexColor("#CBD5E1")

C_INK = colors.HexColor("#18181B")
C_BODY = colors.HexColor("#3F3F46")
C_MUTED = colors.HexColor("#71717A")

C_NAVY = colors.HexColor("#1E3A5F")
C_NAVY_TINT = colors.HexColor("#F2F6FA")

C_TERRA = colors.HexColor("#B4532A")
C_TERRA_TINT = colors.HexColor("#FDF6F2")
C_TERRA_BORDER = colors.HexColor("#E6C5B5")

C_EMERALD = colors.HexColor("#157347")
C_EMERALD_TINT = colors.HexColor("#F2FBF6")
C_EMERALD_BORDER = colors.HexColor("#B7DEC9")

# ---------------------------------------------------------------------------
# Geometría A4 con márgenes amplios
# ---------------------------------------------------------------------------
PAGE_W, PAGE_H = A4  # 595.27 x 841.89 pt
MARGIN_X = 44.0
CONTENT_W = PAGE_W - 2 * MARGIN_X  # ~507.27 pt

FOLIO = "COT-2026-015"
DATE_STR = "Diciembre 2026"
VALIDITY_STR = "30 días corridos"
DEMO_URL = "https://bitacora-industrial-demo.netlify.app"


# ---------------------------------------------------------------------------
# Canvas con numeración automática "Página X de N"
# ---------------------------------------------------------------------------
class NumberedCanvas(pdfcanvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_chrome(total)
            super().showPage()
        super().save()

    def _draw_chrome(self, total_pages: int):
        page_num = self._pageNumber
        self.saveState()

        # Línea superior fina minimalista (cero bloques negros)
        self.setFillColor(C_NAVY)
        self.rect(0, PAGE_H - 3.5, PAGE_W, 3.5, stroke=0, fill=1)
        self.setFillColor(C_TERRA)
        self.rect(MARGIN_X, PAGE_H - 3.5, 68.0, 3.5, stroke=0, fill=1)

        # Header sutil en páginas interiores
        if page_num > 1:
            y_hdr = PAGE_H - 32.0
            self.setFont("Georgia-Bold", 9.6)
            self.setFillColor(C_INK)
            self.drawString(MARGIN_X, y_hdr, "Bitácora Industrial")
            self.setFont("SegoeUI", 8.0)
            self.setFillColor(C_MUTED)
            self.drawString(MARGIN_X + 102, y_hdr + 0.4, "·  Propuesta Comercial y Alcance Técnico")

            self.setFont("Consolas-Bold", 7.8)
            self.setFillColor(C_NAVY)
            self.drawRightString(PAGE_W - MARGIN_X, y_hdr + 0.4, FOLIO)

            self.setStrokeColor(C_LINE)
            self.setLineWidth(0.6)
            self.line(MARGIN_X, y_hdr - 9.0, PAGE_W - MARGIN_X, y_hdr - 9.0)

        # Footer limpio en todas las páginas
        y_line = 36.0
        self.setStrokeColor(C_LINE)
        self.setLineWidth(0.6)
        self.line(MARGIN_X, y_line, PAGE_W - MARGIN_X, y_line)

        self.setFont("SegoeUI", 7.4)
        self.setFillColor(C_MUTED)
        self.drawString(
            MARGIN_X,
            23.0,
            f"Bitácora Industrial  ·  {FOLIO}  ·  Valores finales en CLP (transferencia o boleta de honorarios)",
        )
        self.setFont("Consolas", 7.4)
        self.setFillColor(C_BODY)
        self.drawRightString(PAGE_W - MARGIN_X, 23.0, f"Página {page_num} de {total_pages}")

        self.restoreState()


# ---------------------------------------------------------------------------
# Estilos Tipográficos Amplios y Legibles
# ---------------------------------------------------------------------------
S = {
    "eyebrow": ParagraphStyle(
        "eyebrow", fontName="Consolas-Bold", fontSize=7.2, leading=9.5, textColor=C_TERRA, spaceAfter=3
    ),
    "eyebrow_navy": ParagraphStyle(
        "eyebrow_navy", fontName="Consolas-Bold", fontSize=7.2, leading=9.5, textColor=C_NAVY, spaceAfter=3
    ),
    "cover_title": ParagraphStyle(
        "cover_title", fontName="Georgia-Bold", fontSize=24.0, leading=28.0, textColor=C_INK, spaceAfter=4
    ),
    "cover_sub": ParagraphStyle(
        "cover_sub", fontName="SegoeUI", fontSize=10.2, leading=14.5, textColor=C_BODY, spaceAfter=0
    ),
    "h1": ParagraphStyle(
        "h1", fontName="Georgia-Bold", fontSize=15.0, leading=19.0, textColor=C_INK, spaceAfter=4
    ),
    "h2": ParagraphStyle(
        "h2", fontName="Georgia-Bold", fontSize=11.0, leading=14.2, textColor=C_INK, spaceAfter=3
    ),
    "lead": ParagraphStyle(
        "lead", fontName="SegoeUI", fontSize=8.8, leading=13.0, textColor=C_BODY, spaceAfter=0
    ),
    "body": ParagraphStyle(
        "body", fontName="SegoeUI", fontSize=8.4, leading=12.4, textColor=C_BODY
    ),
    "body_sm": ParagraphStyle(
        "body_sm", fontName="SegoeUI", fontSize=7.8, leading=11.2, textColor=C_BODY
    ),
    "bullet": ParagraphStyle(
        "bullet", fontName="SegoeUI", fontSize=8.1, leading=11.7, textColor=C_BODY,
        leftIndent=10, firstLineIndent=-10, spaceAfter=2.8
    ),
    "mod_bullet": ParagraphStyle(
        "mod_bullet", fontName="SegoeUI", fontSize=8.1, leading=11.6, textColor=C_BODY,
        leftIndent=10, firstLineIndent=-10, spaceAfter=2.4
    ),
    "th_left": ParagraphStyle(
        "th_left", fontName="SegoeUI-Bold", fontSize=7.8, leading=10.2, textColor=C_INK, alignment=TA_LEFT
    ),
    "th_center": ParagraphStyle(
        "th_center", fontName="SegoeUI-Bold", fontSize=7.8, leading=10.2, textColor=C_INK, alignment=TA_CENTER
    ),
    "th_right": ParagraphStyle(
        "th_right", fontName="SegoeUI-Bold", fontSize=7.8, leading=10.2, textColor=C_INK, alignment=TA_RIGHT
    ),
    "td_left": ParagraphStyle(
        "td_left", fontName="SegoeUI", fontSize=7.9, leading=10.6, textColor=C_INK, alignment=TA_LEFT
    ),
    "td_body": ParagraphStyle(
        "td_body", fontName="SegoeUI", fontSize=7.9, leading=10.8, textColor=C_BODY, alignment=TA_LEFT
    ),
    "td_center": ParagraphStyle(
        "td_center", fontName="SegoeUI", fontSize=7.7, leading=10.2, textColor=C_BODY, alignment=TA_CENTER
    ),
    "td_ok": ParagraphStyle(
        "td_ok", fontName="SegoeUI-Bold", fontSize=7.7, leading=10.2, textColor=C_EMERALD, alignment=TA_CENTER
    ),
    "td_terra": ParagraphStyle(
        "td_terra", fontName="SegoeUI-Bold", fontSize=7.7, leading=10.2, textColor=C_TERRA, alignment=TA_CENTER
    ),
    "td_muted": ParagraphStyle(
        "td_muted", fontName="SegoeUI", fontSize=7.5, leading=10.0, textColor=C_MUTED, alignment=TA_CENTER
    ),
    "td_mono": ParagraphStyle(
        "td_mono", fontName="Consolas", fontSize=8.0, leading=10.4, textColor=C_INK, alignment=TA_RIGHT
    ),
    "td_mono_bold": ParagraphStyle(
        "td_mono_bold", fontName="Consolas-Bold", fontSize=8.1, leading=10.4, textColor=C_INK, alignment=TA_RIGHT
    ),
    "sig_lbl": ParagraphStyle(
        "sig_lbl", fontName="Consolas-Bold", fontSize=6.8, leading=9.0, textColor=C_MUTED, spaceAfter=3
    ),
}


# ---------------------------------------------------------------------------
# Componentes reutilizables (todos claros, amplios y minimalistas)
# ---------------------------------------------------------------------------
def build_module_block(
    num: str,
    title: str,
    tag: str,
    bullets: list[str],
    accent: colors.Color = C_NAVY,
) -> Table:
    """Bloque de módulo a ancho completo, limpio y legible."""
    inner_w = CONTENT_W - 26.0
    hdr = Table(
        [[
            Paragraph(
                f"<font name='Consolas-Bold' color='{accent.hexval()}'>{num}</font>&nbsp;&nbsp;"
                f"<font name='Georgia-Bold' size='10.1' color='{C_INK.hexval()}'>{title}</font>",
                ParagraphStyle("mbh", leading=12.6),
            ),
            Paragraph(
                f"<font name='Consolas-Bold' size='6.4' color='{accent.hexval()}'>{tag}</font>",
                ParagraphStyle("mbt", alignment=TA_RIGHT, leading=8.5),
            ),
        ]],
        colWidths=[inner_w * 0.80, inner_w * 0.20],
    )
    hdr.setStyle(TableStyle([
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))

    rows = [[hdr], [Spacer(1, 3.5)]]
    for b in bullets:
        rows.append([Paragraph(f"<font color='{accent.hexval()}'>•</font>&nbsp;&nbsp;{b}", S["mod_bullet"])])

    t = Table(rows, colWidths=[CONTENT_W])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
        ("BOX", (0, 0), (-1, -1), 0.65, C_LINE),
        ("LINEBEFORE", (0, 0), (0, -1), 2.8, accent),
        ("LEFTPADDING", (0, 0), (-1, -1), 13),
        ("RIGHTPADDING", (0, 0), (-1, -1), 13),
        ("TOPPADDING", (0, 0), (-1, 0), 9.0),
        ("TOPPADDING", (0, 1), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -2), 0),
        ("BOTTOMPADDING", (0, -1), (-1, -1), 8.5),
    ]))
    return t


def build_summary_plan_card(
    width: float,
    eyebrow: str,
    title: str,
    subtitle: str,
    price: str,
    timeline: str,
    payment: str,
    note: str,
    highlights: list[str],
    accent: colors.Color,
    tint_bg: colors.Color,
    border_col: colors.Color,
    pill_text: str | None = None,
    extra_spacer: float = 0.0,
) -> Table:
    inner_w = width - 26.0
    if pill_text:
        pill = Table(
            [[Paragraph(
                f"<font name='Consolas-Bold' size='6.2' color='{accent.hexval()}'>{pill_text}</font>",
                ParagraphStyle("pt", alignment=TA_CENTER, leading=7.5),
            )]],
            colWidths=[84.0],
        )
        pill.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), tint_bg),
            ("BOX", (0, 0), (-1, -1), 0.6, border_col),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ]))
        top_row = Table(
            [[Paragraph(f"<font name='Consolas-Bold' size='7.0' color='{accent.hexval()}'>{eyebrow}</font>", ParagraphStyle("ey", leading=9)), pill]],
            colWidths=[inner_w - 84.0, 84.0],
        )
        top_row.setStyle(TableStyle([
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
    else:
        top_row = Paragraph(f"<font name='Consolas-Bold' size='7.0' color='{accent.hexval()}'>{eyebrow}</font>", ParagraphStyle("ey", leading=9))

    rows = [
        [top_row],
        [Paragraph(title, ParagraphStyle("ptit", fontName="Georgia-Bold", fontSize=13.5, leading=16.5, textColor=C_INK, spaceBefore=5))],
        [Paragraph(subtitle, ParagraphStyle("psub", fontName="SegoeUI", fontSize=8.0, leading=11.5, textColor=C_BODY, spaceBefore=3))],
        [Spacer(1, 9)],
        [Paragraph(
            f"<font name='Consolas-Bold' size='18.5' color='{C_INK.hexval()}'>{price}</font> "
            f"<font name='SegoeUI' size='7.8' color='{C_MUTED.hexval()}'>CLP final</font>",
            ParagraphStyle("ppr", leading=20),
        )],
        [Paragraph(
            f"<font name='SegoeUI-Bold' size='7.6' color='{accent.hexval()}'>Plazo de entrega: {timeline}</font>",
            ParagraphStyle("ppl", leading=10.5, spaceBefore=2),
        )],
        [Spacer(1, 6)],
        [Table(
            [[Paragraph(
                f"<font name='SegoeUI' size='7.6' color='{C_INK.hexval()}'>{payment}</font><br/>"
                f"<font name='SegoeUI-Bold' size='7.5' color='{accent.hexval()}'>{note}</font>",
                ParagraphStyle("ppay", leading=11.2),
            )]],
            colWidths=[inner_w],
            style=TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), tint_bg),
                ("LEFTPADDING", (0, 0), (-1, -1), 9),
                ("RIGHTPADDING", (0, 0), (-1, -1), 9),
                ("TOPPADDING", (0, 0), (-1, -1), 6.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6.5),
                ("BOX", (0, 0), (-1, -1), 0.5, border_col),
            ]),
        )],
        [Spacer(1, 9)],
    ]
    for h in highlights:
        rows.append([Paragraph(f"<font color='{accent.hexval()}'>•</font>&nbsp;&nbsp;{h}", ParagraphStyle(
            "cb_bul", fontName="SegoeUI", fontSize=7.55, leading=10.6, textColor=C_BODY,
            leftIndent=9, firstLineIndent=-9, spaceAfter=2.0
        ))])
    if extra_spacer > 0.5:
        rows.append([Spacer(1, extra_spacer)])

    card = Table(rows, colWidths=[width])
    card.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
        ("BOX", (0, 0), (-1, -1), 0.9, border_col),
        ("LINEABOVE", (0, 0), (-1, 0), 3.0, accent),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, 0), 9),
        ("TOPPADDING", (0, 1), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -2), 0),
        ("BOTTOMPADDING", (0, -1), (-1, -1), 9),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    return card


# ---------------------------------------------------------------------------
# Página 1 — Portada Ejecutiva, Resumen de Opciones y 3 Perfiles
# ---------------------------------------------------------------------------
def build_page_1() -> list:
    story = []

    story.append(Paragraph("PROPUESTA COMERCIAL Y COTIZACIÓN  ·  ES-CL", S["eyebrow"]))
    story.append(Paragraph("Bitácora Industrial", S["cover_title"]))
    story.append(Paragraph(
        "Plataforma web (y App Móvil PWA en Full Suite) para gestión operativa de <b>Condominios y Mercado Público</b>, "
        "inventario técnico por cliente, planificación mensual y diaria, facturación con <b>Corte Día 15</b>, "
        "control de créditos y cuotas en Finanzas e Inteligencia Artificial opcional.",
        ParagraphStyle("csub", fontName="SegoeUI", fontSize=9.4, leading=13.2, textColor=C_BODY),
    ))
    story.append(Spacer(1, 10))

    meta_w = [CONTENT_W * 0.19, CONTENT_W * 0.21, CONTENT_W * 0.20, CONTENT_W * 0.40]
    meta_tbl = Table(
        [[
            Paragraph(f"<font name='Consolas' size='6.6' color='{C_MUTED.hexval()}'>FOLIO</font><br/><font name='Consolas-Bold' size='8.4' color='{C_INK.hexval()}'>{FOLIO}</font>", ParagraphStyle("m1", leading=11.5)),
            Paragraph(f"<font name='Consolas' size='6.6' color='{C_MUTED.hexval()}'>EMISIÓN</font><br/><font name='SegoeUI-Bold' size='8.2' color='{C_INK.hexval()}'>{DATE_STR}</font>", ParagraphStyle("m2", leading=11.5)),
            Paragraph(f"<font name='Consolas' size='6.6' color='{C_MUTED.hexval()}'>VIGENCIA</font><br/><font name='SegoeUI-Bold' size='8.2' color='{C_INK.hexval()}'>{VALIDITY_STR}</font>", ParagraphStyle("m3", leading=11.5)),
            Paragraph(f"<font name='Consolas' size='6.6' color='{C_MUTED.hexval()}'>DEMO INTERACTIVA MVP</font><br/><font name='Consolas-Bold' size='7.2' color='{C_NAVY.hexval()}'><a href='{DEMO_URL}'>bitacora-industrial-demo.netlify.app</a></font>", ParagraphStyle("m4", leading=11.5)),
        ]],
        colWidths=meta_w,
    )
    meta_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_TINT),
        ("BOX", (0, 0), (-1, -1), 0.6, C_LINE),
        ("LINEBEFORE", (1, 0), (1, 0), 0.5, C_LINE),
        ("LINEBEFORE", (2, 0), (2, 0), 0.5, C_LINE),
        ("LINEBEFORE", (3, 0), (3, 0), 0.5, C_LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 6.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6.5),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(meta_tbl)
    story.append(Spacer(1, 11))

    story.append(Paragraph("Resumen ejecutivo", S["h2"]))
    story.append(Paragraph(
        "Esta propuesta consolida <b>todas las funcionalidades base de Bitácora Industrial</b> junto con "
        "los requerimientos levantados en reunión. La arquitectura es modular y escalable: puedes partir con el "
        "<b>Plan Base Operativo MVP ($800.000 CLP)</b> —con los 9 módulos operativos completos— y luego "
        "incorporar módulos extra individuales o pasar al <b>Modelo Full Suite + IA ($1.400.000 CLP)</b> "
        "pagando únicamente la diferencia, sin perder datos ni rehacer el sistema.",
        ParagraphStyle("lead1", fontName="SegoeUI", fontSize=8.3, leading=11.8, textColor=C_BODY),
    ))
    story.append(Spacer(1, 11))

    gap = 12.0
    card_w = (CONTENT_W - gap) / 2.0

    spec_base = dict(
        width=card_w,
        eyebrow="OPCIÓN 1",
        title="Plan Base Operativo MVP",
        subtitle="Operación completa lista para trabajar desde el día 1 con Condominios y Mercado Público.",
        price="$800.000",
        timeline="2 semanas",
        payment="<b>Pago 50% / 50%:</b> $400.000 inicio · $400.000 entrega",
        note="Upgrade posterior a Full Suite + IA: +$600.000",
        highlights=[
            "Los <b>9 módulos operativos completos</b> (detallados en páginas 2 y 3).",
            "<b>3 perfiles diferenciados:</b> Jefatura/Admin, Finanzas/Facturación y Técnicos.",
            "Versión web completa para técnicos, Corte Día 15, créditos/cuotas y bodega.",
            "Base de datos lista para sumar IA, OCR o Portal Cliente después.",
        ],
        accent=C_EMERALD,
        tint_bg=C_EMERALD_TINT,
        border_col=C_EMERALD_BORDER,
        pill_text="INICIO MVP",
    )

    spec_full = dict(
        width=card_w,
        eyebrow="OPCIÓN 2",
        title="Modelo Full Suite + IA",
        subtitle="Toda la operación Base MVP más App Móvil Terreno (PWA) y los 3 módulos extra de IA y Portal Cliente.",
        price="$1.400.000",
        timeline="1 mes (2 sem. Base + 2 sem. resto)",
        payment="<b>Pago 50% / 50%:</b> $700.000 inicio · $700.000 entrega",
        note="Ahorras $200.000 frente a los 3 extras por separado",
        highlights=[
            "<b>100% del Plan Base MVP + App Móvil Terreno (PWA)</b> dedicada para técnicos.",
            "<b>Extra 1 · Informes PDF con IA Iterativa</b> (fotos + ficha · API aparte).",
            "<b>Extra 2 · Escáner OCR IA de boletas/facturas</b> + Centinela de márgenes.",
            "<b>Extra 3 · Portal Cliente solo lectura</b> + Multi-Empresa (hasta 3 RUTs).",
        ],
        accent=C_TERRA,
        tint_bg=C_TERRA_TINT,
        border_col=C_TERRA_BORDER,
        pill_text="RECOMENDADA",
    )

    c_base = build_summary_plan_card(**spec_base)
    c_full = build_summary_plan_card(**spec_full)
    ha = c_base.wrap(card_w, 1000)[1]
    hb = c_full.wrap(card_w, 1000)[1]
    if ha < hb - 0.5:
        c_base = build_summary_plan_card(**spec_base, extra_spacer=(hb - ha))
    elif hb < ha - 0.5:
        c_full = build_summary_plan_card(**spec_full, extra_spacer=(ha - hb))

    pair = Table([[c_base, "", c_full]], colWidths=[card_w, gap, card_w])
    pair.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(pair)
    story.append(Spacer(1, 12))

    # 3 Pilares comerciales minimalistas
    p_gap = 10.0
    p_w = (CONTENT_W - 2 * p_gap) / 3.0

    def pillar(lbl: str, val: str, desc: str, accent: colors.Color) -> Table:
        t = Table(
            [
                [Paragraph(f"<font name='Consolas-Bold' size='6.6' color='{accent.hexval()}'>{lbl}</font>", ParagraphStyle("pl", leading=9))],
                [Paragraph(f"<font name='Consolas-Bold' size='12.5' color='{C_INK.hexval()}'>{val}</font>", ParagraphStyle("pv", leading=16))],
                [Paragraph(desc, ParagraphStyle("pd", fontName="SegoeUI", fontSize=7.4, leading=10.6, textColor=C_BODY))],
            ],
            colWidths=[p_w],
        )
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_TINT_SOFT),
            ("BOX", (0, 0), (-1, -1), 0.6, C_LINE),
            ("LINEABOVE", (0, 0), (-1, 0), 2.2, accent),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("TOPPADDING", (0, 0), (-1, 0), 8),
            ("TOPPADDING", (0, 1), (-1, 1), 2),
            ("TOPPADDING", (0, 2), (-1, 2), 2.5),
            ("BOTTOMPADDING", (0, 2), (-1, 2), 8.5),
        ]))
        return t

    story.append(Table(
        [[
            pillar("HOSTING Y BASE DE DATOS", "$0 / mes", "Netlify + Supabase (capa gratuita). Cuentas creadas directamente a nombre del cliente.", C_EMERALD),
            "",
            pillar("GARANTÍA Y SOPORTE", "6 meses $0", "Garantía técnica por 6 meses. Soporte opcional desde el mes 7: $45.000/mes.", C_NAVY),
            "",
            pillar("VALORES Y FORMA DE PAGO", "50% / 50%", "Valores finales en CLP (transferencia o boleta de honorarios). Inicio / entrega.", C_TERRA),
        ]],
        colWidths=[p_w, p_gap, p_w, p_gap, p_w],
        style=TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]),
    ))
    story.append(Spacer(1, 12))

    # Tabla de los 3 Perfiles de Usuario
    story.append(Paragraph("PERFILES DE USUARIO INCLUIDOS DESDE EL PLAN BASE MVP", S["eyebrow_navy"]))
    story.append(Paragraph("Tres espacios pensados para cada persona del equipo", S["h2"]))
    story.append(Spacer(1, 2))

    roles_data = [
        [
            Paragraph("PERFIL DE USUARIO", S["th_left"]),
            Paragraph("ACCESO Y RESPONSABILIDADES PRINCIPALES", S["th_left"]),
            Paragraph("PRIVACIDAD", S["th_center"]),
        ],
        [
            Paragraph("<b>1. Jefatura / Administración</b>", S["td_left"]),
            Paragraph(
                "Control integral: Condominios, licitaciones Mercado Público, planificación mensual/diaria, "
                "órdenes, inventario técnico, planes de trabajo, facturación, finanzas y supervisión general.",
                ParagraphStyle("rtd", fontName="SegoeUI", fontSize=7.4, leading=9.9, textColor=C_BODY),
            ),
            Paragraph("Acceso total", S["td_ok"]),
        ],
        [
            Paragraph("<b>2. Finanzas y Facturación</b><br/><font size='6.6' color='#71717A'>Secretaría / Control</font>", S["td_left"]),
            Paragraph(
                "Área enfocada al dinero: facturación diferenciada (preventivas y 8 estados de correctivas), "
                "nómina <b>Corte Día 15</b>, cobranza (Aging), <b>planillas de créditos y cuotas</b>, "
                "centros de costo y Estado de Resultados.",
                ParagraphStyle("rtd2", fontName="SegoeUI", fontSize=7.4, leading=9.9, textColor=C_BODY),
            ),
            Paragraph("Enfoque dinero", S["td_center"]),
        ],
        [
            Paragraph("<b>3. Técnicos</b><br/><font size='6.6' color='#71717A'>Pestañas dedicadas</font>", S["td_left"]),
            Paragraph(
                "Espacio propio en versión web: <b>Mis visitas y fichas</b>, <b>Planificar visitas</b>, "
                "<b>Inventario por cliente</b> (crear equipos e historial), <b>Mis compras y boletas</b> "
                "(contado o crédito en cuotas) y bodega/camioneta.",
                ParagraphStyle("rtd3", fontName="SegoeUI", fontSize=7.4, leading=9.9, textColor=C_BODY),
            ),
            Paragraph("Sin costos ni<br/>márgenes internos", S["td_terra"]),
        ],
    ]
    roles_tbl = Table(roles_data, colWidths=[CONTENT_W * 0.27, CONTENT_W * 0.55, CONTENT_W * 0.18])
    roles_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), C_TINT),
        ("BACKGROUND", (0, 1), (-1, 1), C_WHITE),
        ("BACKGROUND", (0, 2), (-1, 2), C_TINT_SOFT),
        ("BACKGROUND", (0, 3), (-1, 3), C_WHITE),
        ("BOX", (0, 0), (-1, -1), 0.7, C_LINE_STRONG),
        ("LINEBELOW", (0, 0), (-1, 0), 1.0, C_LINE_STRONG),
        ("INNERGRID", (0, 1), (-1, -1), 0.45, C_LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, 0), 5.5),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 5.5),
        ("TOPPADDING", (0, 1), (-1, -1), 5.5),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 5.5),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(roles_tbl)

    return story


# ---------------------------------------------------------------------------
# Página 2 — Desglose Completo Plan Base MVP · Parte 1 (Módulos 01 al 05)
# ---------------------------------------------------------------------------
def build_page_2() -> list:
    story = [PageBreak()]

    story.append(Paragraph("PLAN BASE OPERATIVO MVP ($800.000 CLP)  ·  DESGLOSE PARTE 1 DE 2", S["eyebrow_navy"]))
    story.append(Paragraph("Clientes, equipos, planificación y correctivas", S["h1"]))
    story.append(Paragraph(
        "Detalle completo de los primeros cinco módulos incluidos en el <b>Plan Base Operativo MVP</b>, "
        "combinando la base histórica de Bitácora Industrial con cada requerimiento definido en reunión.",
        S["lead"],
    ))
    story.append(Spacer(1, 14))

    story.append(build_module_block(
        "01",
        "Clientes diferenciados: Condominios y Mercado Público",
        "INCLUIDO EN BASE",
        [
            "<b>Condominios</b> (reemplaza la etiqueta «edificios»): administración de comunidad/cliente, comuna, "
            "condiciones contractuales (mensualidad neta, visitas al mes, bolsa de horas, vigencia) y acuerdos SLA (P1/P2).",
            "<b>Línea de tiempo / bitácora viva por cliente:</b> historial unificado de mantenciones preventivas, "
            "correctivas, equipos intervenidos, facturas emitidas y margen acumulado.",
            "<b>Clientes y postulaciones de Mercado Público:</b> ficha dedicada con ID de licitación, organismo mandante, "
            "estado de postulación, fecha, número de Orden de Compra (OC) y <b>monto de la oferta</b>.",
            "<b>Acceso directo y repositorio documental MP:</b> enlace clicable al portal oficial de Mercado Público "
            "y carga de documentos de la postulación (bases, oferta económica, anexos técnicos, OC y resoluciones).",
            "Filtros instantáneos por categoría (Todos / Condominios / Mercado Público) y búsqueda por nombre o ID de licitación.",
        ],
        accent=C_NAVY,
    ))
    story.append(Spacer(1, 12))

    story.append(build_module_block(
        "02",
        "Inventario Técnico Completo por Cliente",
        "INCLUIDO EN BASE",
        [
            "<b>Fichas técnicas detalladas y adaptables por tipo de equipo:</b> bombas hidráulicas, válvulas/líneas, "
            "tableros eléctricos, calderas/vapor, climatización y otros ítems.",
            "Campos específicos por categoría (potencia, caudal, altura, presión nominal, diámetro, tensión, corriente, "
            "N° de registro DS 10 / SEC, marca, modelo, número de serie y ubicación exacta).",
            "<b>Historial técnico de cambios y mantenciones:</b> trazabilidad cronológica de cada repuesto cambiado, "
            "reparación o intervención realizada sobre ese equipo específico.",
            "<b>Creación y actualización colaborativa:</b> habilitada para <b>técnicos en terreno, jefatura y administrador</b>, "
            "dejando registro de quién y con qué rol creó o modificó cada ficha.",
        ],
        accent=C_EMERALD,
    ))
    story.append(Spacer(1, 12))

    story.append(build_module_block(
        "03",
        "Planificación Preventiva Mensual, Diaria Modificable y Drag & Drop",
        "INCLUIDO EN BASE",
        [
            "<b>Calendario mensual ordenado:</b> vista clara de todo el mes con conteo diario de mantenciones preventivas "
            "y correctivas, y carga total de horas estimadas por jornada.",
            "<b>Planificación diaria fácilmente modificable:</b> al seleccionar un día se permite editar en línea y al instante "
            "la fecha, hora de inicio y técnico asignado, con acceso directo al plan de trabajo de la visita.",
            "<b>Agenda semanal Drag &amp; Drop con capacidad HH:</b> tablero semanal con columna «Sin programar» y barras "
            "visuales de carga horaria (40 h/semana) para balancear cuadrillas sin sobrecargar días.",
            "Filtros combinables por tipo de mantención (Todas / Preventivas / Correctivas) y por técnico asignado.",
        ],
        accent=C_NAVY,
    ))
    story.append(Spacer(1, 12))

    story.append(build_module_block(
        "04",
        "Planes de Trabajo Dinámicos por Mantención",
        "INCLUIDO EN BASE",
        [
            "<b>Pauta paso a paso específica por visita y cliente:</b> no obliga a usar siempre la misma lista; incluso en un "
            "mismo condominio cada mantención puede tener pasos distintos según la necesidad del día.",
            "<b>Anticipación por Jefatura:</b> oficina puede preparar y enviar la pauta antes de la jornada para que el "
            "técnico la reciba lista en su aplicación.",
            "<b>Autonomía del Técnico:</b> los técnicos pueden crear su propia pauta, agregar o marcar pasos completados "
            "durante la ejecución, quedando registrado el rol autor (Jefatura / Técnico / Admin).",
        ],
        accent=C_TERRA,
    ))
    story.append(Spacer(1, 12))

    story.append(build_module_block(
        "05",
        "Mantenciones Correctivas y Cotización desde Terreno",
        "INCLUIDO EN BASE",
        [
            "<b>Dos orígenes integrados:</b> solicitudes directas del cliente o <b>correctivas detectadas durante una "
            "mantención preventiva</b> (quedando trazablemente vinculadas a la visita preventiva de origen).",
            "<b>Cálculo rápido de cotización:</b> al detectar el hallazgo, el técnico o la jefatura asigna <b>horas hombre (HH) "
            "estimadas</b> y un listado dinámico de <b>materiales/repuestos a utilizar</b> (cantidad y costo referencial).",
            "<b>Generación inmediata del presupuesto:</b> la cotización neta + IVA se arma automáticamente a partir de las HH "
            "y materiales definidos, lista para revisión de oficina y aprobación del cliente.",
        ],
        accent=C_NAVY,
    ))

    return story


# ---------------------------------------------------------------------------
# Página 3 — Plan Base MVP · Parte 2 (Módulos 06 al 09) + Extras + Full Suite
# ---------------------------------------------------------------------------
def build_page_3() -> list:
    story = [PageBreak()]

    story.append(Paragraph("PLAN BASE OPERATIVO MVP ($800.000 CLP)  ·  DESGLOSE PARTE 2 DE 2", S["eyebrow_navy"]))
    story.append(Paragraph("Terreno, facturación Corte Día 15, créditos y bodega", S["h1"]))
    story.append(Paragraph(
        "Continuación del alcance incluido en el <b>Plan Base Operativo MVP</b> (módulos 06 al 09). "
        "En la página siguiente encontrarás los <b>3 módulos extra opcionales</b>, el <b>Modelo Full Suite + IA</b> "
        "y la estimación de retorno.",
        S["lead"],
    ))
    story.append(Spacer(1, 14))

    story.append(build_module_block(
        "06",
        "Ficha de Atención Técnica e Historial de Visitas (Versión Web)",
        "INCLUIDO EN BASE",
        [
            "<b>Operación 100% web para técnicos desde la Base:</b> registro y cierre de visitas desde navegador, "
            "pauta paso a paso editable, horas productivas/traslado y recepción/firma digital (la App Móvil PWA dedicada se incluye en Full Suite + IA).",
            "<b>Ficha de atención post-operación específica:</b> diagnóstico, trabajo realizado, observaciones, "
            "<b>parámetros técnicos medidos</b> (valor, unidad, rango esperado y estado OK/Alerta/Crítico), checklist y fotografías.",
            "<b>Historial completo de visitas e informe PDF:</b> buscador por cliente, OT, técnico o fecha, con vista de "
            "expediente e impresión/descarga de informe PDF <b>sin exponer costos internos</b>.",
        ],
        accent=C_NAVY,
    ))
    story.append(Spacer(1, 10))

    story.append(build_module_block(
        "07",
        "Facturación Diferenciada, Corte Día 15 y Cobranza (Aging)",
        "INCLUIDO EN BASE",
        [
            "<b>Preventivas ordenadas:</b> al terminar la visita pasan en flujo directo a estado listo para facturar.",
            "<b>Correctivas con control estricto de 8 estados:</b> <i>Detectada → Cotizada → Aprobada → En ejecución → "
            "Terminada → Pendiente facturar → Facturada → Pagada</i>, evitando cobros olvidados.",
            "<b>Bandeja Corte Día 15 para secretaría:</b> nómina mensual consolidada con marca «Entregada / Pendiente» "
            "y exportación CSV lista para entregar cada 15 de mes.",
            "<b>Cuentas por cobrar y Aging:</b> seguimiento de facturas de venta emitidas, registro de abonos parciales/totales "
            "y tramos de antigüedad (al día, 1–30, 31–60 y +60 días).",
        ],
        accent=C_EMERALD,
    ))
    story.append(Spacer(1, 10))

    story.append(build_module_block(
        "08",
        "Centro de Costos por Presupuesto + Planillas de Créditos y Cuotas",
        "INCLUIDO EN BASE",
        [
            "<b>Consolidación unitaria por OT / presupuesto:</b> cruza ingreso pactado vs. HH efectivas, facturas de compra, "
            "boletas de terreno y subcontratos para conocer el beneficio neto y margen real antes del cierre.",
            "<b>Registro de compras a contado y crédito por técnicos:</b> qué se compró, proveedor, folio, archivo de boleta "
            "adjunta, medio de crédito y número de cuotas.",
            "<b>Planillas de crédito en Finanzas:</b> selector de mes que separa claramente <b>comprado este mes</b> vs. "
            "<b>cuotas que vienen de meses anteriores</b>, saldo futuro y agrupaciones en vista <b>General</b>, "
            "<b>Por Cliente</b> y <b>Por Presupuesto / OT</b>, con control de cuota pagada/pendiente y exportación CSV.",
            "<b>Estado de Resultados mensual y exportación contador:</b> gastos fijos, resultado operacional y CSV/Excel limpio.",
        ],
        accent=C_NAVY,
    ))
    story.append(Spacer(1, 10))

    story.append(build_module_block(
        "09",
        "Bodega Central, Camionetas, Alertas Stock y 3 Perfiles con Privacidad",
        "INCLUIDO EN BASE",
        [
            "<b>Inventario de repuestos por bodega y vehículo técnico:</b> control de existencias, SKU, valorización "
            "(visible solo para Jefatura/Finanzas) y alerta automática de stock mínimo para reposición.",
            "<b>Dashboards ejecutivos y financieros:</b> KPIs de operación, avance de visitas, cumplimiento y evolución mensual.",
            "<b>Seguridad y vistas separadas por rol:</b> pestañas exclusivas para <b>Técnicos</b> (sin costos ni márgenes), "
            "<b>Finanzas/Facturación</b> (dinero, Corte 15 y créditos) y <b>Jefatura/Admin</b> (control total).",
        ],
        accent=C_TERRA,
    ))
    story.append(Spacer(1, 14))
    story.append(Table(
        [[Paragraph(
            "<b>Base tecnológica lista para escalar:</b> Todos los módulos anteriores comparten una única base de datos "
            "PostgreSQL en Supabase preparada para activar cualquiera de los módulos extra o el Modelo Full Suite + IA "
            "sin perder historial ni rehacer pantallas.",
            ParagraphStyle("p3note", fontName="SegoeUI", fontSize=7.9, leading=11.4, textColor=C_BODY),
        )]],
        colWidths=[CONTENT_W],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_TINT),
            ("LINEBEFORE", (0, 0), (0, -1), 2.6, C_NAVY),
            ("BOX", (0, 0), (-1, -1), 0.6, C_LINE),
            ("LEFTPADDING", (0, 0), (-1, -1), 12),
            ("RIGHTPADDING", (0, 0), (-1, -1), 12),
            ("TOPPADDING", (0, 0), (-1, -1), 9),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ]),
    ))

    # --- PÁGINA 4: Módulos Extra Opcionales + Pack Full Suite + IA + Retorno ---
    story.append(PageBreak())
    story.append(Paragraph("ESCALABILIDAD MODULAR  ·  OPCIONALES SOBRE PLAN BASE MVP", S["eyebrow"]))
    story.append(Paragraph("Módulos Extra y Modelo Full Suite + IA", S["h1"]))
    story.append(Paragraph(
        "Puedes partir con el <b>Plan Base Operativo MVP ($800.000 CLP)</b> e ir activando estos módulos extra "
        "de manera individual, o elegir directamente el <b>Pack Modelo Full Suite + IA ($1.400.000 CLP)</b> "
        "ahorrando $200.000 CLP.",
        S["lead"],
    ))
    story.append(Spacer(1, 14))

    def addon_row(code: str, title: str, price: str, desc: str, accent: colors.Color) -> Table:
        inner_w = CONTENT_W - 24.0
        t = Table(
            [[
                Paragraph(
                    f"<font name='Consolas-Bold' size='7.0' color='{accent.hexval()}'>{code}</font>  "
                    f"<font name='Georgia-Bold' size='9.8' color='{C_INK.hexval()}'>{title}</font><br/>"
                    f"<font name='SegoeUI' size='7.9' color='{C_BODY.hexval()}'>{desc}</font>",
                    ParagraphStyle("ar1", leading=11.4),
                ),
                Paragraph(
                    f"<font name='Consolas-Bold' size='10.2' color='{accent.hexval()}'>{price}</font><br/>"
                    f"<font name='SegoeUI' size='6.9' color='{C_MUTED.hexval()}'>opcional individual</font>",
                    ParagraphStyle("ar2", alignment=TA_RIGHT, leading=11.2),
                ),
            ]],
            colWidths=[inner_w * 0.77, inner_w * 0.23],
        )
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
            ("BOX", (0, 0), (-1, -1), 0.6, C_LINE),
            ("LINEBEFORE", (0, 0), (0, -1), 2.6, accent),
            ("LEFTPADDING", (0, 0), (-1, -1), 12),
            ("RIGHTPADDING", (0, 0), (-1, -1), 12),
            ("TOPPADDING", (0, 0), (-1, -1), 7.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7.5),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        return t

    story.append(addon_row(
        "EXTRA 1",
        "Informes PDF para Clientes con IA Iterativa (API)",
        "+$350.000",
        "Integración vía API de IA (p. ej. Gemini) que toma fotografías, ficha de atención técnica y cotización asociada "
        "para redactar un borrador profesional e iterar mediante instrucciones (v1 → v2 → v3) hasta exportar un reporte PDF "
        "listo para enviar al cliente (sin costos internos).",
        C_TERRA,
    ))
    story.append(Spacer(1, 6))
    story.append(addon_row(
        "EXTRA 2",
        "Escáner OCR IA de Boletas/Facturas + Centinela de Márgenes",
        "+$250.000",
        "Digitalización automática desde foto o PDF extrayendo RUT, folio, ítems, neto, IVA y total imputados directo "
        "al centro de costos / OT. Incluye alertas tempranas cuando una intervención se desvía del presupuesto y adicional sugerido.",
        C_NAVY,
    ))
    story.append(Spacer(1, 6))
    story.append(addon_row(
        "EXTRA 3",
        "Portal Cliente (solo lectura) + Multi-Empresa / Holding",
        "+$200.000",
        "Portal web de solo lectura para administradores de condominios y mandantes (visitas, pautas, informes PDF e ingreso "
        "de solicitudes, sin costos internos) más soporte hasta 3 empresas aisladas por RUT con Vista Consolidada Holding.",
        C_EMERALD,
    ))
    story.append(Spacer(1, 8))

    # Callout Pack Full Suite + IA (fondo terracota muy suave, SIN negro)
    pack_tbl = Table(
        [[Paragraph(
            f"<font name='Georgia-Bold' size='9.8' color='{C_INK.hexval()}'>Pack Modelo Full Suite + IA — "
            f"<font name='Consolas-Bold' color='{C_TERRA.hexval()}'>$1.400.000 CLP</font></font><br/>"
            f"<font name='SegoeUI' size='8.0' color='{C_BODY.hexval()}'>"
            "Contratando los 3 módulos extra por separado el total sería $1.600.000 CLP ($800.000 Base + $800.000 Extras). "
            "Con el <b>Modelo Full Suite + IA</b> obtienes el 100% de la plataforma —<b>más la App Móvil Terreno (PWA) dedicada para teléfono</b>— "
            "con un <b>ahorro directo de $200.000 CLP</b> (upgrade único desde Base MVP: <b>+$600.000 CLP</b>).</font>",
            ParagraphStyle("pk", leading=12.0),
        )]],
        colWidths=[CONTENT_W],
    )
    pack_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_TERRA_TINT),
        ("BOX", (0, 0), (-1, -1), 0.9, C_TERRA_BORDER),
        ("LINEBEFORE", (0, 0), (0, -1), 3.0, C_TERRA),
        ("LEFTPADDING", (0, 0), (-1, -1), 13),
        ("RIGHTPADDING", (0, 0), (-1, -1), 13),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
    ]))
    story.append(pack_tbl)
    story.append(Spacer(1, 18))

    r_inner = CONTENT_W - 28.0
    roi_hdr = Paragraph(
        f"<font name='Consolas-Bold' size='7.0' color='{C_NAVY.hexval()}'>ESTIMACIÓN DE RETORNO  ·  UPGRADE A FULL SUITE + IA (+$600.000 CLP)</font><br/>"
        f"<font name='Georgia-Bold' size='12.5' color='{C_INK.hexval()}'>¿En cuánto tiempo se paga el salto a Full Suite + IA?</font><br/>"
        f"<font name='SegoeUI' size='8.0' color='{C_BODY.hexval()}'>Escenario referencial conservador para 40 mantenciones/mes, 25 informes a clientes y 55 boletas/facturas.</font>",
        ParagraphStyle("rh", leading=13.5),
    )

    roi_cols = Table(
        [[
            Paragraph(
                f"<font name='Consolas-Bold' size='6.8' color='{C_MUTED.hexval()}'>INFORMES IA + OCR BOLETAS</font><br/>"
                f"<font name='Consolas-Bold' size='14.0' color='{C_NAVY.hexval()}'>~$240.000/mes</font><br/>"
                f"<font name='SegoeUI' size='7.4' color='{C_BODY.hexval()}'>Horas administrativas ahorradas redactando informes y digitando documentos.</font>",
                ParagraphStyle("rc1", leading=12.2),
            ),
            Paragraph(
                f"<font name='Consolas-Bold' size='6.8' color='{C_MUTED.hexval()}'>MARGEN Y ADICIONALES</font><br/>"
                f"<font name='Consolas-Bold' size='14.0' color='{C_EMERALD.hexval()}'>~$310.000/mes</font><br/>"
                f"<font name='SegoeUI' size='7.4' color='{C_BODY.hexval()}'>Correctivas cotizadas a tiempo y alertas tempranas de desvío presupuestario.</font>",
                ParagraphStyle("rc2", leading=12.2),
            ),
            Table(
                [[Paragraph(
                    f"<font name='Consolas-Bold' size='6.8' color='{C_TERRA.hexval()}'>IMPACTO MENSUAL ESTIMADO</font><br/>"
                    f"<font name='Consolas-Bold' size='15.5' color='{C_INK.hexval()}'>~$550.000/mes</font><br/>"
                    f"<font name='SegoeUI-Bold' size='7.7' color='{C_EMERALD.hexval()}'>Payback del upgrade: ~1,1 meses</font>",
                    ParagraphStyle("rc3", leading=13.0),
                )]],
                colWidths=[r_inner * 0.36],
                style=TableStyle([
                    ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
                    ("BOX", (0, 0), (-1, -1), 0.9, C_TERRA_BORDER),
                    ("LEFTPADDING", (0, 0), (-1, -1), 10),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                    ("TOPPADDING", (0, 0), (-1, -1), 8),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ]),
            ),
        ]],
        colWidths=[r_inner * 0.31, r_inner * 0.31, r_inner * 0.38],
        style=TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (1, 0), 10),
            ("RIGHTPADDING", (2, 0), (2, 0), 0),
        ]),
    )

    roi_box = Table([[roi_hdr], [Spacer(1, 10)], [roi_cols]], colWidths=[CONTENT_W])
    roi_box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_TINT),
        ("BOX", (0, 0), (-1, -1), 0.7, C_LINE_STRONG),
        ("LINEABOVE", (0, 0), (-1, 0), 2.5, C_NAVY),
        ("LEFTPADDING", (0, 0), (-1, -1), 14),
        ("RIGHTPADDING", (0, 0), (-1, -1), 14),
        ("TOPPADDING", (0, 0), (-1, 0), 12),
        ("BOTTOMPADDING", (0, -1), (-1, -1), 13),
    ]))
    story.append(KeepTogether([roi_box]))
    story.append(Spacer(1, 9))
    story.append(Paragraph(
        "<b>* Gastos de API de Inteligencia Artificial aparte:</b> los módulos con IA (Extra 1, Extra 2 y Full Suite + IA) "
        "incluyen la integración completa; el consumo de la API externa (p. ej. Gemini) va aparte y se paga directamente "
        "al proveedor con llave propia del cliente según uso real.",
        ParagraphStyle("disc", fontName="SegoeUI-Italic", fontSize=7.3, leading=10.4, textColor=C_MUTED),
    ))

    return story


def build_page_4() -> list:
    story = [PageBreak()]

    story.append(Paragraph("ALCANCE COMPARATIVO  ·  MÓDULO A MÓDULO", S["eyebrow_navy"]))
    story.append(Paragraph("Matriz comparativa completa", S["h1"]))
    story.append(Paragraph(
        "Resumen visual de todas las funcionalidades incluidas en el <b>Plan Base Operativo MVP</b> "
        "y en el <b>Modelo Full Suite + IA</b>, incluyendo los módulos históricos de Bitácora Industrial "
        "y los nuevos requerimientos levantados.",
        S["lead"],
    ))
    story.append(Spacer(1, 14))

    def ok(txt="Incluido"):
        return Paragraph(txt, S["td_ok"])

    def tr(txt="Incluido"):
        return Paragraph(txt, S["td_terra"])

    def opt(txt):
        return Paragraph(txt, S["td_muted"])

    col_w = [CONTENT_W * 0.56, CONTENT_W * 0.22, CONTENT_W * 0.22]
    data = [
        [
            Paragraph("MÓDULO / FUNCIONALIDAD", S["th_left"]),
            Paragraph("PLAN BASE MVP<br/><font size='6.9' color='#157347'>$800.000 CLP</font>", S["th_center"]),
            Paragraph("FULL SUITE + IA<br/><font size='6.9' color='#B4532A'>$1.400.000 CLP</font>", S["th_center"]),
        ],
        [Paragraph("<b>01 · Condominios</b> (contratos, SLA y bitácora viva)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>01 · Mercado Público</b> (ID licitación, oferta, OC, link y docs)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>02 · Inventario técnico cliente</b> (bombas, válvulas, tableros, historial)", S["td_left"]), ok("Téc./Jef./Admin."), tr("Téc./Jef./Admin.")],
        [Paragraph("<b>03 · Planificación preventiva</b> mensual y diaria modificable", S["td_left"]), ok(), tr()],
        [Paragraph("<b>03 · Agenda semanal Drag &amp; Drop</b> con capacidad HH", S["td_left"]), ok(), tr()],
        [Paragraph("<b>04 · Planes de trabajo dinámicos</b> paso a paso por visita", S["td_left"]), ok("Jefatura / Técnico"), tr("Jefatura / Técnico")],
        [Paragraph("<b>05 · Correctivas</b> (cliente o desde preventiva) + cotización HH/mat.", S["td_left"]), ok(), tr()],
        [Paragraph("<b>06 · Ficha de atención técnica</b> (parámetros, fotos y firma)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>06 · Historial de visitas</b> e informe PDF (sin costos internos)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>07 · Facturación diferenciada</b> (prev. directa / 8 estados corr.)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>07 · Corte Día 15</b> (nómina secretaría + exportación CSV)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>07 · Cobranza y Aging</b> (al día, 1–30, 31–60, +60 d y abonos)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>08 · Centro de costos / consolidación por OT</b> (beneficio neto)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>08 · Compras a crédito y cuotas</b> (mes actual vs. anteriores)", S["td_left"]), ok("Gral./Cliente/OT"), tr("Gral./Cliente/OT")],
        [Paragraph("<b>08 · Estado de Resultados mensual</b> y CSV contador", S["td_left"]), ok(), tr()],
        [Paragraph("<b>09 · Bodega central y camionetas</b> (alertas stock mínimo)", S["td_left"]), ok(), tr()],
        [Paragraph("<b>09 · 3 perfiles con privacidad</b> (Jefatura, Finanzas y Técnicos)", S["td_left"]), ok("Pestañas por rol"), tr("Pestañas por rol")],
        [Paragraph("<b>App Móvil Terreno (PWA)</b> dedicada para teléfono", S["td_left"]), opt("Solo versión web"), tr("Incluida (PWA)")],
        [Paragraph("<b>Extra 1 · Informes PDF con IA Iterativa</b> (fotos + ficha + cotiz.)", S["td_left"]), opt("Opcional +$350k"), tr("Incluido")],
        [Paragraph("<b>Extra 2 · Escáner OCR IA</b> de boletas/facturas a OT", S["td_left"]), opt("Opcional +$250k*"), tr("Incluido")],
        [Paragraph("<b>Extra 2 · Centinela IA</b> de desviación de presupuesto y margen", S["td_left"]), opt("*En Extra 2"), tr("Incluido")],
        [Paragraph("<b>Extra 3 · Portal Cliente</b> solo lectura (sin costos internos)", S["td_left"]), opt("Opcional +$200k*"), tr("Incluido")],
        [Paragraph("<b>Extra 3 · Multi-Empresa / Holding</b> (hasta 3 RUTs + RLS)", S["td_left"]), opt("*En Extra 3"), tr("Incluido")],
        [Paragraph("Hosting Netlify + BD Supabase ($0/mes) · Garantía 6 meses", S["td_left"]), ok("Incluido $0"), tr("Incluido $0")],
        [Paragraph("Soporte opcional desde el mes 7 (post-garantía)", S["td_left"]), Paragraph("$45.000 / mes", S["td_center"]), Paragraph("$45.000 / mes", S["td_terra"])],
    ]

    matrix = Table(data, colWidths=col_w, repeatRows=1)
    cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), C_TINT),
        ("BOX", (0, 0), (-1, -1), 0.75, C_LINE_STRONG),
        ("LINEBELOW", (0, 0), (-1, 0), 1.0, C_LINE_STRONG),
        ("INNERGRID", (0, 1), (-1, -1), 0.4, C_LINE),
        ("LINEABOVE", (0, 18), (-1, 18), 0.9, C_TERRA_BORDER),
        ("LINEABOVE", (0, 24), (-1, 24), 0.9, C_LINE_STRONG),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, 0), 7.5),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 7.5),
        ("TOPPADDING", (0, 1), (-1, -1), 4.6),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 4.6),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]
    for r in range(1, len(data)):
        cmds.append(("BACKGROUND", (0, r), (1, r), C_WHITE if r % 2 == 1 else C_TINT_SOFT))
        cmds.append(("BACKGROUND", (2, r), (2, r), C_TERRA_TINT if r >= 18 and r <= 23 else (C_WHITE if r % 2 == 1 else C_TINT_SOFT)))
    matrix.setStyle(TableStyle(cmds))
    story.append(matrix)
    story.append(Spacer(1, 12))
    story.append(Paragraph(
        "Nota: Cada módulo numerado (01 al 09) está completamente desglosado en las páginas 2 y 3. "
        "Los módulos Extra 1, 2 y 3 pueden agregarse de forma individual en cualquier momento sobre el Plan Base MVP "
        "o contratarse en pack con el Modelo Full Suite + IA. <b>En los módulos con IA (Extra 1, Extra 2 y Full Suite + IA), "
        "los gastos de consumo de la API externa son aparte y se pagan directamente al proveedor según uso real.</b>",
        ParagraphStyle("m4note", fontName="SegoeUI-Italic", fontSize=7.4, leading=10.6, textColor=C_MUTED),
    ))

    return story


# ---------------------------------------------------------------------------
# Página 5 — Condiciones Comerciales, Calendario de Pagos y Aceptación
# ---------------------------------------------------------------------------
def build_page_5() -> list:
    story = [PageBreak()]

    story.append(Paragraph("CONDICIONES COMERCIALES  ·  CIERRE Y FIRMA", S["eyebrow_navy"]))
    story.append(Paragraph("Condiciones claras, sin costos ocultos", S["h1"]))
    story.append(Paragraph(
        "Resumen de infraestructura incluida, garantía, soporte opcional post-garantía, calendario de pagos "
        "50% / 50% y espacio de aceptación formal.",
        S["lead"],
    ))
    story.append(Spacer(1, 10))

    g_gap = 10.0
    g_w = (CONTENT_W - g_gap) / 2.0

    def term_card(num: str, title: str, badge: str, text: str, accent: colors.Color) -> Table:
        hdr = Table(
            [[
                Paragraph(
                    f"<font name='Consolas-Bold' color='{accent.hexval()}'>{num}</font>  <b>{title}</b>",
                    ParagraphStyle("tct", fontName="SegoeUI-Bold", fontSize=8.3, leading=10.4, textColor=C_INK),
                ),
                Paragraph(
                    badge,
                    ParagraphStyle("tcb", fontName="Consolas-Bold", fontSize=6.4, leading=8.2, textColor=accent, alignment=TA_RIGHT),
                ),
            ]],
            colWidths=[(g_w - 20) * 0.70, (g_w - 20) * 0.30],
            style=TableStyle([
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]),
        )
        t = Table(
            [[hdr], [Spacer(1, 1.5)], [Paragraph(text, ParagraphStyle("tcbdy", fontName="SegoeUI", fontSize=7.0, leading=9.3, textColor=C_BODY))]],
            colWidths=[g_w],
        )
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
            ("BOX", (0, 0), (-1, -1), 0.7, C_LINE),
            ("LINEABOVE", (0, 0), (-1, 0), 2.2, accent),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, 0), 6.0),
            ("BOTTOMPADDING", (0, -1), (-1, -1), 6.0),
        ]))
        return t

    story.append(Table(
        [
            [
                term_card(
                    "01", "Hosting y Base de Datos", "$0 / MES",
                    "Publicación online incluida en <b>Netlify</b> con base de datos PostgreSQL en <b>Supabase</b> "
                    "(capa gratuita), disponible 24/7 desde navegador web. Las cuentas quedan creadas a nombre del cliente.",
                    C_EMERALD,
                ),
                "",
                term_card(
                    "02", "Garantía de 6 Meses", "INCLUIDA $0",
                    "Desde la entrega en producción cuentas con <b>6 meses de garantía sin costo</b> cubriendo "
                    "corrección de errores, estabilidad y acompañamiento técnico sobre los módulos entregados.",
                    C_NAVY,
                ),
            ],
            [Spacer(1, 7), "", Spacer(1, 7)],
            [
                term_card(
                    "03", "Soporte Opcional (Mes 7+)", "$45.000/MES",
                    "Finalizada la garantía puedes activar de forma opcional soporte continuo con tarifa plana de "
                    "<b>$45.000/mes</b> para cualquiera de los planes (atención prioritaria, monitoreo y ajustes menores).",
                    C_TERRA,
                ),
                "",
                term_card(
                    "04", "Upgrade Modular", "SOLO DIF.",
                    "Parte con <b>Plan Base MVP ($800.000)</b> y suma extras cuando los necesites "
                    "(<b>+$350k / +$250k / +$200k</b>) o da el salto completo a <b>Full Suite + IA (+$600.000)</b> "
                    "conservando el 100% de tus datos.",
                    C_MUTED,
                ),
            ],
        ],
        colWidths=[g_w, g_gap, g_w],
        style=TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]),
    ))
    story.append(Spacer(1, 11))

    story.append(Paragraph("Resumen de inversión y calendario de pagos (50% / 50%)", S["h2"]))
    story.append(Spacer(1, 3))

    p_cols = [CONTENT_W * 0.31, CONTENT_W * 0.14, CONTENT_W * 0.14, CONTENT_W * 0.14, CONTENT_W * 0.12, CONTENT_W * 0.15]
    pay_data = [
        [
            Paragraph("OPCIÓN / MÓDULO", S["th_left"]),
            Paragraph("TOTAL FINAL", S["th_right"]),
            Paragraph("50% INICIO", S["th_right"]),
            Paragraph("50% ENTREGA", S["th_right"]),
            Paragraph("PLAZO", S["th_center"]),
            Paragraph("SOPORTE M7+", S["th_right"]),
        ],
        [
            Paragraph("<b>Plan 1 · Base Operativo MVP</b><br/><font size='6.8' color='#71717A'>9 módulos web + 3 perfiles</font>", S["td_left"]),
            Paragraph(f"<font color='{C_EMERALD.hexval()}'>$800.000</font>", S["td_mono_bold"]),
            Paragraph("$400.000", S["td_mono"]),
            Paragraph("$400.000", S["td_mono"]),
            Paragraph("2 sem.", S["td_ok"]),
            Paragraph("$45.000/mes", S["td_mono"]),
        ],
        [
            Paragraph("<b>Plan 2 · Full Suite + IA</b><br/><font size='6.8' color='#B4532A'>Recomendada · +App PWA · Ahorro $200k</font>", S["td_left"]),
            Paragraph(f"<font color='{C_TERRA.hexval()}'>$1.400.000</font>", S["td_mono_bold"]),
            Paragraph("$700.000", S["td_mono_bold"]),
            Paragraph("$700.000", S["td_mono_bold"]),
            Paragraph("1 mes<br/><font size='6.3' color='#71717A'>2 + 2 sem.</font>", S["td_terra"]),
            Paragraph("$45.000/mes", S["td_mono"]),
        ],
        [
            Paragraph("Extra 1 · Informes PDF IA Iterativa", S["td_left"]),
            Paragraph("+$350.000", S["td_mono"]),
            Paragraph("$175.000", S["td_mono"]),
            Paragraph("$175.000", S["td_mono"]),
            Paragraph("1 sem.", S["td_center"]),
            Paragraph("En plan", S["td_center"]),
        ],
        [
            Paragraph("Extra 2 · OCR IA + Centinela Márgenes", S["td_left"]),
            Paragraph("+$250.000", S["td_mono"]),
            Paragraph("$125.000", S["td_mono"]),
            Paragraph("$125.000", S["td_mono"]),
            Paragraph("3–5 días", S["td_center"]),
            Paragraph("En plan", S["td_center"]),
        ],
        [
            Paragraph("Extra 3 · Portal Cliente + Multi-Emp.", S["td_left"]),
            Paragraph("+$200.000", S["td_mono"]),
            Paragraph("$100.000", S["td_mono"]),
            Paragraph("$100.000", S["td_mono"]),
            Paragraph("3–5 días", S["td_center"]),
            Paragraph("En plan", S["td_center"]),
        ],
    ]
    pay_tbl = Table(pay_data, colWidths=p_cols)
    pay_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), C_TINT),
        ("BACKGROUND", (0, 1), (-1, 1), C_EMERALD_TINT),
        ("BACKGROUND", (0, 2), (-1, 2), C_TERRA_TINT),
        ("BACKGROUND", (0, 3), (-1, 3), C_WHITE),
        ("BACKGROUND", (0, 4), (-1, 4), C_TINT_SOFT),
        ("BACKGROUND", (0, 5), (-1, 5), C_WHITE),
        ("BOX", (0, 0), (-1, -1), 0.75, C_LINE_STRONG),
        ("LINEBELOW", (0, 0), (-1, 0), 1.0, C_LINE_STRONG),
        ("INNERGRID", (0, 1), (-1, -1), 0.45, C_LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 7.5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7.5),
        ("TOPPADDING", (0, 0), (-1, 0), 4.5),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 4.5),
        ("TOPPADDING", (0, 1), (-1, -1), 3.6),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 3.6),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(pay_tbl)
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        "Todos los montos son valores finales en pesos chilenos (CLP), pagaderos vía transferencia bancaria o boleta de honorarios. "
        "El 50% de inicio habilita el kick-off y la configuración online; el 50% restante se paga contra entrega operativa. "
        f"Vigencia: {VALIDITY_STR}. En módulos con IA, los gastos de consumo de la API externa son aparte (pago directo al proveedor según uso).",
        ParagraphStyle("notes5", fontName="SegoeUI", fontSize=6.8, leading=9.3, textColor=C_MUTED),
    ))
    story.append(Spacer(1, 8))

    # 3 Pasos de inicio
    s_gap = 10.0
    s_w = (CONTENT_W - 2 * s_gap) / 3.0

    def step_box(num: str, title: str, desc: str) -> Table:
        t = Table(
            [
                [Paragraph(f"<font name='Consolas-Bold' size='6.8' color='{C_TERRA.hexval()}'>PASO {num}</font>", ParagraphStyle("sn", leading=9))],
                [Paragraph(title, ParagraphStyle("st", fontName="SegoeUI-Bold", fontSize=8.6, leading=11.0, textColor=C_INK))],
                [Paragraph(desc, ParagraphStyle("sd", fontName="SegoeUI", fontSize=7.4, leading=10.4, textColor=C_BODY))],
            ],
            colWidths=[s_w],
        )
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), C_TINT_SOFT),
            ("BOX", (0, 0), (-1, -1), 0.6, C_LINE),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("TOPPADDING", (0, 0), (-1, 0), 5.5),
            ("TOPPADDING", (0, 1), (-1, 1), 1.5),
            ("TOPPADDING", (0, 2), (-1, 2), 1.5),
            ("BOTTOMPADDING", (0, 2), (-1, 2), 6.0),
        ]))
        return t

    story.append(Paragraph("Cómo comenzamos", S["h2"]))
    story.append(Spacer(1, 4))
    story.append(Table(
        [[
            step_box("01", "Aprobación y adelanto", "Elección de plan, firma de esta propuesta y transferencia del 50% inicial."),
            "",
            step_box("02", "Configuración y carga", "Despliegue en Netlify + Supabase, alta de Condominios, MP, equipos y usuarios."),
            "",
            step_box("03", "Entrega y garantía", "Capacitación a los 3 perfiles, pago del 50% final e inicio de 6 meses de garantía."),
        ]],
        colWidths=[s_w, s_gap, s_w, s_gap, s_w],
        style=TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]),
    ))
    story.append(Spacer(1, 12))

    # Aceptación Formal Minimalista (encabezado gris muy claro, SIN negro)
    def checkbox_opt(label: str, color_hex: str, bold: bool = False, w_lbl: float = 200.0) -> Table:
        box = Table([[""]], colWidths=[10.0], rowHeights=[10.0])
        box.setStyle(TableStyle([
            ("BOX", (0, 0), (-1, -1), 1.0, colors.HexColor(color_hex)),
            ("BACKGROUND", (0, 0), (-1, -1), C_WHITE),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
        wrap = Table(
            [[box, Paragraph(label, ParagraphStyle("cbl", fontName="SegoeUI-Bold" if bold else "SegoeUI", fontSize=7.8, leading=10.0, textColor=colors.HexColor(color_hex)))]],
            colWidths=[16.0, w_lbl],
            style=TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]),
        )
        return wrap

    cb_inner = CONTENT_W - 28.0
    cb_grid = Table(
        [
            [
                checkbox_opt("Plan 1 · Base Operativo MVP ($800.000)", "#157347", True, cb_inner * 0.45),
                checkbox_opt("Plan 2 · Modelo Full Suite + IA ($1.400.000)", "#B4532A", True, cb_inner * 0.45),
            ],
            [
                checkbox_opt("+ Extra 1: Informes PDF IA (+$350.000)", "#3F3F46", False, cb_inner * 0.45),
                checkbox_opt("+ Extra 2: OCR + Centinela (+$250.000)", "#3F3F46", False, cb_inner * 0.45),
            ],
            [
                checkbox_opt("+ Extra 3: Portal + Multi-Emp. (+$200.000)", "#3F3F46", False, cb_inner * 0.45),
                Paragraph("", S["body_sm"]),
            ],
        ],
        colWidths=[cb_inner * 0.50, cb_inner * 0.50],
        style=TableStyle([
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 2.2),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2.2),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]),
    )

    fields_tbl = Table(
        [
            [Paragraph("RAZÓN SOCIAL CLIENTE", S["sig_lbl"]), Paragraph("RUT EMPRESA", S["sig_lbl"]), Paragraph("FECHA APROBACIÓN", S["sig_lbl"])],
            [Paragraph("&nbsp;", S["body"]), Paragraph("&nbsp;", S["body"]), Paragraph("&nbsp;", S["body"])],
        ],
        colWidths=[cb_inner * 0.50, cb_inner * 0.26, cb_inner * 0.24],
        style=TableStyle([
            ("LINEBELOW", (0, 1), (0, 1), 0.7, C_LINE_STRONG),
            ("LINEBELOW", (1, 1), (1, 1), 0.7, C_LINE_STRONG),
            ("LINEBELOW", (2, 1), (2, 1), 0.7, C_LINE_STRONG),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (1, -1), 14),
            ("RIGHTPADDING", (2, 0), (2, -1), 0),
            ("TOPPADDING", (0, 0), (-1, 0), 6),
            ("BOTTOMPADDING", (0, 1), (-1, 1), 6),
        ]),
    )

    sigs_tbl = Table(
        [
            [Spacer(1, 20), "", Spacer(1, 20)],
            [
                Paragraph(
                    f"<b>Firma y Timbre Cliente</b><br/><font color='{C_MUTED.hexval()}' size='7.0'>Nombre / Cargo Representante Legal</font>",
                    ParagraphStyle("sc", fontName="SegoeUI", fontSize=7.8, leading=11.0, textColor=C_INK, alignment=TA_CENTER),
                ),
                "",
                Paragraph(
                    f"<b>Firma Proveedor</b><br/><font color='{C_MUTED.hexval()}' size='7.0'>Bitácora Industrial · Desarrollo de Software</font>",
                    ParagraphStyle("sp", fontName="SegoeUI", fontSize=7.8, leading=11.0, textColor=C_INK, alignment=TA_CENTER),
                ),
            ],
        ],
        colWidths=[cb_inner * 0.44, cb_inner * 0.12, cb_inner * 0.44],
        style=TableStyle([
            ("LINEABOVE", (0, 1), (0, 1), 0.8, C_INK),
            ("LINEABOVE", (2, 1), (2, 1), 0.8, C_INK),
            ("TOPPADDING", (0, 1), (-1, 1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ]),
    )

    accept_card = Table(
        [
            [Paragraph(f"ACEPTACIÓN FORMAL DE PROPUESTA  ·  {FOLIO}", ParagraphStyle("ach", fontName="Consolas-Bold", fontSize=7.4, leading=9.5, textColor=C_NAVY))],
            [cb_grid],
            [fields_tbl],
            [sigs_tbl],
        ],
        colWidths=[CONTENT_W],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), C_TINT),
            ("BACKGROUND", (0, 1), (-1, -1), C_WHITE),
            ("BOX", (0, 0), (-1, -1), 0.8, C_LINE_STRONG),
            ("LINEBELOW", (0, 0), (-1, 0), 0.8, C_LINE_STRONG),
            ("LINEBELOW", (0, 1), (-1, 1), 0.5, C_LINE),
            ("LEFTPADDING", (0, 0), (-1, -1), 14),
            ("RIGHTPADDING", (0, 0), (-1, -1), 14),
            ("TOPPADDING", (0, 0), (-1, 0), 5.5),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 5.5),
            ("TOPPADDING", (0, 1), (-1, 1), 6.0),
            ("BOTTOMPADDING", (0, 1), (-1, 1), 6.0),
            ("TOPPADDING", (0, 2), (-1, 2), 4.0),
            ("BOTTOMPADDING", (0, 2), (-1, 2), 3.0),
            ("TOPPADDING", (0, 3), (-1, 3), 2.5),
            ("BOTTOMPADDING", (0, 3), (-1, 3), 8.0),
        ]),
    )
    story.append(KeepTogether([accept_card]))

    return story


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main():
    doc = BaseDocTemplate(
        str(OUT_ROOT_PDF),
        pagesize=A4,
        title=f"Cotización Comercial — Bitácora Industrial ({FOLIO})",
        author="Bitácora Industrial",
        subject="Propuesta minimalista completa: Plan Base Operativo MVP ($800.000) y Modelo Full Suite + IA ($1.400.000)",
    )

    frame_main = Frame(
        MARGIN_X,
        48.0,
        CONTENT_W,
        PAGE_H - 54.0 - 48.0,
        leftPadding=0,
        rightPadding=0,
        topPadding=0,
        bottomPadding=0,
        id="main_frame",
    )
    frame_cover = Frame(
        MARGIN_X,
        48.0,
        CONTENT_W,
        PAGE_H - 42.0 - 48.0,
        leftPadding=0,
        rightPadding=0,
        topPadding=0,
        bottomPadding=0,
        id="cover_frame",
    )

    doc.addPageTemplates([
        PageTemplate(id="Cover", frames=[frame_cover]),
        PageTemplate(id="Inner", frames=[frame_main]),
    ])

    story = []
    story.extend(build_page_1())
    from reportlab.platypus import NextPageTemplate
    story.insert(0, NextPageTemplate("Inner"))
    story.extend(build_page_2())
    story.extend(build_page_3())
    story.extend(build_page_4())
    story.extend(build_page_5())

    doc.build(story, canvasmaker=NumberedCanvas)

    OUT_PUBLIC_PDF.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(OUT_ROOT_PDF, OUT_PUBLIC_PDF)

    print(f"PDF generado correctamente: {OUT_ROOT_PDF} ({OUT_ROOT_PDF.stat().st_size:,} bytes)")
    print(f"Copia publicada en web/public: {OUT_PUBLIC_PDF} ({OUT_PUBLIC_PDF.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
