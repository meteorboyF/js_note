# js_note

An interactive JavaScript course: runnable examples, visualisers, predict-the-output drills, coding challenges and interview practice.

**Live site:** https://meteorboyf.github.io/js_note/

## Run it on your computer
You need Node 22 or newer. There is nothing to install.

```bash
npm start
```

Then open http://localhost:8080/js_note/

## Checks
| Command | What it does |
|---|---|
| `npm run check` | Reruns every example, drill, challenge and visualiser, and compares the output |
| `npm run check:ui` | Uses every page in Chrome at phone and desktop width |
| `npm run check:firefox` | Lists where Firefox prints something different |
| `npm run record` | Saves new real output after you change content |

They need Google Chrome. Set `CHROME=/path/to/chrome` if it is not found.

See `PROGRESS.md` for the state of the project and how to add a module.
