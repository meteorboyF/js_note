import { readFile, readdir } from 'node:fs/promises';
import { demoPages, sameCode } from './demo-pages.mjs';
import { notesApp } from './notes-app.mjs';
import { realtime } from './realtime.mjs';
export default async function ({ id, chrome, ok }) {
  await sameCode({ id, ok, example: 'mock-socket', mark: 'socket' });
  const md = await readFile(new URL(`../../content/${id}.md`, import.meta.url), 'utf8'), dir = new URL('../../content/demos/42b-notes/', import.meta.url); // the lesson shows every file of the project exactly
  for (const f of await readdir(dir)) { const shown = new RegExp('^```\\w+ file=' + f.replace('.', '\\.') + '\\n([\\s\\S]*?)\\n```$', 'm').exec(md)?.[1]; ok(shown === (await readFile(new URL(f, dir), 'utf8')).trimEnd(), `${f} in the lesson is not the file of the project`); }
  await demoPages({ chrome, ok, dir: 'content/demos/42b-navigation/', files: ['index.html'], left: 'return []' }); await realtime({ chrome, ok }); await notesApp({ chrome, ok });
}
