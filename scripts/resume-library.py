"""Build the public catalogue, thumbnails, Pages distribution and release packs."""
import argparse, hashlib, json, re, shutil, subprocess, zipfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "downloads"
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
ROLES = {
    "SDE 2": ("SDE II", "Distributed systems and Java services"),
    "FTE 2": ("Full-stack engineering", "Java, React and AWS"),
    "FDE": ("Forward deployed engineering", "Customer-facing systems and delivery"),
    "SDE AI": ("Applied AI engineering", "AI features and backend services"),
    "GenAI LLM": ("Generative AI and LLMs", "Model integration and AWS Bedrock"),
    "MTS": ("Member of Technical Staff", "Systems, correctness and AI infrastructure"),
    "KaTeX Pro": ("KaTeX Pro", "Classic black-and-white full-stack edition")
}
GROUPS = ["Engineering", "Role editions", "Peepul", "Design archive", "Earlier editions"]


def classify(path):
    stem = path.stem
    if stem.startswith("Prakhar-Tech-"):
        return 0, stem.lower(), "Software engineering", ("Referral résumé" if "2p" in stem else "Extended technical CV")
    for key, (name, desc) in ROLES.items():
        if stem.startswith("Prakhar — " + key):
            return 1, key.lower().replace(" ", "-") + "-" + stem[-7] + "p", name, desc
    if "Peepul" in stem:
        length = stem[-2:] if stem.startswith("Prakhar-") else "1p"
        return 2, "peepul-" + length, "Peepul", {"1p":"Original digital literacy draft","2p":"Education and technology referral","3p":"Extended project portfolio"}[length]
    if path.parent.name == "resumes-v2":
        return 3, "design-" + stem[7:9], stem.split(" — ")[1], "Visual collection"
    if stem in ("Prakhar Shekhar Parthasarthi Resume", "Prakhar Shekhar Parthasarthi Resume - v3"):
        return 4, "original-v3" if stem.endswith("v3") else "original", "Engineering v3" if stem.endswith("v3") else "Original résumé", "Previous general edition"
    raise ValueError(path)


def describe(path):
    group, slug, title, desc = classify(path)
    info = subprocess.check_output(["pdfinfo", path], text=True)
    pages = int(re.search(r"^Pages:\s+(\d+)", info, re.M)[1])
    if slug.endswith("p") and not slug.endswith(f"{pages}p"):
        raise ValueError(f"Wrong length for {path}")
    source = path.relative_to(ROOT).as_posix()
    html = path.with_suffix(".html")
    if not html.is_file():
        raise FileNotFoundError(html)
    cover = WEB / "covers" / slug
    subprocess.run(["pdftoppm", "-f","1","-l","1","-singlefile","-scale-to","950" if group==0 else "560","-jpeg","-jpegopt","quality=86,optimize=y",path,cover],check=True)
    return dict(id=slug, group=GROUPS[group], title=title, desc=desc, pages=pages,
                size=round(path.stat().st_size/1024), pdf="../"+quote(source),
                html=quote(html.relative_to(ROOT).as_posix()), sha256=hashlib.sha256(path.read_bytes()).hexdigest())


def build(out):
    sources = sorted(ROOT.glob("*.pdf")) + sorted((ROOT/"resumes-v2").glob("*.pdf"))
    (WEB/"covers").mkdir(exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        entries = list(pool.map(describe, sources))
    pairs = sorted(zip(entries,sources), key=lambda x:(GROUPS.index(x[0]["group"]),x[0]["id"]))
    assert len(set(e["id"] for e in entries)) == len(entries)
    (WEB/"catalog.js").write_text("const library = " + json.dumps(dict(version=VERSION,groups=GROUPS,items=[e for e,_ in pairs]),ensure_ascii=False,indent=2)+";\n")
    if out is None:
        return
    if out.exists():
        raise FileExistsError("Use a fresh output directory")
    site, assets = out/"site", out/"release"
    assets.mkdir(parents=True)
    shutil.copytree(WEB,site/"downloads")
    shutil.copyfile(ROOT/"index.html",site/"index.html")
    (site/".nojekyll").touch()
    for e,path in pairs:
        target = site/path.relative_to(ROOT)
        target.parent.mkdir(exist_ok=True)
        shutil.copyfile(path,target)
        if e["group"] in (GROUPS[0], GROUPS[2]):
            shutil.copyfile(path,assets/(path.name if e["pages"]>1 else "Prakhar-Peepul-1p.pdf"))
    for name,groups in [("Engineering",[0]),("Roles",[1]),("Peepul",[2]),("Designs",[3]),("Complete",range(5))]:
        with zipfile.ZipFile(assets/f"Prakhar-{name}.zip","w",zipfile.ZIP_DEFLATED) as z:
            for e,path in pairs:
                if GROUPS.index(e["group"]) in groups:
                    z.write(path,e["group"]+"/"+path.name)
    # The download page serves the packs itself, so they always match the PDFs beside them.
    packs = site/"downloads"/"packs"
    packs.mkdir()
    for archive in assets.glob("*.zip"):
        shutil.copyfile(archive, packs/archive.name)
    (assets/"SHA256SUMS.txt").write_text("".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in sorted(assets.iterdir())))


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path)
    build(parser.parse_args().output)
