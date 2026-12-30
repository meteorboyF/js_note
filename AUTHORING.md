# How to write a module

Read this file, then `content/07.md` (a language module) or `content/11.md` with `content/11.viz.js` (a page module) completely. They set the depth and the tone. Your module must be as deep as they are: about 35 to 50 KB. **Never thin out a module.**

## The reader
A computer science student who knows Java and basic OOP and wants to go from zero to excellent at JavaScript, for real work and interviews. "I don't want to only understand topics. I want to be able to code them."

## Language
- Simple, clear English. Short sentences. Common words. Explain each new term the first time it appears, in bold.
- Speak to the reader as "you". No jokes that need explaining, no filler, no hype, no em dashes.
- Say where JavaScript differs from Java when it helps (`::: java`).
- Point to other modules as "module 22". Links to modules look like `[closures](#/m/22/learn)`.

## Every module must have
1. Intro under `# Learn`: why it matters, then `::: model` with an analogy **and where the analogy breaks**.
2. Explanation from basic to deep, with many small runnable examples.
3. At least one visualiser where something happens step by step.
4. Tips and every common trap, each with code. When to use it in real code and when not.
5. At least 8 drills (aim for 12), 5 quiz questions (aim for 6) where each wrong option says why it is wrong.
6. At least 5 coding challenges from easy to hard (aim for 7), with hints, hidden edge cases, an explained solution and its complexity. The starter must FAIL its tests.
7. At least 10 interview questions (aim for 12) with a model answer and likely follow-ups **with answers**, marked junior, mid, senior.
8. `# Summary` (one page, a table plus bullets), `# Checklist` ("can you do this without looking?", 10 items), `# Glossary`.
9. The last module of a part also has `# Project`: goal, rules, functions or features, a good order of work, a runnable starting point, a complete runnable solution inside `::: details One possible solution`, the decisions explained, and ways to go further.
10. Modules 52 to 57 also need, for each main solution: requirements, clarifying questions, naive version, improved version, edge cases, complexity, follow-ups, tests.

## Accuracy
- **Never write an output from memory.** Do not state a printed result in the text unless an example prints it. Run `tools/author.sh NN`, read every recorded output, and compare it with every sentence, comment, drill explanation, quiz option and interview answer. If they disagree, one of them is wrong: find out which.
- Separate what the language standard guarantees from what V8 does (`::: spec`). Correct popular oversimplifications, such as "primitives live on the stack", "let is not hoisted", "CommonJS copies values", "setTimeout 0 runs immediately".
- For new features, check status and support first. Browser data: `curl -s https://bcd.developer.mozilla.org/bcd/api/v0/current/PATH.json` (for example `javascript.builtins.Error.isError`), read `data.__compat.support`. Give versions "according to MDN's data (December 2026)" in a `::: note`. Detect the feature in the example so that it does not crash where it is missing.
- If browsers or Node differ, show both. If a result is not deterministic, say so and mark the example `vary`.
- Networking and storage demos must work without a backend. Use a mock and say that it is a mock. The sandboxes have no network, an opaque origin, no cookies, no localStorage, no IndexedDB and no service worker. Never weaken the sandbox. If a real demo needs one of these, use a local page under `content/demos/NN-name/` that works on GitHub Pages under a sub-path, link to it, and add it to your module's check if you can.
- Attacks (module 48) are shown only inside the sandbox, always with the fix.

