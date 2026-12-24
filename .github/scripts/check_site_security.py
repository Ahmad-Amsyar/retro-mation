#!/usr/bin/env python3
"""Post-build security audit for the Retro-Mation static site."""

import glob
import json
import os
import re
import sys

SKIP_DIRS = {
    ".git",
    "_site",
    "vendor",
    ".bundle",
    ".jekyll-cache",
    ".sass-cache",
}

DISALLOWED_EXTS = (
    ".docx",
    ".doc",
    ".pdf",
    ".zip",
    ".rar",
    ".mp4",
    ".mov",
    ".psd",
    ".ai",
)

FORBIDDEN_HTML_SUBSTRINGS = (
    "cdn.tailwindcss.com",
    "player.vimeo.com/api/player.js",
    "www.youtube.com/embed/",
    "fonts.googleapis.com",
    "fonts.gstatic.com",
)

REQUIRED_CSP_DIRECTIVES = (
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline';",
    "font-src 'self';",
    "object-src 'none'",
)

EXCLUDED_SITE_PATHS = (
    "_site/.github",
    "_site/tailwind.config.js",
    "_site/_src",
    "_site/Gemfile",
    "_site/Gemfile.lock",
    "_site/SECURITY.md",
    "_site/SECURITY.html",
)

ALLOWED_IFRAME_PREFIXES = (
    "https://www.youtube-nocookie.com/embed/",
    "https://player.vimeo.com/video/",
    "https://www.google.com/maps/embed",
)

SCRIPT_TAG_RE = re.compile(r"<script\b([^>]*)>(.*?)</script>", re.S | re.I)
OPEN_TAG_RE = re.compile(r"<[a-zA-Z][^>]*>", re.S)
ON_HANDLER_RE = re.compile(r"\s+on[a-z]+\s*=", re.I)
ATTR_VAL_RE = re.compile(
    r"""\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))""",
    re.I,
)
SRC_ATTR_RE = re.compile(
    r"""\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))""",
    re.I,
)


def extract_attr(match: re.Match) -> str:
    return next((g for g in match.groups() if g is not None), "")


def check_raw_artifacts(findings: list[str]) -> int:
    checked = 0
    for root, dirs, files in os.walk("."):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for fname in sorted(files):
            checked += 1
            lower = fname.lower()
            rel = os.path.normpath(os.path.join(root, fname))
            if lower.endswith(DISALLOWED_EXTS):
                findings.append(f"Disallowed raw artifact in repo: {rel}")
            elif lower == ".env" or lower.startswith(".env."):
                findings.append(f"Disallowed environment file in repo: {rel}")
    return checked


def check_site_structure(findings: list[str]) -> tuple[list[str], list[str]]:
    for path in (
        "_site/index.html",
        "_site/bigshowcase.html",
        "_site/time.html",
        "_site/venue.html",
        "_site/security.html",
    ):
        if not os.path.isfile(path):
            findings.append(f"Missing expected built page: {path}")

    project_pages = sorted(glob.glob("_site/projects/*/index.html"))
    if not project_pages:
        findings.append("No built project detail pages found under _site/projects/")

    for path in EXCLUDED_SITE_PATHS:
        if os.path.exists(path):
            findings.append(f"Excluded path leaked into build output: {path}")

    html_files = sorted(glob.glob("_site/**/*.html", recursive=True))
    return html_files, project_pages


