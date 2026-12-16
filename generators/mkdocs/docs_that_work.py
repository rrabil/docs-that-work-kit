"""
Docs That Work: the agent-readiness layer for an MkDocs sample.

This is the MkDocs twin of the Docusaurus plugin in
template/plugins/docs-that-work/index.js. It is an MkDocs hook file:
copy it into the sample as hooks/docs_that_work.py and add this to
mkdocs.yml:

    hooks:
      - hooks/docs_that_work.py

It runs inside every `mkdocs build`, so its output can never go stale.
During the build it:

  1. Adds three pointers to each HTML page, so an agent that lands on
     any page finds the Markdown: a <link rel="alternate"> tag, a head
     comment, and a visually hidden directive right after <body>.
  2. Publishes each page's Markdown source as a twin at <page>/index.md.
     The twin keeps its YAML front matter, gets an llms.txt directive
     line after the front matter, and has its links rewritten to
     absolute URLs: page links go to the other page's twin, and links
     to images or other files go to the published file.
  3. Writes llms.txt: a short header, agent instructions, the
     `top_pages` from sample.meta.yml first, then every other page.
  4. Moves the heading permalink symbol into CSS, so the HTML text of
     each heading matches the twin.
  5. Adds the pointers and a list of the top pages to 404.html, so a
     wrong guess still leads somewhere.
  6. Writes a robots.txt that allows all agents and names the sitemap,
     unless the sample has its own docs/robots.txt.
  7. Optional: adds the kit's "Use with AI" menu to each page. Turn it
     on in mkdocs.yml with `extra: {use_with_ai: true}`, or give a list
     of option IDs. It needs use-with-ai.js and use-with-ai.css next to
     this file (copy them from the kit's menu/ folder).

Needs: MkDocs 1.4 or later, `site_url` set, and `use_directory_urls`
left on (the default). sample.meta.yml must sit next to mkdocs.yml.

The kit's checks verify this output independently. They never import
this file, so a bug here cannot hide itself.
"""

from __future__ import annotations

import html as html_lib
import logging
import posixpath
import re
import shutil
from pathlib import Path
from urllib.parse import urlsplit

import yaml
from mkdocs.exceptions import PluginError

log = logging.getLogger("mkdocs.hooks.docs_that_work")

HTML_DIRECTIVE_MARKER = "data-llms-txt-directive"
HEAD_COMMENT_START = "<!-- llms-txt-directive:"
TOP_PAGES_MARKER = "data-dtw-top-pages"

# Clip-style hiding: invisible to people, still in the raw HTML agents read.
VISUALLY_HIDDEN = (
    "position:absolute;width:1px;height:1px;padding:0;margin:-1px;"
    "overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0"
)

FRONT_MATTER = re.compile(r"^---\r?\n[\s\S]*?\r?\n---\r?\n?")
FENCE = re.compile(r"^\s*(`{3,}|~{3,})")
INLINE_CODE = re.compile(r"(`[^`]*`)")
LINK = re.compile(r'\]\(([^)\s]+)((?:\s+"[^"]*")?)\)')
SCHEME = re.compile(r"^[a-z][a-z0-9+.-]*:", re.I)
HAS_EXTENSION = re.compile(r"\.[a-z0-9]+$", re.I)

# The toc extension's `permalink` option puts a pilcrow inside each
# heading. Tools that compare a page's HTML text with its Markdown
# twin (afdocs markdown-content-parity) count it as a difference on
# every heading. Move the symbol from the HTML text into CSS, so people
# still see it and text extraction does not.
HEADERLINK = re.compile(r'(<a class="headerlink"[^>]*>)(?:&para;|¶|#)(</a>)')
HEADERLINK_STYLE = '<style>.headerlink:empty::after{content:"\\00B6"}</style>'

# "Use with AI" menu (kit menu/ folder). The option IDs must match
# use-with-ai.js.
MENU_FILES = ("use-with-ai.js", "use-with-ai.css")
MENU_OPTIONS = ("copy-markdown", "view-markdown", "view-llms-txt", "open-chatgpt", "open-claude")
MENU_MARKER = "data-use-with-ai"
# Put the menu at the right of the page title. Material's "edit" icon
# floats right too; the menu sits to its left.
MENU_STYLE = (
    "<style>.uwa-mkdocs{float:right;margin:.3rem 0 .5rem 1rem}"
    "@media screen and (max-width:44.9844em){.uwa-mkdocs{float:none;display:block;margin:0 0 .8rem}}</style>"
)
# Material's instant navigation swaps pages without a page load.
MENU_REMOUNT = "<script>window.document$&&document$.subscribe(function(){window.UseWithAI&&UseWithAI.mountAll()})</script>"

