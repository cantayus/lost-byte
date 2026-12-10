# Lost Byte

Nova and Finn have an eight-bit address and ten hardware worlds to cross. Run through a memory cell, ride a packet through a network cable, and repair the machines that can get them home. Play solo or share a keyboard or controllers for local co-op.

[Play Lost Byte](https://cantayus.github.io/lost-byte/) · [Start with sound off](https://cantayus.github.io/lost-byte/?sound=off)

Use **→** to run, **←** to brake, **Space** to jump and **E** to use a station. Touch controls use the same actions. Time gates change the hardware revision as you travel right.

## Run locally

From the repository root, run `python3 -m http.server --bind 127.0.0.1 --directory dist 8000` and open [the local game](http://127.0.0.1:8000/). For a single HTML file you can open offline, run `python3 scripts/export-offline.py lost-byte-offline.html`.

The game runs directly from `dist/`. The Node.js checks in `scripts/` cover movement, the campaign, route guidance, checkpoints, signal integrity and music transitions. GitHub Actions runs them before deploying `dist/` from `main`. Select **GitHub Actions** as the repository’s Pages source.

## Credits

Created by [Cantay Caliskan](https://www.cantaycaliskan.net/). The soundtrack adapts “Spectacle Carousel” by 3xBlast under CC BY 3.0. [Original recording](https://opengameart.org/content/spectacle-carousel) · [Game and trailer edits](dist/credits.html) · [Music license](https://creativecommons.org/licenses/by/3.0/)

The bundled Atkinson Hyperlegible and Barlow Condensed fonts use the SIL Open Font License 1.1. [Atkinson license](dist/assets/atkinson-license.txt) · [Barlow license](dist/assets/barlow-license.txt)
