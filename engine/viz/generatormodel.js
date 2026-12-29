// Turns the recorded steps of a program with ONE generator into what the generator view draws.
// def.gen = [first line, last line] of the generator function; every call to it looks like g.next(...), g.return(...) or g.throw(...).
const inside = (s, from) => { let d = 0; for (let i = from; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && --d === 0) return s.slice(from + 1, i); } return ''; };
export function callOn(line) { const m = /\bg\.(next|return|throw)\(/.exec(line); return m ? { how: m[1], arg: inside(line, m.index + m[0].length - 1) } : null; }
export const createdOn = (def) => def.code.split('\n').findIndex((l) => /^const g = /.test(l)) + 1;
export function states(def, trace) {
  const L = def.code.split('\n'), [a, b] = def.gen, born = createdOn(def); let call = null, wait = null, before = 0, ran = [], vars = {}, state = 'none', at = null, out = null;
  return trace.map((s) => {
    const inGen = s.line !== null && s.line >= a && s.line <= b;
    if (wait) { call = wait; wait = null; out = null; } // the call written in the previous step has started
    if (inGen) { ran.push(s.line); vars = s.stack[s.stack.length - 1].vars; state = 'running'; at = null; }
    else {
      if (call && !call.over) { // the call has come back to the caller
        const last = s.out.length > before ? s.out[s.out.length - 1] : ''; out = last; call.over = true;
        if (/done: false/.test(last)) { state = 'paused'; at = ran[ran.length - 1]; } else state = 'finished';
      }
      if (state === 'none' && (s.line === null || s.line > born)) state = 'new';
      const c = s.line && callOn(L[s.line - 1]);
      if (c) { wait = { ...c, over: false }; before = s.out.length; }
    }
    return { ...s, inGen, gen: { state, at, vars }, sent: call && { how: call.how, arg: call.arg }, got: out };
  });
}