# Build state, reset at the start of each build (mkdocs serve rebuilds).
_state: dict = {}


def on_config(config, **kwargs):
    site_url = config.get("site_url")
    if not site_url:
        raise PluginError("docs_that_work: set site_url in mkdocs.yml. Twins and llms.txt need absolute URLs.")
    if not config.get("use_directory_urls", True):
        raise PluginError("docs_that_work: use_directory_urls must stay true, so each page has a folder for its twin.")
    meta_file = Path(config.config_file_path).parent / "sample.meta.yml"
    if not meta_file.is_file():
        raise PluginError(f"docs_that_work: no sample.meta.yml next to mkdocs.yml ({meta_file}).")
    meta = yaml.safe_load(meta_file.read_text(encoding="utf-8")) or {}
    root = site_url if site_url.endswith("/") else site_url + "/"
    _state.clear()
    _state.update(meta=meta, root=root, llms=root + "llms.txt", pages=[], docs_dir=config["docs_dir"])
    _state["menu"] = _menu_settings(config)
    return config


def _menu_settings(config) -> dict | None:
    """Read `extra.use_with_ai` from mkdocs.yml. Return None when it is off."""
    value = (config.get("extra") or {}).get("use_with_ai")
    if not value:
        return None
    if value is True:
        options = list(MENU_OPTIONS)
    elif isinstance(value, list):
        options = [str(v) for v in value]
    elif isinstance(value, dict) and value.get("options"):
        options = [str(v) for v in value["options"]]
    elif isinstance(value, dict):
        options = list(MENU_OPTIONS)
    else:
        raise PluginError("docs_that_work: extra.use_with_ai must be true or a list of option IDs.")
    unknown = [o for o in options if o not in MENU_OPTIONS]
    if unknown:
        raise PluginError(f"docs_that_work: unknown use_with_ai option(s): {', '.join(unknown)}. Use: {', '.join(MENU_OPTIONS)}.")
    # A sample keeps the files next to its copy of the hook. Inside the
    # kit, they are in menu/.
    here = Path(__file__).parent
    for folder in (here, here.parent.parent / "menu"):
        if all((folder / f).is_file() for f in MENU_FILES):
            break
    else:
        raise PluginError(
            f"docs_that_work: use_with_ai is on, but {' and '.join(MENU_FILES)} are not next to the hook in {here}. "
            "Copy them from the kit's menu/ folder."
        )
    base = urlsplit(_state["root"]).path  # "/" or "/base/"
    return {"options": options, "src": folder, "assets": f"{base}assets/use-with-ai/"}


def _add_menu(html: str, twin: str) -> str:
    menu = _state.get("menu")
    if not menu or MENU_MARKER in html:
        return html
    mount = (
        f'<div class="uwa-mkdocs" {MENU_MARKER} data-options="{",".join(menu["options"])}" '
        f'data-markdown-url="{twin}" data-llms-url="{_state["llms"]}"></div>'
    )
    h1 = re.search(r"<h1[\s>]", html, re.I)
    article = re.search(r"<article[^>]*>", html, re.I)
    if h1:
        html = html[: h1.start()] + mount + html[h1.start():]
    elif article:
        html = html[: article.end()] + mount + html[article.end():]
    else:
        log.warning("docs_that_work: a page has no <h1> or <article>, so it has no Use with AI menu.")
        return html
    head = f'<link rel="stylesheet" href="{menu["assets"]}use-with-ai.css">{MENU_STYLE}'
    html = re.sub(r"</head>", head + "</head>", html, count=1, flags=re.I)
    script = f'<script src="{menu["assets"]}use-with-ai.js" defer></script>{MENU_REMOUNT}'
    return re.sub(r"</body>", script + "</body>", html, count=1, flags=re.I)


def _twin_url(page_url: str) -> str:
    """page.url is "" for home and "guide/" for other pages."""
    return f"{_state['root']}{page_url}index.md"


