"""Export both reviewed HTML editions. Run with uv run --with pypdf python scripts/export-peepul.py."""
import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from pypdf import PdfReader, PdfWriter

ROOT = Path(__file__).resolve().parents[1]


def export(count):
    html = ROOT / f"Prakhar-Peepul-{count}p.html"
    with TemporaryDirectory() as temp:
        raw = Path(temp) / "chrome.pdf"
        subprocess.run(["node", "scripts/build-pdf.mjs", str(html), str(raw)], cwd=ROOT, check=True)
        writer = PdfWriter(clone_from=raw)
        if len(writer.pages) != count:
            raise ValueError(f"{html.name} overflowed or lost a page")
        for page in writer.pages:
            page.mediabox.upper_right = (210 * 72 / 25.4, 297 * 72 / 25.4)
            page.cropbox = page.mediabox
        out = Path(temp) / "ready.pdf"
        writer.write(out)
        pdf = PdfReader(out)
        targets = set()
        for i, page in enumerate(pdf.pages, 1):
            if f"{i} of {count}" not in page.extract_text():
                raise ValueError(f"Missing page number on page {i}")
            for annotation in page.get("/Annots", []):
                targets.add(annotation.get_object()["/A"]["/URI"])
        expected = set(re.findall(r'href="([^"]+)"', html.read_text()))
        if not expected or targets != expected:
            raise ValueError(f"Link mismatch: {expected ^ targets}")
        html.with_suffix(".pdf").write_bytes(out.read_bytes())
        print(f"{count} A4 pages with {len(targets)} distinct targets")


if __name__ == "__main__":
    for length in (2, 3):
        export(length)
