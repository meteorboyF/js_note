// The jQuery versions that a page example can ask for: lib=jquery3, lib=jquery4, or lib=jquery3and4 (both, as jq3 and jq4). Used by the site and by the checks.
const FILES = { jquery3: 'jquery-3.8.0.min.js', jquery4: 'jquery-4.1.0.min.js' };
/** read(fileName) returns the text of a file in vendor/jquery. */
export async function libCode(lib, read) {
  if (!lib) return '';
  if (lib === 'jquery3and4') return `${await read(FILES.jquery3)}\n;window.jq3=jQuery.noConflict(true);\n${await read(FILES.jquery4)}\n;window.jq4=jQuery.noConflict(true);`;
  if (!FILES[lib]) throw new Error('Unknown lib: ' + lib); return read(FILES[lib]);
}
