// Uses the offline notes app like a person would, in Chrome: save, reload, offline, conflicts, a lost answer, back and forward, two tabs.
import { serve } from '../serve.mjs';
const J = JSON.stringify;
export async function notesApp({ chrome, ok }) {
  const srv = await serve(), url = srv.base + 'content/demos/42b-notes/index.html', p = await chrome.page(url), pages = [p];
  const HELP = `window.$=(i)=>document.getElementById(i);window.type=(i,v)=>{$(i).value=v;$(i).dispatchEvent(new Event('input'))};window.server=()=>JSON.parse(localStorage['jsnote-demo-42b:server']);window.titles=()=>[...document.querySelectorAll('#list a')].map(a=>a.firstChild.data).sort();0`;
  const ready = async (x = p) => { await x.until(`document.getElementById('status')?.textContent!=='Loading'&&document.readyState==='complete'`); await x.eval(HELP); }, synced = (x = p) => x.until(`/are on the server/.test($('status').textContent)`), is = async (expr, want, what, x = p) => { let got; for (let i = 0; i < 40; i++) { got = await x.eval(expr); if (J(got) === J(want)) break; await new Promise((r) => setTimeout(r, 50)); } ok(J(got) === J(want), `${what}: ${J(got)} instead of ${J(want)}`); };
  const online = (on) => p.eval(`$('online').checked!==${on}&&$('online').click();0`), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    await ready(); await p.eval(`localStorage['js_note:v1']='{"keep":1}';0`);
    await p.eval(`$('new').click();0`); await p.until(`!$('editor').hidden`); await p.eval(`type('title','Milk');type('text','2 litres');0`); await wait(400); await synced(); const id = await p.eval(`new URLSearchParams(location.search).get('note')`);
    await is(`server().notes['${id}'].text`, '2 litres', 'the server has the note');
    await p.goto('about:blank'); await p.goto(url + '?note=' + id); await ready(); await is(`[$('title').value,$('text').value]`, ['Milk', '2 litres'], 'the note is there after a reload, opened from the URL');
    await online(false); await p.eval(`type('text','3 litres');0`); await wait(500); await is(`/1 change waits/.test($('status').textContent)`, true, 'an offline change waits'); await is(`server().notes['${id}'].text`, '2 litres', 'the server does not know it');
    await p.goto('about:blank'); await p.goto(url + '?note=' + id); await ready(); await is(`$('text').value`, '3 litres', 'an offline change survives a reload'); await online(true); await synced(); await is(`server().notes['${id}'].text`, '3 litres', 'the change arrives later');
    // conflict: both sides changed. Try all three answers.
    for (const [choice, text, count] of [['mine', 'mine mine', 1], ['theirs', null, 1], ['both', null, 2]]) {
      await online(false); await p.eval(`type('text','mine ${choice}');0`); await wait(500); await p.eval(`$('other').click();0`); await online(true); await p.until(`!$('conflict').hidden`); const theirs = await p.eval(`server().notes['${id}'].text`); ok(theirs.includes('another device') && (await p.eval(`$('theirs').textContent`)).includes(theirs), `${choice}: the other version is shown`);
      await is(`/two devices/.test($('status').textContent)`, true, `${choice}: the status names the conflict`); ok((await p.eval(`$('text').value`)) === 'mine ' + choice, `${choice}: my text was lost`); await p.eval(`document.querySelector('[data-choice=${choice}]').click();0`); await p.until(`$('conflict').hidden`); await synced(); await wait(400); await is(`server().notes['${id}'].text`, text ?? theirs, `${choice}: the server`); await is(`$('text').value`, text ?? theirs, `${choice}: the page`); await is(`titles().length`, count, `${choice}: number of notes`);
    }
    await is(`Object.values(server().notes).map(n=>n.title+'|'+n.text).filter(t=>/my copy/.test(t))`, ['Milk (my copy)|mine both'], 'keep both sends the copy');
    // the answer gets lost, then the user is offline once, then edits again: no conflict with ourselves
    await p.eval(`$('lose').click();type('text','lost answer');0`); await p.until(`server().notes['${id}'].text==='lost answer'&&/waits/.test($('status').textContent)`); await online(false); await p.eval(`type('text','after the loss');0`); await wait(600); await online(true); await synced(); await is(`[server().notes['${id}'].text,$('conflict').hidden]`, ['after the loss', true], 'a lost answer makes no conflict');
    // URL state
    await p.eval(`type('search','copy');0`); await is(`titles()`, ['Milk (my copy)'], 'search'); await is(`new URLSearchParams(location.search).get('q')`, 'copy', 'the search is in the URL'); await p.eval(`document.querySelector('#list a').click();0`); await is(`$('title').value`, 'Milk (my copy)', 'open by a click');
    await p.eval(`history.back();0`); await is(`$('title').value`, 'Milk', 'back'); await p.eval(`history.forward();0`); await is(`$('title').value`, 'Milk (my copy)', 'forward'); await p.eval(`type('search','');0`);
    // two tabs
    const q = await chrome.page(url); pages.push(q); await ready(q); await p.eval(`type('title','Second tab');0`); await is(`titles()`, ['Milk', 'Second tab'], 'the other tab shows the change', q); await synced();
    // deleted here, changed there: the text wins
    await online(false); const id2 = await p.eval(`new URLSearchParams(location.search).get('note')`); await p.eval(`$('other').click();$('delete').click();0`); await is(`titles()`, ['Milk'], 'deleted here'); await wait(200); await online(true); await is(`titles()`, ['Milk', 'Second tab'], 'a note that was changed elsewhere comes back');
    await synced(); await p.eval(`document.querySelector('#list a[href*="${id2}"]').click();0`); await p.until(`!$('editor').hidden`); await p.eval(`$('delete').click();0`); await synced(); await is(`server().notes['${id2}'].deleted`, true, 'delete arrives'); await is(`titles()`, ['Milk'], 'the list after deleting');
    await p.eval(`$('new').click();0`); await p.until(`$('title').value==='New note'`); await p.eval(`type('title','<img src=x onerror=alert(1)>');0`); await wait(500); ok(!(await p.eval(`document.querySelector('#list img')`)), 'HTML in a title is shown as text');
    ok((await p.eval(`localStorage['js_note:v1']`)) === '{"keep":1}', 'the progress key was changed'); await p.eval(`$('wipe').click();0`); await wait(400); await ready(); await is(`[titles().length,Object.keys(localStorage).filter(k=>/42b/.test(k)).length]`, [0, 0], 'wipe removes everything');
    const m = await chrome.page(url, { width: 375, height: 800, mobile: true, dark: true }); pages.push(m); await ready(m); await m.eval(`$('new').click();0`); await m.until(`!$('editor').hidden`); ok((await m.eval('document.documentElement.scrollWidth-innerWidth')) <= 0, 'too wide on a phone');
    for (const x of pages) ok(!x.errors.length, 'page errors: ' + J(x.errors));
    if (process.env.SHOT) { await p.eval(`$('new').click();0`); await p.until(`!$('editor').hidden`); await p.eval(`type('title','Shopping');type('text','milk\\nbread');0`); await wait(500); await synced(); await online(false); await p.eval(`type('text','milk and tea');0`); await wait(500); await p.eval(`$('other').click();0`); await online(true); await p.until(`!$('conflict').hidden`); await p.shot(process.env.SHOT); await m.shot(process.env.SHOT.replace('.png', '-m.png')); await p.eval(`$('wipe').click();0`); await wait(300); }
  } finally { for (const x of pages) await x.close(); srv.close(); }
}
