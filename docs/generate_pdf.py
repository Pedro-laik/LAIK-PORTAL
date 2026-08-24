"""
Generates ARCHITECTURE.pdf from ARCHITECTURE.md using ReportLab.
"""
import re
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor, black, white
from reportlab.lib.units import mm, cm
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle,
    HRFlowable, KeepTogether, Preformatted
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# Paths
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MD_PATH = os.path.join(SCRIPT_DIR, "ARCHITECTURE.md")
PDF_PATH = os.path.join(SCRIPT_DIR, "ARCHITECTURE.pdf")

# Colors
KENLO_BLUE = HexColor("#298ee6")
DARK_TEXT = HexColor("#1a1a1a")
GRAY_TEXT = HexColor("#595959")
LIGHT_BG = HexColor("#f5f7fa")
CODE_BG = HexColor("#f1f2f6")
TABLE_HEADER_BG = HexColor("#298ee6")
TABLE_ALT_BG = HexColor("#f5f7fa")
BORDER_COLOR = HexColor("#d8d8d8")

def get_styles():
    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        'DocTitle', parent=styles['Title'],
        fontSize=28, leading=34, textColor=KENLO_BLUE,
        spaceAfter=6, alignment=TA_LEFT,
    ))
    styles.add(ParagraphStyle(
        'DocSubtitle', parent=styles['Normal'],
        fontSize=11, leading=14, textColor=GRAY_TEXT,
        spaceAfter=20, alignment=TA_LEFT, fontName='Helvetica-Oblique',
    ))
    styles.add(ParagraphStyle(
        'H1', parent=styles['Heading1'],
        fontSize=20, leading=26, textColor=DARK_TEXT,
        spaceBefore=24, spaceAfter=10, fontName='Helvetica-Bold',
    ))
    styles.add(ParagraphStyle(
        'H2', parent=styles['Heading2'],
        fontSize=16, leading=20, textColor=KENLO_BLUE,
        spaceBefore=18, spaceAfter=8, fontName='Helvetica-Bold',
    ))
    styles.add(ParagraphStyle(
        'H3', parent=styles['Heading3'],
        fontSize=13, leading=17, textColor=DARK_TEXT,
        spaceBefore=14, spaceAfter=6, fontName='Helvetica-Bold',
    ))
    styles.add(ParagraphStyle(
        'H4', parent=styles['Heading4'],
        fontSize=11, leading=14, textColor=GRAY_TEXT,
        spaceBefore=10, spaceAfter=4, fontName='Helvetica-BoldOblique',
    ))
    styles.add(ParagraphStyle(
        'Body', parent=styles['Normal'],
        fontSize=10, leading=14, textColor=DARK_TEXT,
        spaceAfter=6, alignment=TA_JUSTIFY,
    ))
    styles.add(ParagraphStyle(
        'BulletItem', parent=styles['Normal'],
        fontSize=10, leading=14, textColor=DARK_TEXT,
        leftIndent=20, spaceAfter=3, bulletIndent=8,
    ))
    styles.add(ParagraphStyle(
        'CodeBlock', parent=styles['Code'],
        fontSize=8, leading=10, textColor=DARK_TEXT,
        backColor=CODE_BG, leftIndent=10, rightIndent=10,
        spaceBefore=4, spaceAfter=8, fontName='Courier',
    ))
    styles.add(ParagraphStyle(
        'InlineCode', parent=styles['Normal'],
        fontSize=9, fontName='Courier', textColor=DARK_TEXT,
        backColor=CODE_BG,
    ))
    styles.add(ParagraphStyle(
        'TableHeader', parent=styles['Normal'],
        fontSize=9, leading=12, textColor=white,
        fontName='Helvetica-Bold', alignment=TA_CENTER,
    ))
    styles.add(ParagraphStyle(
        'TableCell', parent=styles['Normal'],
        fontSize=8.5, leading=11, textColor=DARK_TEXT,
    ))
    styles.add(ParagraphStyle(
        'BlockQuote', parent=styles['Normal'],
        fontSize=10, leading=14, textColor=GRAY_TEXT,
        leftIndent=20, fontName='Helvetica-Oblique',
        spaceBefore=6, spaceAfter=6,
    ))
    return styles

