// The reader sees the code without the show(...) lines. show(box, { Box: text }) prints one picture; boxes that are not named keep their last text.
export const shown = (code) => code.split('\n').filter((l) => !/^\s*show\(/.test(l)).join('\n');
export const prelude = (boxes) => `const show = (() => { const last = ${JSON.stringify(Object.fromEntries(boxes.map((b) => [b, ''])))}; return (on, now = {}) => { Object.assign(last, now); console.log(JSON.stringify({ on, ...last })); }; })();\n`;
