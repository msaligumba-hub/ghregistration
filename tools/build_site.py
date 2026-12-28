"""Builds the website (GitHub Pages) from the Apps Script pages in src/.

  src/App.html  -> _site/index.html       (staff 201 app)
  src/Form.html -> _site/registration/index.html  (membership form; also /form for old links)

The pages are the same files Apps Script serves; this only swaps the
server-side settings tag for a call to the Apps Script API (site/api.js).
Run: python3 tools/build_site.py
"""
import json
import pathlib
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
cfg = json.loads((ROOT / "site" / "config.json").read_text(encoding="utf-8"))
api_js = (ROOT / "site" / "api.js").read_text(encoding="utf-8")

TAG = "<?!= boot ?>"
shim = ("<script>window.__API_URL = " + json.dumps(cfg["apiUrl"]) + ";</script>\n"
        "<script>\n" + api_js + "</script>\n")


def build(src_name, out_path, title):
    html = (ROOT / "src" / src_name).read_text(encoding="utf-8")
    if html.count(TAG) != 1:
        raise SystemExit(f"{src_name}: expected exactly one {TAG}")
    html = html.replace(TAG, "await window.__bootPromise")
    html = html.replace('<base target="_top">\n', "")
    html = html.replace("<head>\n", "<head>\n<title>" + title + "</title>\n" + shim, 1)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")
    print("built", out_path.relative_to(ROOT))


if OUT.exists():
    shutil.rmtree(OUT)
build("App.html", OUT / "index.html", "201 Files | Greater Heights Church")
build("Form.html", OUT / "form" / "index.html", "Membership Form | Greater Heights Church")
build("Form.html", OUT / "registration" / "index.html", "Membership Form | Greater Heights Church")
(OUT / "CNAME").write_text(cfg["domain"] + "\n", encoding="utf-8")
(OUT / ".nojekyll").write_text("", encoding="utf-8")
print("done")
