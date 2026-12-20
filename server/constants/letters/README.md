# Letters

One file per recipient, named `<slug>.md` where `<slug>` matches
`recipients.ts`.

Split the message into parts with a line containing only `---`. Each part
becomes one scroll slide. Three parts is the intended shape.

Markdown supported: blank-line paragraphs, `**bold**`, `*italic*`.

```md
First part of the message.

Still the first part, second paragraph.

---

Second part.

---

Third part.
```

These files are read by the server and only ever sent to whoever types the
matching code. They are never part of the client bundle.

## Weather / ambiance

Each page gets its own Christmas scene — sky, snowy tree line, weather and palette — picked **from what the letter
says** (`server/constants/moods.ts`):

| Mood | What it listens for | Christmas scene they see |
| --- | --- | --- |
| `sunrise` | hope, new starts, proud, kaya mo, goals | **Christmas Morning** — warm window light, golden glints, frosty pines |
| `rain` | sorry, miss, hard, tough, pasensya, lungkot | **Silent Night** — navy sky, moon, slow heavy snow |
| `starlight` | dreams, wishes, night, pangarap, parol, simbang gabi | **Starry Noche Buena** — indigo night, a guiding star |
| `blossom` | sweet, kind, care, love, mahal, bait | **Peppermint & Sugarplum** — pink sky, red-and-white glitter |
| `autumn` | remember, memories, laugh, years, dati, kwento | **Fireside** — hearth glow, embers rising |
| `fireflies` | calm, steady, peace, rest, pahinga, chill | **Fairy Lights** — pine dusk, glowing string-light bokeh |
| `snow` | warm, hug, home, thank you, salamat, kape, regalo | **Cozy Cabin** — snowfall, lamp glow |
| `ocean` | adventure, trips, fun, kulit, gala, saya | **Northern Lights** — aurora curtains, light snow |

A letter needs a clear winner (2+ hits, more than the runner-up). Anything
without one, including the placeholders, gets spread across whichever moods
are least used, so neighbours never look the same. Inside a mood, every person
still gets their own hue shift, light position, wind direction and brush shapes.

To pick one yourself, add `mood: 'rain'` to their entry in `recipients.ts`.

To preview any mood with any code, open the site with `?mood=starlight`.
