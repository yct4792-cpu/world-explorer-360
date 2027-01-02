# World Explorer 360

An interactive encyclopedia of 198 places (the 193 UN members, the Holy See and Palestine, plus
Taiwan, Kosovo and Western Sahara for information) in English and 中文.

`index.html` is the whole app. With GitHub Pages on (branch `main`, folder `/`) it can be installed
from Chrome on Android or added to the iPhone home screen.

## Change something
1. Edit `data/profiles/<ISO3>.json` (format in `tools/PROFILE_SPEC.md`), then `python3 -I tools/validate.py ISO3`.
2. `python3 -I tools/build.py` (needs Pillow), then copy `app/*` to the repository root.

## Sources
World Factbook final edition (factbook.json archive), UNESCO list snapshot 23 Aug 2026, Natural Earth,
NASA-derived textures from the three-globe package, flag-icons, world-countries, d3, topojson.
Office holders checked 2 Jan 2027 (Leaders list: `data/rulers.txt`, shown under Compare). Photos and summaries load live from Wikipedia.

## Not checked
The written text was produced by AI and not fact-checked line by line. Wikipedia photos and YouTube
playback could not be tested where this was built. Not tried on a real phone.
