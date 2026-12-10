# Lost Byte

Nova and Finn have an eight-bit address and ten hardware worlds to cross. Run through a memory cell, ride a packet through a network cable, and repair the machines that can get them home. Play solo or share a keyboard or controllers for local co-op.

[Play Lost Byte](https://cantayus.github.io/lost-byte/) · [Start with sound off](https://cantayus.github.io/lost-byte/?sound=off)

Use **←** and **→** to run either way, **Space** to jump and **E** to use a station. The next repair lies to the right. Double back for a missed pickup, a better run-up or another look at a machine. Touch controls use the same actions.

## Run locally

From the repository root, run `python3 -m http.server --bind 127.0.0.1 --directory dist 8000` and open [the local game](http://127.0.0.1:8000/). For a single HTML file you can open offline, run `python3 scripts/export-offline.py lost-byte-offline.html`.

The game runs directly from `dist/`. The Node.js checks in `scripts/` cover movement, the campaign, route guidance, checkpoints, signal integrity and music transitions. GitHub Actions runs them before deploying `dist/` from `main`. Select **GitHub Actions** as the repository’s Pages source.

## Rebuild the chapter music

The playable game includes ten chapter recordings and six shorter Harbor course themes. Each chapter introduces a melody during exploration and brings it back in a new arrangement when the hardware rival appears. To render the scores from their notation, use Python with NumPy and SciPy, and put FFmpeg on your path. Run these commands from the repository root.

```sh
python3 scripts/fetch-score-samples.py /tmp/lost-byte-instruments
python3 scripts/compose-chapters.py dist/assets --samples /tmp/lost-byte-instruments
node scripts/check-score.cjs --stamp
```

Use `scripts/compose-harbor-courses.py` with the same output and sample directories to render the six Harbor course pieces. Run the revision check again after changing any recording.

[Watch the one-minute trailer](https://cantayus.github.io/lost-byte/lost-byte-gameplay-trailer.mp4)

## Credits

Created by [Cantay Caliskan](https://www.cantaycaliskan.net/). The ten original chapter scores feature acoustic samples from [Versilian Studios Chamber Orchestra](https://github.com/sgossner/VSCO-2-CE) (CC0). The trailer rearranges original Lost Byte melodies. The campus, recovery and victory cues adapt [“Spectacle Carousel” by 3xBlast](https://opengameart.org/content/spectacle-carousel) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). [Game and trailer credits](dist/credits.html)

The bundled Atkinson Hyperlegible and Barlow Condensed fonts use the SIL Open Font License 1.1. [Atkinson license](dist/assets/atkinson-license.txt) · [Barlow license](dist/assets/barlow-license.txt)