## Format
See `engine/md.js` for the parser. `# Learn`, `# Drills`, `# Quiz`, `# Challenges`, `# Interview`, `# Project`, `# Summary`, `# Checklist`, `# Glossary`.
- ```` ```js run id=x title="..." ```` runs in a Web Worker (no `document`). ```` ```js node id=x ```` was run in Node 22 and shows its output. It can have `=== file NAME` parts; the first part is then `main.cjs`, or `main.mjs` with `mode=module`. ```` ```html play id=x title="..." ```` is a real page, with `=== css`, `=== js` and `=== file a.js` parts and `lib=jquery3` or `lib=jquery4`. ```` ```text ```` is static. Other languages without a flag (`ts`, `json`, `bash`, `html`, `css`) are static too.
- Flags: `crash` (it must end with an uncaught error), `vary` (output can differ), `stops` (killed as an endless loop), `mode=module`, `wait=ms` (keep listening that long after the end).
- Example ids are unique in the whole module, also drills and project code. Do not write "wrong/right" outputs in code comments.
- Callouts: `::: trap|tip|java|note|spec|model|use|details Title` ... `:::`. They can be nested, and can contain tables and code. `::: viz id` is one line without a close.
- In tables, write `\|` for a pipe, also in code. Only headings, `-` and `1.` lists, tables, bold, *italic*, code and links exist. Links must start with `https://` or `#/`.
- Drills: `## id | Title | easy|mid|senior`, one code fence (```` ```js run ```` or ```` ```html play ````), then the explanation. The reader types the console output, so keep it short, deterministic and equal in Chrome and Firefox. Optional answer options: `- [x] text :: why`.
- Challenges: `## id | Title | easy|mid|hard`, prompt, then fences `js starter`, `js solution`, `js tests` (for pages: `html starter`, `html solution`, `js tests`), then `### Hint` parts and `### Explain`. Tests use `test`, `hidden`, `eq(actual, expected)`, `ok(value, message)`, `throws(fn)`, `logs()`, `wait(ms)` and `source`; test functions can be async. Reader functions are plain global functions.
- Interview: `## junior | Question`, answer, then `### Follow-up` with its answer.

## Visualisers (`content/NN.viz.js`)
Reuse a type if it fits:
- `stepper`: code, call stack, variables, console. `steps: [[line, sentence], ..., [null, sentence]]`. The sentence is shown **before** that line runs. The check compares the lines with a real trace, so write your guess, run it, and correct it from the message.
- `memory`: the same, but shows names, objects, references and what garbage collection could remove.
- `expression`: coercion steps. `domtree`: a DOM tree after each line. `text`, `float`, `arraylab`, `scriptload`: see modules 05, 06, 08, 01.

For a new type NAME, create `engine/viz/NAME.js` with `export function NAME(def)` that returns an element (use `player()` from `player.js`: Next, Back, Play, speed and arrow keys come with it), an optional `export const css = '...'`, and pure logic in its own file so that Node can import it. It loads by itself. You **must** also write `tools/viz-checks/NAME.mjs`, which compares the view with real execution (look at `domtree.mjs`). An event-loop view must match what the browser really prints. Label simplified models as simplified.
- Yellow (`var(--now)`, text `var(--now-ink)`) means "running now" or "just changed". Colours: `--ink --dim --bg --panel --line --now-soft --ok --bad --link`. It must work at 375px, in light and dark, by keyboard, and with prefers-reduced-motion. Give the view a stable height, so that the buttons do not jump. Prefix your CSS classes with the type name. Never run reader code in the main page.

## Work flow
1. Write `content/NN.md` and `content/NN.viz.js`.
2. `tools/author.sh NN` runs everything and prints the real outputs. Compare them with your text.
3. `node tools/look.mjs NN visualise 3` and other tabs, then open the PNGs in `.shots/` and look at them, at both widths.
4. `tools/author.sh NN full` must end with `code:0 page:0 firefox:0`. If only Firefox differs for a real reason, explain the difference in the lesson and mention it in your report.
5. Do not edit `content/index.js`, `content/search.json`, `content/glossary.json`, `PROGRESS.md`, or another module. Keep changes to shared engine files small and additive.

## The "write it from memory" mode (modules 52 to 57)
Every challenge of these modules needs one more fence, next to `js starter`, `js solution` and `js tests`. It holds the code that the reader sees when the attempt starts: only names and signatures, no logic and no helpful comments.

````
```js memory
function myBind(fn, thisArg, ...bound) {
}
```
````

- For a page challenge, write `html memory` with the same `=== css` and `=== js` parts as the starter.
- This fence turns the mode on. The page then shows a button "Write it from memory". The reader picks 10, 20, 30 or 45 minutes, or no limit. The prompt stays visible. The hints, the solution and the reader's normal code are hidden, and the same tests run. Attempts, passes and the best time are saved in the progress store (`memory` in `engine/store.js`).
- So the prompt must say everything that the tests need. Do not put requirements only in the starter or in a hint.
- The memory code must be valid and must fail the tests. `tools/check.mjs` checks this, and also that no challenge in modules 52 to 57 is without the fence. `tools/ui-check.mjs` plays one full attempt per module.