def escape_xml(text):
    """Escape XML special characters for ReportLab Paragraphs."""
    text = text.replace("&", "&amp;")
    text = text.replace("<", "&lt;")
    text = text.replace(">", "&gt;")
    return text

def format_inline(text):
    """Convert markdown inline formatting to ReportLab XML."""
    # Bold + italic
    text = re.sub(r'\*\*\*(.+?)\*\*\*', r'<b><i>\1</i></b>', text)
    # Bold
    text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)
    # Italic
    text = re.sub(r'\*(.+?)\*', r'<i>\1</i>', text)
    # Inline code - escape contents
    def code_replace(m):
        content = m.group(1)
        return f'<font face="Courier" size="9" backColor="#f1f2f6">{content}</font>'
    text = re.sub(r'`([^`]+)`', code_replace, text)
    # Links
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'<u>\1</u>', text)
    return text

def parse_markdown(md_text, styles):
    """Parse markdown text into ReportLab flowables."""
    story = []
    lines = md_text.split('\n')
    i = 0
    in_code_block = False
    code_lines = []
    in_table = False
    table_rows = []

    while i < len(lines):
        line = lines[i]

        # Code blocks
        if line.strip().startswith('```'):
            if in_code_block:
                # End code block
                code_text = '\n'.join(code_lines)
                if code_text.strip():
                    story.append(Preformatted(code_text, styles['CodeBlock']))
                code_lines = []
                in_code_block = False
            else:
                # Start code block
                in_code_block = True
            i += 1
            continue

        if in_code_block:
            code_lines.append(line)
            i += 1
            continue

        # Table detection
        if '|' in line and not line.strip().startswith('```'):
            cells = [c.strip() for c in line.split('|')]
            cells = [c for c in cells if c]  # Remove empty

            # Skip separator rows
            if cells and all(re.match(r'^[-:]+$', c) for c in cells):
                i += 1
                continue

            if cells:
                if not in_table:
                    in_table = True
                    table_rows = []
                table_rows.append(cells)
                i += 1
                continue
        else:
            if in_table and table_rows:
                # Render table
                story.append(build_table(table_rows, styles))
                story.append(Spacer(1, 6))
                table_rows = []
                in_table = False

        # Horizontal rule
        if line.strip() in ('---', '***', '___'):
            story.append(Spacer(1, 4))
            story.append(HRFlowable(width="100%", thickness=1, color=BORDER_COLOR))
            story.append(Spacer(1, 4))
            i += 1
            continue

        # Headers
        if line.startswith('# '):
            text = format_inline(line[2:].strip())
            story.append(Paragraph(text, styles['DocTitle']))
            i += 1
            continue
        if line.startswith('## '):
            text = format_inline(line[3:].strip())
            story.append(Spacer(1, 10))
            story.append(HRFlowable(width="100%", thickness=2, color=KENLO_BLUE))
            story.append(Paragraph(text, styles['H1']))
            i += 1
            continue
        if line.startswith('### '):
            text = format_inline(line[4:].strip())
            story.append(Paragraph(text, styles['H2']))
            i += 1
            continue
        if line.startswith('#### '):
            text = format_inline(line[5:].strip())
            story.append(Paragraph(text, styles['H3']))
            i += 1
            continue
        if line.startswith('##### '):
            text = format_inline(line[6:].strip())
            story.append(Paragraph(text, styles['H4']))
            i += 1
            continue

        # Block quote
        if line.startswith('> '):
            text = format_inline(line[2:].strip())
            story.append(Paragraph(text, styles['BlockQuote']))
            i += 1
            continue

        # Bullet points
        if re.match(r'^[\s]*[-*+]\s', line):
            indent_level = len(line) - len(line.lstrip())
            text = re.sub(r'^[\s]*[-*+]\s', '', line)
            text = format_inline(text.strip())
            bullet_char = chr(8226)  # bullet
            style = ParagraphStyle(
                f'bullet_{indent_level}', parent=styles['BulletItem'],
                leftIndent=20 + indent_level * 10,
                bulletIndent=8 + indent_level * 10,
            )
            story.append(Paragraph(f'{bullet_char} {text}', style))
            i += 1
            continue

        # Numbered lists
        if re.match(r'^[\s]*\d+\.\s', line):
            match = re.match(r'^[\s]*(\d+)\.\s(.*)', line)
            if match:
                num = match.group(1)
                text = format_inline(match.group(2).strip())
                story.append(Paragraph(f'{num}. {text}', styles['BulletItem']))
            i += 1
            continue

        # Empty lines
        if not line.strip():
            story.append(Spacer(1, 4))
            i += 1
            continue

        # Normal paragraph
        text = format_inline(line.strip())
        if text:
            story.append(Paragraph(text, styles['Body']))

        i += 1

    # Flush remaining table
    if in_table and table_rows:
        story.append(build_table(table_rows, styles))

    # Flush remaining code
    if code_lines:
        code_text = '\n'.join(code_lines)
        if code_text.strip():
            story.append(Preformatted(code_text, styles['CodeBlock']))

    return story

