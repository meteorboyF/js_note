# Progress

For whoever continues this project, including a new chat. Read this first, then `README.md`.

## Where things stand
- **Approved:** the owner approved the engine and module 01. Build the rest in order, one by one, without waiting.
- **Done:** see `ready` in `content/index.js`. The next module is the first one without it.
- **Ship a module:** `tools/ship.sh NN "Add module NN: Title"` runs all checks, pushes only if they pass, and confirms the live version.

## How to add a module
1. Write `content/NN.md`. Copy the shape of `content/01.md`; `engine/md.js` defines the format.
2. If it has visualisers, write `content/NN.viz.js` and place `::: viz id` in the lesson. New view types go in `engine/viz/` and are registered in `engine/viz/index.js`.
3. Set `ready` to 1 in `content/index.js`.
4. `npm run record`, then **read the recorded output** in `content/outputs/NN.json` and compare it with every explanation.
5. `npm run check`, `npm run check:ui`, `npm run check:firefox`. Look at screenshots at 375px and 1280px too.
6. Commit, push, wait for the workflow, then check that `version.json` on the live site has the new commit.

Useful while working: `node tools/check.mjs 02` and `node tools/ui-check.mjs 02` check one module.

## Owner's rules (short form)
- Never write an output from memory. Never thin out later modules.
- Per module: 8+ drills, 10+ interview questions with follow-ups (junior, mid, senior), 5+ challenges with hidden tests, traps with code, JS vs Java notes, when to use and when not, summary, checklist. The check script enforces the counts.
- A mini project for each part goes in the last module of the part, under `# Project`.
- Simple, clear English. Explain each new term the first time.
- Modules 52 to 57 also need, for each solution: requirements, clarifying questions, naive version, improved version, edge cases, complexity, follow-ups, tests, and a timed "write it from memory" mode.
- For new features, check MDN or TC39 for current status, add a support note, and detect the feature.
- Separate what the spec guarantees from what V8 does.

## Decisions
- JS examples run in a Web Worker inside a sandboxed iframe: no page access, no network, stopped after 2 s of blocking or 10 s in total.
- HTML examples run in a sandboxed iframe. Loops get a time check added by Acorn.
- Recorded output comes from Chrome (or Node for `node` examples). Firefox is compared locally with `check:firefox`; wording differences are normal.
- The console prints objects in Node's style.
- Progress is stored under the single key `js_note:v1`, because all of the owner's GitHub Pages projects share one origin.
- Module splits: 16, 33, 37, 42, 50, 54, 55, 57 and 58 have a and b parts.
- CodeMirror is one bundled file. To rebuild it, see `vendor/README.md`.
- TypeScript for module 49: use 6.0.3 (the last JavaScript-based compiler). Version 7 is native and does not run in a browser.
- Bun and Deno are not installed. Text about them in module 51 must be marked as not run here.
- SharedArrayBuffer (module 33a): a service worker limited to one demo folder adds the COOP and COEP headers.

## Not built yet
- Visualiser views built so far: `stepper` (call stack and variables), `memory` (names, objects, reachability), `scriptload`, `domtree` (own check in `tools/viz-checks/`), `expression` (coercion steps), `text` (graphemes, code points, units, bytes), `float` (64 bits of a number), `arraylab` (what a method returns and whether it changes the array). The others are built with the first module that needs them.
- The "write it from memory" timer (module 52).
- Proxy objects in the console: printing one currently triggers its traps. Fix before module 28.

## Known problems
- In an HTML example, code that hangs without a loop (for example endless recursion through promises) can still freeze the tab.
- The Step button follows line order only. It does not draw queues or waiting time for async code.
- The Step view marks a `for...of` line once, not once per turn.
- Not tested: Safari, real phones, and screen readers. Phone width is tested in Chrome's device emulation.

## Parallel authors (since 30 December 2026)
Modules 12 to 58b are written by agents, each in a git worktree `.worktrees/W` on a local branch `part-W`. They follow `AUTHORING.md`, commit one module at a time ("Draft module NN: Title") and never push. The lead reads each draft, looks at the screenshots, then runs `tools/merge.sh part-W "NN MM" "Add modules ..."`, which merges, marks the modules ready, runs all checks and pushes.
| Wave | Branches |
|---|---|
| 1 | B1: 12, 13. B2: 14, 15, 16a, 16b. C1: 17, 18. C2: 19, 20, 21. D: 22, 23, 24. E: 25 to 28. F1: 29, 30, 31 |
| 2 | F2: 32, 33a, 33b. G1: 34, 35, 36. G2: 37a, 37b, 38. H1: 39, 40. H2: 41, 42a, 42b. I: 43 to 46 |
| 3 | J1: 47, 48, 49. J2: 50a, 50b, 51. K1: "write it from memory" mode, 52, 53. K2: 54a, 54b. K3: 55a, 55b, 56. K4: 57a, 57b. K5: 58a, 58b |

After merging K1, add its memory marker to the challenges of 54a to 57b. `git log main..part-W` shows what a branch has ready. New view types load by themselves from `engine/viz/NAME.js`, with a check in `tools/viz-checks/NAME.mjs`.
