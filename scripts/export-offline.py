"""Make the static game playable as one HTML file opened directly from disk."""
import argparse
import base64
import mimetypes
import re
from pathlib import Path


def export(destination):
    dist = Path(__file__).resolve().parents[1] / "dist"

    def asset_url(relative):
        # Public recordings carry a content revision for returning players.
        relative = relative.partition("?")[0]
        mime = mimetypes.guess_type(relative)[0] or "application/octet-stream"
        encoded = base64.b64encode((dist / relative).read_bytes()).decode("ascii")
        return f"data:{mime};base64,{encoded}"

    def inline_stylesheet(match):
        css = (dist / match[1].partition("?")[0]).read_text()
        css = re.sub(
            r"url\((?:['\"])?(assets/[^'\")]+)(?:['\"])?\)",
            lambda url: "url(" + asset_url(url[1]) + ")",
            css,
        )
        return "<style>\n" + css + "\n</style>"

    def inline_script(relative):
        code = (dist / relative.partition("?")[0]).read_text()
        # A bundled license remains available when the browser has no network.
        for file in (dist / "assets").glob("*.txt"):
            path = "assets/" + file.name
            code = code.replace(
                f'href="{path}" target="_blank"',
                f'href="{asset_url(path)}" download="{file.name}"',
            )
        return "<script>\n" + code + "\n</script>"

    page = (dist / "index.html").read_text()
    page = re.sub(r'\s*<link rel="preload"[^>]*>', "", page)
    page = re.sub(
        r'<link rel="stylesheet" href="([^"]+)"\s*/?>', inline_stylesheet, page
    )
    script_tag = re.compile(r'<script defer src="([^"]+)"></script>')
    scripts = [inline_script(path) for path in script_tag.findall(page)]
    page = script_tag.sub("", page)
    page = re.sub(
        r'(src|href|data-score|data-menu|data-recovery|data-cadence|data-early|data-later|data-plate|data-backplane-early|data-backplane-later)="(assets/[^"]+)"',
        lambda m: m[1] + '="' + asset_url(m[2]) + '"',
        page,
    )
    # These were deferred scripts. Running them after the body preserves DOM order.
    page = page.replace("</body>", "\n".join(scripts) + "\n</body>")
    destination.write_text(page)
    print(f"{destination} ({destination.stat().st_size:,} bytes)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    export(parser.parse_args().destination)