def check_html_files(html_files: list[str], findings: list[str]) -> None:
    for path in html_files:
        with open(path, encoding="utf-8") as f:
            html = f.read()

        for sub in FORBIDDEN_HTML_SUBSTRINGS:
            if sub in html:
                findings.append(f"{path}: contains forbidden reference {sub!r}")

        csp_match = re.search(
            r"""<meta\s+http-equiv=["']Content-Security-Policy["']\s+content=(?:"([^"]*)"|'([^']*)')""",
            html,
            re.I,
        )
        if not csp_match:
            findings.append(f"{path}: missing Content-Security-Policy meta tag")
        else:
            csp_val = csp_match.group(1) if csp_match.group(1) is not None else csp_match.group(2)
            for directive in REQUIRED_CSP_DIRECTIVES:
                if directive not in csp_val:
                    findings.append(f"{path}: CSP missing required directive {directive!r}")

        if "{{" in html or "{%" in html:
            findings.append(f"{path}: unrendered Liquid syntax detected")

        for sm in SCRIPT_TAG_RE.finditer(html):
            attrs = sm.group(1)
            src_m = SRC_ATTR_RE.search(attrs)
            is_json = (
                re.search(r"""\btype\s*=\s*["']application/json["']""", attrs, re.I)
                is not None
            )
            if not src_m and not is_json:
                findings.append(f"{path}: executable inline <script> detected: <script{attrs}>")
            elif src_m:
                src_val = extract_attr(src_m).strip()
                lower_src = src_val.lower()
                if lower_src.startswith(("http://", "https://", "//")):
                    findings.append(f"{path}: external script src disallowed: {src_val}")

        for tm in OPEN_TAG_RE.finditer(html):
            tag = tm.group(0)
            if ON_HANDLER_RE.search(tag):
                findings.append(f"{path}: inline event handler detected in {tag[:120]}")

            for am in ATTR_VAL_RE.finditer(tag):
                attr_name = am.group(1)
                attr_val = next((g for g in am.groups()[1:] if g is not None), "")
                if attr_val.lstrip().lower().startswith("javascript:"):
                    findings.append(f"{path}: javascript: URL in {attr_name}= attribute")

            if tag.lower().startswith("<iframe"):
                src_m = SRC_ATTR_RE.search(tag)
                if not src_m:
                    findings.append(f"{path}: iframe missing src attribute")
                else:
                    src_val = extract_attr(src_m).strip()
                    if not src_val.startswith(ALLOWED_IFRAME_PREFIXES):
                        findings.append(f"{path}: disallowed iframe src: {src_val}")


def check_json_and_js(findings: list[str]) -> None:
    bs_path = "_site/bigshowcase.html"
    if os.path.isfile(bs_path):
        with open(bs_path, encoding="utf-8") as f:
            bs_html = f.read()
        m_json = re.search(
            r"""<script\s+id=["']projects-data["']\s+type=["']application/json["']>(.*?)</script>""",
            bs_html,
            re.S | re.I,
        )
        if not m_json:
            findings.append(f"{bs_path}: missing #projects-data JSON script block")
        else:
            try:
                projects = json.loads(m_json.group(1))
            except json.JSONDecodeError as exc:
                findings.append(f"{bs_path}: invalid #projects-data JSON: {exc}")
            else:
                required_keys = ("title", "category", "student", "description", "imageUrl", "pageUrl")
                if not isinstance(projects, list) or not projects:
                    findings.append(f"{bs_path}: #projects-data must be a non-empty JSON array")
                else:
                    for idx, item in enumerate(projects):
                        if not isinstance(item, dict):
                            findings.append(f"{bs_path}: #projects-data[{idx}] is not an object")
                            continue
                        for key in required_keys:
                            if key not in item:
                                findings.append(f"{bs_path}: #projects-data[{idx}] missing key {key!r}")

    for js_path in sorted(glob.glob("assets/js/*.js")):
        with open(js_path, encoding="utf-8") as f:
            js = f.read()
        if "innerHTML" in js:
            findings.append(f"{js_path}: contains forbidden innerHTML usage")


