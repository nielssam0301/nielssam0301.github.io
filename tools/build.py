"""Erzeugt data/playlists.js und die Kurzadressen vinyl/<nr>/ aus tools/vinyls.json + tools/raw/*.txt"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
vinyls = json.loads((root / "tools/vinyls.json").read_text(encoding="utf-8"))
out = []
def load(raw):
    f = root / f"tools/raw/{raw}.txt"
    songs = []
    for line in (f.read_text(encoding="utf-8").splitlines() if f.exists() else []):
        if not line.strip():
            continue
        titel, _, kuenstler = line.rpartition("|")
        songs.append({"titel": titel, "kuenstler": kuenstler.replace(" – Thema", "")})
    return songs

def yt(i):
    return f"https://music.youtube.com/playlist?list={i}" if i else ""

for v in vinyls:
    songs = load(f"{v.get('raw', v['nr']):02d}")
    out.append({
        "id": str(v["nr"]), "name": v["name"], "untertitel": v.get("genre") or f"Vinyl Nr. {v['nr']}",
        "beschreibung": v.get("beschreibung", ""), "farbe": v["farbe"], "cover": v.get("cover", ""),
        "spotify": v.get("spotify", ""),
        "etikett": v.get("etikett", ""),
        "youtube": yt(v.get("yt", "")),
        "songs": songs,
    })
    if "seiten" in v:
        out[-1]["seiten"] = [{"name": s["name"], "farbe": s.get("farbe", v["farbe"]), "beschreibung": s.get("beschreibung", ""),
                              "spotify": s.get("spotify", ""), "youtube": yt(s.get("yt", "")), "songs": load(s["raw"])}
                             for s in v["seiten"]]
    d = root / "vinyl" / str(v["nr"])
    d.mkdir(parents=True, exist_ok=True)
    html = (root / "playlist.html").read_text(encoding="utf-8")
    html = html.replace('href="assets/', 'href="../../assets/').replace('src="assets/', 'src="../../assets/') \
               .replace('src="data/', 'src="../../data/').replace('href="index.html"', 'href="../../index.html"') \
               .replace("<body>", f'<body data-id="{v["nr"]}">', 1)
    (d / "index.html").write_text(html, encoding="utf-8")
header = (root / "tools/header.txt").read_text(encoding="utf-8")
(root / "data/playlists.js").write_text(header + "window.PLAYLISTS = " + json.dumps(out, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
print("ok", [(p["id"], len(p["songs"]), [len(s["songs"]) for s in p.get("seiten", [])]) for p in out])

# Cache-Busting: hängt ?v=<Prüfsumme> an CSS/JS, damit Änderungen sofort ankommen
import hashlib, re
files = ["assets/app.js", "assets/style.css", "data/playlists.js"]
ver = hashlib.md5(b"".join((root / f).read_bytes() for f in files)).hexdigest()[:8]
pat = re.compile(r'((?:\.\./\.\./)?(?:assets/app\.js|assets/style\.css|data/playlists\.js))(\?v=\w+)?"')
for page in [root / "index.html", root / "playlist.html", *sorted((root / "vinyl").glob("*/index.html"))]:
    page.write_text(pat.sub(rf'\1?v={ver}"', page.read_text(encoding="utf-8")), encoding="utf-8")
print("Version", ver)