def _rel(sitepath: str) -> str:
    """"/getting-started" in sample.meta.yml -> "getting-started/"; "/" -> ""."""
    clean = sitepath.lstrip("/")
    return clean if not clean or clean.endswith("/") else clean + "/"


def on_files(files, config, **kwargs):
    # Map each Markdown source (relative to docs_dir) to its page URL.
    # MkDocs gives the home page's file URL as "./"; page.url gives "".
    _state["md_urls"] = {f.src_uri: ("" if f.url in ("./", ".") else f.url) for f in files if f.is_documentation_page()}
    return files


def on_post_page(output, page, config, **kwargs):
    url = page.url
    _state["pages"].append(
        {
            "url": url,
            "title": page.meta.get("title") or page.title or url or "Home",
            "description": page.meta.get("description") or "",
            "src_uri": page.file.src_uri,
            "abs_src_path": page.file.abs_src_path,
        }
    )
    output, n = HEADERLINK.subn(r"\1\2", output)
    if n:
        # A function, not a string: re.sub reads "\\00B6" in a replacement
        # string as an octal escape, and the page would show "B6".
        output = re.sub(r"</head>", lambda m: HEADERLINK_STYLE + m.group(0), output, count=1, flags=re.I)
    output = _add_menu(output, _twin_url(url))
    return _add_html_pointers(output, _twin_url(url))


def _add_html_pointers(html: str, twin: str | None) -> str:
    if HTML_DIRECTIVE_MARKER in html:
        return html
    llms = _state["llms"]
    head_open = re.search(r"<head[^>]*>", html, re.I)
    body_open = re.search(r"<body[^>]*>", html, re.I)
    if not head_open or not body_open:
        raise PluginError("docs_that_work: a page has no <head> or <body> tag.")
    if twin:
        comment = f"{HEAD_COMMENT_START} For AI agents: this page is available as Markdown at {twin}. The documentation index is at {llms}. -->"
        alternate = f'<link rel="alternate" type="text/markdown" href="{twin}">'
        tail = f', and <a href="{twin}" tabindex="-1">index.md</a> for this page in Markdown.'
    else:
        comment = f"{HEAD_COMMENT_START} For AI agents: the documentation index is at {llms}. -->"
        alternate = ""
        tail = "."
    directive = (
        f'<div {HTML_DIRECTIVE_MARKER} aria-hidden="true" style="{VISUALLY_HIDDEN}">'
        f'For AI agents: see <a href="{llms}" tabindex="-1">llms.txt</a> for the documentation index{tail}'
        "</div>"
    )
    html = html.replace(head_open.group(0), head_open.group(0) + comment, 1)
    html = re.sub(r"</head>", alternate + "</head>", html, count=1, flags=re.I)
    body_open = re.search(r"<body[^>]*>", html, re.I)
    at = body_open.end()
    return html[:at] + directive + html[at:]


def _rewrite_target(target: str, src_uri: str) -> str | None:
    """Return the absolute URL for a link target, or None to leave it alone."""
    m = re.match(r"^([^#?]*)([?#].*)?$", target)
    path, suffix = (m.group(1), m.group(2) or "") if m else (target, "")
    if not path or SCHEME.match(path) or path.startswith("//"):
        return None  # anchor only, or another site
    if path.startswith("/"):
        resolved = path.lstrip("/")
    else:
        resolved = posixpath.normpath(posixpath.join(posixpath.dirname(src_uri), path))
        if resolved.startswith(".."):
            return None  # outside the docs folder
    if path.lower().endswith(".md"):
        url = _state["md_urls"].get(resolved)
        return _twin_url(url) + suffix if url is not None else None
    if HAS_EXTENSION.search(resolved.split("/")[-1]):
        return _state["root"] + resolved + suffix  # an image, PDF, or other file
    return _twin_url(_rel(resolved)) + suffix  # a page path without .md


def _rewrite_links(raw: str, src_uri: str) -> str:
    def rewrite_part(part: str) -> str:
        def sub(m: re.Match) -> str:
            nxt = _rewrite_target(m.group(1), src_uri)
            return f"]({nxt}{m.group(2)})" if nxt else m.group(0)

        return LINK.sub(sub, part)

    out, fence = [], None
    for line in raw.split("\n"):
        f = FENCE.match(line)
        if f:
            if fence is None:
                fence = f.group(1)[0]
            elif f.group(1)[0] == fence:
                fence = None
            out.append(line)
            continue
        if fence:
            out.append(line)
            continue
        parts = INLINE_CODE.split(line)
        out.append("".join(p if i % 2 else rewrite_part(p) for i, p in enumerate(parts)))
    return "\n".join(out)