def check_fonts_and_favicon(findings: list[str]) -> tuple[int, int]:
    fav_path = "_site/assets/images/favicon.svg"
    if not os.path.isfile(fav_path):
        findings.append(f"Missing favicon: {fav_path}")
    else:
        with open(fav_path, encoding="utf-8") as f:
            fav = f.read()
        if "<script" in fav.lower():
            findings.append(f"{fav_path}: contains <script tag")
        fav_no_xmlns = fav.replace('xmlns="http://www.w3.org/2000/svg"', "")
        if "http://" in fav_no_xmlns or "https://" in fav_no_xmlns:
            findings.append(f"{fav_path}: contains external URL")

    css_files = sorted(glob.glob("_site/assets/css/*.css"))
    for css_path in css_files:
        with open(css_path, encoding="utf-8") as f:
            css = f.read()
        if "fonts.googleapis.com" in css or "fonts.gstatic.com" in css:
            findings.append(f"{css_path}: contains external Google Fonts reference")

    font_urls: list[str] = []
    style_path = "_site/assets/css/style.css"
    if not os.path.isfile(style_path):
        findings.append(f"Missing stylesheet: {style_path}")
    else:
        with open(style_path, encoding="utf-8") as f:
            style = f.read()
        font_urls = re.findall(r"""url\(['"]?(\.\./fonts/[^'")\s]+)['"]?\)""", style)
        if not font_urls:
            findings.append(f"{style_path}: expected at least one self-hosted ../fonts/ URL")
        for rel in font_urls:
            resolved = os.path.normpath(os.path.join("_site/assets/css", rel))
            if not os.path.isfile(resolved):
                findings.append(f"{style_path}: missing font file {resolved}")
                continue
            with open(resolved, "rb") as ff:
                magic = ff.read(4)
            if magic != b"wOF2":
                findings.append(f"{resolved}: invalid woff2 header (expected b'wOF2')")

    return len(css_files), len(font_urls)


def check_privacy_page_and_csp(html_files: list[str], findings: list[str]) -> None:
    email_re = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
    sec_md = "SECURITY.md"
    if os.path.isfile(sec_md):
        with open(sec_md, encoding="utf-8") as f:
            if email_re.search(f.read()):
                findings.append(f"{sec_md}: plaintext email address should be hidden")

    sec_html = "_site/security.html"
    if os.path.isfile(sec_html):
        with open(sec_html, encoding="utf-8") as f:
            sec_content = f.read()
        sec_no_placeholders = re.sub(r'\bplaceholder="[^"]*"', "", sec_content)
        if email_re.search(sec_no_placeholders):
            findings.append(f"{sec_html}: plaintext email address should be hidden")
        if 'action="https://formspree.io/f/mnpvolwd"' not in sec_content:
            findings.append(f"{sec_html}: missing expected Formspree form action")
        for directive in (
            "connect-src 'self' https://formspree.io;",
            "form-action 'self' https://formspree.io;",
        ):
            if directive not in sec_content:
                findings.append(f"{sec_html}: CSP missing {directive!r}")

        m_opts = re.search(
            r"""<script\s+id=["']page-options-data["']\s+type=["']application/json["']>(.*?)</script>""",
            sec_content,
            re.S | re.I,
        )
        if not m_opts:
            findings.append(f"{sec_html}: missing #page-options-data JSON script block")
        else:
            try:
                opts = json.loads(m_opts.group(1))
            except json.JSONDecodeError as exc:
                findings.append(f"{sec_html}: invalid #page-options-data JSON: {exc}")
            else:
                if not isinstance(opts, list) or len(opts) < 2:
                    findings.append(f"{sec_html}: #page-options-data must be a non-empty JSON array")
                elif not any(isinstance(o, dict) and o.get("url") == "__other__" for o in opts):
                    findings.append(f"{sec_html}: #page-options-data missing Other option")

    for path in html_files:
        if path == sec_html:
            continue
        with open(path, encoding="utf-8") as f:
            content = f.read()
        csp_match = re.search(
            r"""<meta\s+http-equiv=["']Content-Security-Policy["']\s+content=(?:"([^"]*)"|'([^']*)')""",
            content,
            re.I,
        )
        if csp_match:
            csp_val = csp_match.group(1) if csp_match.group(1) is not None else csp_match.group(2)
            if "formspree.io" in csp_val:
                findings.append(f"{path}: unexpected formspree.io allowance in CSP")


def main() -> int:
    findings: list[str] = []
    repo_files = check_raw_artifacts(findings)
    html_files, project_pages = check_site_structure(findings)
    check_html_files(html_files, findings)
    check_privacy_page_and_csp(html_files, findings)
    check_json_and_js(findings)
    css_count, font_count = check_fonts_and_favicon(findings)

    if findings:
        print(f"Site security audit FAILED ({len(findings)} finding(s)):")
        for item in findings:
            print(f"  - {item}")
        return 1

    print(
        f"Site security audit passed: 0 findings across {len(html_files)} HTML pages "
        f"({len(project_pages)} projects), {css_count} CSS files, {font_count} woff2 fonts, "
        f"and {repo_files} repo files."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