def build_table(rows, styles):
    """Build a ReportLab Table from parsed markdown table rows."""
    if not rows:
        return Spacer(1, 1)

    # Determine column count
    max_cols = max(len(r) for r in rows)

    # Normalize rows to same column count
    normalized = []
    for row in rows:
        while len(row) < max_cols:
            row.append('')
        normalized.append(row)

    # Build table data with Paragraphs
    table_data = []
    for row_idx, row in enumerate(normalized):
        table_row = []
        for cell in row:
            cell_text = format_inline(cell)
            if row_idx == 0:
                table_row.append(Paragraph(cell_text, styles['TableHeader']))
            else:
                table_row.append(Paragraph(cell_text, styles['TableCell']))
        table_data.append(table_row)

    if not table_data:
        return Spacer(1, 1)

    # Calculate column widths
    available_width = A4[0] - 40 * mm
    col_width = available_width / max_cols
    col_widths = [col_width] * max_cols

    table = Table(table_data, colWidths=col_widths, repeatRows=1)

    # Style
    style_commands = [
        ('BACKGROUND', (0, 0), (-1, 0), TABLE_HEADER_BG),
        ('TEXTCOLOR', (0, 0), (-1, 0), white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('FONTSIZE', (0, 1), (-1, -1), 8.5),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('ALIGN', (0, 1), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]

    # Alternate row colors
    for row_idx in range(1, len(table_data)):
        if row_idx % 2 == 0:
            style_commands.append(('BACKGROUND', (0, row_idx), (-1, row_idx), TABLE_ALT_BG))

    table.setStyle(TableStyle(style_commands))
    return table

def add_header_footer(canvas, doc):
    """Add header and footer to each page."""
    canvas.saveState()

    # Footer
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(GRAY_TEXT)
    canvas.drawString(20 * mm, 12 * mm, "Kenlo Portal - Documentacao Tecnica")
    canvas.drawRightString(A4[0] - 20 * mm, 12 * mm, f"Pagina {doc.page}")

    # Footer line
    canvas.setStrokeColor(BORDER_COLOR)
    canvas.setLineWidth(0.5)
    canvas.line(20 * mm, 16 * mm, A4[0] - 20 * mm, 16 * mm)

    canvas.restoreState()

def main():
    # Read markdown
    with open(MD_PATH, 'r', encoding='utf-8') as f:
        md_text = f.read()

    styles = get_styles()

    # Create PDF
    doc = SimpleDocTemplate(
        PDF_PATH,
        pagesize=A4,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=25 * mm,
        title="Kenlo Portal - Documentacao Tecnica",
        author="Kenlo",
        subject="Arquitetura e referencia tecnica do Kenlo Portal",
    )

    # Build story
    story = parse_markdown(md_text, styles)

    # Build PDF
    doc.build(story, onFirstPage=add_header_footer, onLaterPages=add_header_footer)
    print(f"PDF generated: {PDF_PATH}")

if __name__ == '__main__':
    main()
