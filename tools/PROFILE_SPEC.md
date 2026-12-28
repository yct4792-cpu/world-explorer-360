# World Explorer 360: how to write one country profile

Write `data/profiles/<ISO3>.json`. One file per country, UTF-8 JSON, written one at a time (do not batch many countries into one write).
Source facts: `python3 -I tools/brief.py ISO3 ...` (CIA World Factbook final edition + UNESCO list snapshot Aug 2026).
Everything else comes from your general knowledge. Rules:

- Accuracy first. If you are not confident of a date, name, figure or coordinate, leave that item out or word it loosely ("c. 7th century"). Never invent people, places, dishes, festivals, quotes, numbers or links. A shorter honest entry beats padding.
- Politically neutral, culturally respectful. For disputes state who claims what, without judging. No loaded words. No living-person praise or blame.
- Every `[en, zh]` pair: natural English and natural Simplified Chinese (not Traditional), same content. Keep each text tight: most `d` texts 1-2 sentences.
- `wiki` = the exact English Wikipedia article title you believe exists (the app falls back to search if not).
- lat/lon: decimal degrees, approximate, only for places you can actually locate.
- Do not state current office holders in your prose (the app shows them from a dated source). No statistics in prose unless stable.

```json
{
 "iso3": "MYS",
 "intro": ["50-70 word overview", "中文"],
 "history": [["c. 1400", "Title en", "标题", "1-2 sentences en", "中文"], "... 8-10 entries, oldest first, up to the 2020s"],
 "politics": {"system": ["how government works, 2-3 sentences", ""], "relations": ["foreign relations and memberships", ""], "challenges": ["domestic and geopolitical challenges, objective", ""]},
 "society": {"customs": ["customs and etiquette", ""], "education": ["", ""], "health": ["healthcare system", ""]},
 "culture": {"dress": ["traditional clothing", ""], "architecture": ["", ""], "music": ["music and dance", ""], "arts": ["arts, crafts, literature", ""], "lifestyle": ["local lifestyle", ""]},
 "festivals": [["Name en", "中文名", 8, "text en", "中文", "Wikipedia title"], "... 4 entries; month 1-12, or 0 if it moves a lot (lunar)"],
 "food": [{"n": ["Nasi lemak", "椰浆饭"], "wiki": "Nasi lemak", "type": "dish|street|sweet|drink", "d": ["", ""]}, "... 6 items incl. at least 2 street foods where it applies"],
 "ingredients": ["typical ingredients", ""],
 "cuisines": ["regional cuisines and how they differ", ""],
 "landmarks": [{"n": ["", ""], "wiki": "", "lat": 3.15, "lon": 101.71, "d": ["", ""]}, "... 5-6 items"],
 "gems": [{"n": ["", ""], "wiki": "", "lat": 0, "lon": 0, "d": ["", ""]}, "... 2-3 lesser-known places"],
 "travel": {"season": ["best months and why", ""], "transport": ["how to get there and around", ""],
            "itinerary": [["1-3", "en", "中文"], "... 3-5 steps, about 7-14 days"],
            "budget": [35, 90, 250]},
 "wildlife": [{"n": ["", ""], "wiki": "", "d": ["", ""]}, "... 4 species"],
 "parks": [{"n": ["", ""], "wiki": "", "lat": 0, "lon": 0, "d": ["", ""]}, "... 2-4 national parks or protected areas"],
 "nature": {"ecosystems": ["", ""], "challenges": ["environmental challenges", ""]},
 "people": [{"n": ["Latin-script name", "中文名"], "wiki": "", "cat": "leader|science|arts|sport|thought|other", "life": "1903-1990 (or b. 1950)", "d": ["", ""]}, "... 8 people, mix of history, science, arts, sport; no current office holders"],
 "zh": {"climate": "", "terrain": "", "resources": "", "hazards": "", "ethnic": "", "languages": "", "religions": "", "govType": "", "independence": "", "holiday": "", "symbols": "", "colors": "", "industries": "", "agri": "", "expGoods": "", "impGoods": "", "expPartners": "", "impPartners": "", "envIssues": "", "overview": "", "highest": "", "lowest": ""},
 "unescoZh": {"<id from brief>": "官方常用中文名", "...": "every id listed in the brief"},
 "video": {"id": "11-char YouTube id", "title": "title exactly as the search result showed it"}
}
```

`zh` = faithful Simplified Chinese translation of those brief fields (keep percentages and years exactly; omit keys the brief lacks).
`budget` = rough USD per person per day [budget, mid-range, comfortable], excluding international flights. If travel there is strongly advised against or barely possible, keep a rough figure and say so in `season` or `transport`.

`video`: run ONE WebSearch (mode "standard", allowed_domains ["youtube.com"], query like "<country> travel documentary"). Take a result that is clearly a youtube.com/watch?v=ID link about that country (travel or culture, not politics or war). Copy the ID exactly from the result URL. If none fits, use null. Never write an ID that did not appear in your search results.

Finish: `python3 -I tools/validate.py ISO3 ...` until every one prints OK.
