// Run from the project root:  node cleanup.mjs
import fs from 'node:fs';

function edit(file, change) {
  if (!fs.existsSync(file)) return console.log('NOT FOUND  ', file);
  const before = fs.readFileSync(file, 'utf8');
  const after = change(before);
  if (after === before) return console.log('NO CHANGE  ', file);
  fs.writeFileSync(file, after);
  console.log('CLEANED    ', file);
}

// Removes CSS selectors that use a class not listed in `keep`.
function prune(css, keep) {
  let out = '', i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) return out + css.slice(i);
    let depth = 1, end = open + 1;
    for (; end < css.length && depth; end++) {
      if (css[end] === '{') depth++;
      if (css[end] === '}') depth--;
    }
    const head = css.slice(i, open);
    const lead = head.match(/^(\s|\/\*[\s\S]*?\*\/)*/)[0];
    const sel = head.slice(lead.length);
    const body = css.slice(open + 1, end - 1);
    out += lead;
    if (/^@(media|supports)/.test(sel)) {
      const inner = prune(body, keep);
      if (inner.includes('{')) out += `${sel}{${inner}}`;
    } else if (sel.startsWith('@')) {
      out += `${sel}{${body}}`;
    } else {
      const live = sel.split(',').filter((s) =>
        [...s.matchAll(/\.([A-Za-z_][\w-]*)/g)].every((m) => keep.includes(m[1])));
      if (live.length) out += `${live.join(',').trim()} {${body}}`;
    }
    i = end;
  }
  return out;
}
const css = (file, classes) => edit(file, (s) => prune(s, classes.split(' ')));
const pages = 'frontend/src/pages';

// 1. Unused CSS
css(`${pages}/Staff/styles/Dashboard.module.css`,
  'head headRight datePill bell dot stats stat statIcon blue purple gold cols panel panelHead tableWrap table empty side actions action alert payGrid');
css(`${pages}/Login/components/LoginForm/LoginForm.module.css`,
  'card head headIcon form field error row remember submit');
css(`${pages}/Landing/components/Contact/Contact.module.css`,
  'section head grid list item icon label warn map mapFrame mapBtn');

// 2. Hidden hero image
edit(`${pages}/Landing/components/Hero/Hero.jsx`, (s) => s
  .replace(/import bg from '[^']*background\.png';\r?\n/, '')
  .replace(/[ \t]*<img className=\{styles\.mobileArt\}[^>]*\/>\r?\n/, ''));
edit(`${pages}/Landing/components/Hero/Hero.module.css`, (s) =>
  s.replace(/\.mobileArt\s*\{[^}]*\}\r?\n?/, ''));

// 3. Small leftovers
edit('models/certificateModel.js', (s) =>
  s.replace(/export const setIssuedPdf =[\s\S]*?\[fileId, requestId\]\);\r?\n(\r?\n)?/, ''));
edit(`${pages}/Request/components/FuneralRequest/FuneralRequest.jsx`, (s) =>
  s.replace(' className={base.remind}', ''));
edit('frontend/src/data/certificates.js', (s) => s
  .replace(/\/\/ ---- Marriage Booking[^\n]*\n/, '')
  .replace(/\/\/ TODO: real wedding time slots[^\n]*\n/, ''));

// 4. Extra .gitkeep files
for (const d of ['config', 'controllers', 'middleware', 'models', 'routes', 'services', 'utils']) {
  const f = `${d}/.gitkeep`;
  if (fs.existsSync(f) && fs.readdirSync(d).length > 1) {
    fs.unlinkSync(f);
    console.log('DELETED    ', f);
  }
}
