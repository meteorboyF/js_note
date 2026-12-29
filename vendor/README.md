# Third-party code

| Library | Version | Licence |
|---|---|---|
| CodeMirror | 6.0.2 (bundle; exact packages in `codemirror/package-lock.json`) | MIT |
| Acorn | 8.19.2 | MIT |
| jQuery | 3.8.0 and 4.1.0 | MIT |

To rebuild CodeMirror, copy `codemirror/package-lock.json` and `entry.js` to an empty folder, then run
`npm init -y`, install the versions in the lock file, and
`npx esbuild entry.js --bundle --format=esm --minify --target=es2022 --outfile=codemirror-6.0.2.js`.
