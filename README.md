# Lost Byte

Nova and Finn have an eight-bit address and ten hardware worlds to cross. Run through a memory cell, ride a packet through a network cable, and repair the machines that can get them home. Play solo or share a keyboard or controllers for local co-op.

[Play Lost Byte](https://cantayus.github.io/lost-byte/) · [Start with sound off](https://cantayus.github.io/lost-byte/?sound=off)

Use **←** and **→** to run either way, **Space** to jump and **E** to use a station. The next repair lies to the right. Double back for a missed pickup, a better run-up or another look at a machine. Touch controls use the same actions.

## Run locally

From the repository root, run `python3 -m http.server --bind 127.0.0.1 --directory dist 8000` and open [the local game](http://127.0.0.1:8000/). For a single HTML file you can open offline, run `python3 scripts/export-offline.py lost-byte-offline.html`.

The game runs directly from `dist/`. The Node.js checks in `scripts/` cover movement, the campaign, route guidance, checkpoints, signal integrity and music transitions. GitHub Actions runs them before deploying `dist/` from `main`. Select **GitHub Actions** as the repository’s Pages source.

## Rebuild the game music

The game has an original campus theme, ten chapter themes and six Harbor course themes. The lead sheets and synthesizer are in `scripts/melodic_score.py`. Install Python with NumPy and SciPy, and put FFmpeg on your path. Run these commands from the repository root.

```sh
python3 scripts/compose-chapters.py dist/assets
python3 scripts/compose-harbor-courses.py dist/assets
node scripts/check-score.cjs --stamp
```

The first command renders the campus and ten chapters. The second renders the six Harbor courses. Both can render a single named piece, for example `python3 scripts/compose-chapters.py dist/assets harbor`. If you change the timing of a score, use the renderer’s `--cues` option to read its new rival entry and update `data-rival-at` in `dist/index.html`. The stamp command updates the recording hashes.

[Watch the one-minute trailer](https://cantayus.github.io/lost-byte/lost-byte-gameplay-trailer.mp4)

## Credits

Created by Cantay Caliskan

[cantaycaliskan.net](https://www.cantaycaliskan.net/)

## Third-party notices

Music and font sources, licenses and adaptation details are available in the [third-party notices](dist/assets/third-party-notices.txt).
