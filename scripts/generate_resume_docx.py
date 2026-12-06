"""Build public/resume.docx from src/app/resume/resume.json."""
import json
from pathlib import Path

import docx
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.shared import Mm, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "src/app/resume/resume.json").read_text(encoding="utf-8"))
ACCENT = RGBColor(0x1F, 0x4E, 0x79)
INK = RGBColor(0x14, 0x20, 0x2E)
BODY = RGBColor(0x2B, 0x36, 0x43)

doc = docx.Document()
page = doc.sections[0]
page.page_width, page.page_height = Mm(210), Mm(297)
page.top_margin = page.bottom_margin = Mm(11)
page.left_margin = page.right_margin = Mm(15)
for name in ("Normal", "List Bullet"):
    style = doc.styles[name]
    style.font.name, style.font.size = "Calibri", Pt(10)
    style.font.color.rgb = BODY
    style.paragraph_format.space_after = Pt(0)


def line(text="", size=None, bold=False, color=None, before=0, style=None):
    p = doc.add_paragraph(style=style)
    p.paragraph_format.space_before = Pt(before)
    run = p.add_run(text)
    run.bold = bold
    if size:
        run.font.size = Pt(size)
    if color:
        run.font.color.rgb = color
    return p


def heading(text):
    line(text, size=12, bold=True, color=ACCENT, before=10).runs[0].font.name = "Georgia"


def item(entry):
    p = line(entry["name"], bold=True, color=INK, before=5)
    if entry.get("note"):
        note = entry["note"]
        p.add_run(f"   {note[0].upper()}{note[1:]}")
    if entry.get("date"):
        p.paragraph_format.tab_stops.add_tab_stop(Mm(180), WD_TAB_ALIGNMENT.RIGHT)
        p.add_run(f"\t{entry['date']}")
    for point in entry.get("points", []):
        line(point, style="List Bullet")


line(data["name"], size=26, bold=True, color=INK).runs[0].font.name = "Georgia"
line(data["headline"], size=11, color=ACCENT)
line("  |  ".join(c["text"] for c in data["contact"]), size=8.5)
line(data["intro"], before=6)
for section in data["sections"]:
    heading(section["title"])
    for entry in section["entries"]:
        item(entry)
heading("Skills")
for label, items in data["skills"]:
    p = line(f"{label}: ", bold=True)
    p.add_run(items)
heading("Education")
item(data["education"])
heading("Awards and certificates")
for award in data["awards"]:
    line(award, style="List Bullet")

doc.save(ROOT / "public/resume.docx")
print("wrote public/resume.docx")