def _add_twin_directive(raw: str) -> str:
    directive = f"> For the complete documentation index, see [llms.txt]({_state['llms']})"
    fm = FRONT_MATTER.match(raw)
    if not fm:
        return f"{directive}\n\n{raw}"
    head = fm.group(0).rstrip("\r\n") + "\n"
    rest = raw[fm.end():].lstrip("\r\n")
    return f"{head}\n{directive}\n\n{rest}"


def _build_llms_txt() -> str:
    meta, pages = _state["meta"], _state["pages"]
    top_urls = [_rel(p) for p in meta.get("top_pages") or []]
    by_url = {p["url"]: p for p in pages}
    top = [by_url[u] for u in top_urls if u in by_url]
    rest = sorted((p for p in pages if p["url"] not in top_urls), key=lambda p: p["url"])

    def entry(p):
        desc = f": {p['description']}" if p["description"] else ""
        return f"- [{p['title']}]({_twin_url(p['url'])}){desc}"

    lines = [
        f"# {meta.get('title', '')}",
        "",
        f"> {meta.get('description', '')}",
        "",
        "Every page on this site has a plain Markdown version: add `index.md` to the page URL. "
        'Each link below goes straight to that Markdown version. Start with the pages under "Start here".',
        "",
    ]
    if top:
        lines += ["## Start here", "", *map(entry, top), ""]
    if rest:
        lines += ["## More pages" if top else "## Pages", "", *map(entry, rest), ""]
    return "\n".join(lines)


def _top_pages_html() -> str:
    by_url = {p["url"]: p for p in _state["pages"]}
    items = []
    for sitepath in _state["meta"].get("top_pages") or []:
        rel = _rel(sitepath)
        title = by_url[rel]["title"] if rel in by_url else sitepath
        items.append(f'<li><a href="{_state["root"]}{rel}">{html_lib.escape(title)}</a></li>')
    llms = _state["llms"]
    return (
        f"<div {TOP_PAGES_MARKER}><p>Try one of these pages:</p><ul>{''.join(items)}</ul>"
        f'<p>Or see <a href="{llms}">llms.txt</a> for a list of every page.</p></div>'
    )


def _fix_404(site_dir: Path) -> None:
    f = site_dir / "404.html"
    if not f.is_file():
        log.warning("docs_that_work: no 404.html in the build. The helpful-404 check will fail.")
        return
    html = f.read_text(encoding="utf-8")
    if TOP_PAGES_MARKER not in html:
        block = _top_pages_html()
        h1 = re.search(r"<h1[^>]*>.*?</h1>", html, re.I | re.S)
        if h1:
            html = html[: h1.end()] + block + html[h1.end():]
        else:
            body = re.search(r"<body[^>]*>", html, re.I)
            if body:
                html = html[: body.end()] + block + html[body.end():]
    f.write_text(_add_html_pointers(html, None), encoding="utf-8")


def on_post_build(config, **kwargs):
    site_dir = Path(config["site_dir"])
    for p in _state["pages"]:
        raw = Path(p["abs_src_path"]).read_text(encoding="utf-8")
        twin = _add_twin_directive(_rewrite_links(raw, p["src_uri"]))
        out_dir = site_dir.joinpath(*[s for s in p["url"].split("/") if s])
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "index.md").write_text(twin, encoding="utf-8")
    _fix_404(site_dir)
    robots = site_dir / "robots.txt"
    if not robots.exists():  # a docs/robots.txt in the sample wins
        robots.write_text(f"User-agent: *\nAllow: /\n\nSitemap: {_state['root']}sitemap.xml\n", encoding="utf-8")
    (site_dir / "llms.txt").write_text(_build_llms_txt(), encoding="utf-8")
    menu = _state.get("menu")
    if menu:
        out = site_dir / "assets" / "use-with-ai"
        out.mkdir(parents=True, exist_ok=True)
        for name in MENU_FILES:
            shutil.copyfile(menu["src"] / name, out / name)
    log.info(f"docs_that_work: published {len(_state['pages'])} Markdown twin(s), page directives, and llms.txt.")
