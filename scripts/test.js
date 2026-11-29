// Runs the page script against a stub DOM and checks the core rules.
// Usage: node scripts/test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dataJs = fs.readFileSync(path.join(ROOT, 'data', 'skills.js'), 'utf8');
const start = html.lastIndexOf('<script>');
const js = html.slice(start + 8, html.indexOf('</script>', start));

const els = {};
const el = id => els[id] || (els[id] = { id, innerHTML: '', textContent: '', hidden: true, value: '', focus() {}, select() {}, setAttribute() {}, classList: { contains: () => false } });
const ctx = {
  document: { getElementById: el, addEventListener() {}, activeElement: null },
  matchMedia: () => ({ matches: false }),
  btoa: s => Buffer.from(s, 'binary').toString('base64'),
  atob: s => Buffer.from(s, 'base64').toString('binary'),
  escape, unescape, navigator: {}, console, setTimeout, clearTimeout,
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(dataJs, ctx);
vm.runInContext(js, ctx);
const run = code => vm.runInContext(code, ctx);

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok -', name); }

check('12 classes, 19 skills each, 7 common skills', () => {
  assert.strictEqual(run('CL.length'), 12);
  assert.ok(run('CL.every(c => c.skills.length === 19)'));
  assert.strictEqual(run('COMMON.length'), 7);
});
check('every prerequisite points at a skill in the same class', () => {
  assert.ok(run('CL.every((c, ci) => c.skills.every(s => s.pre.every(([p]) => BYID[p] && BYID[p].ci === ci)))'));
});
check('example party fits its SP', () => {
  assert.ok(run('state.members.every(m => m.c >= 0 && spSpent(m) <= spTotal(m))'));
});
check('SP total: level + 2 + retirement + 5 with a subclass', () => {
  assert.strictEqual(run('(() => { const m = blankMember("F"); setClass(m, CLIDX.monk); m.lv = 50; m.rt = 6; setSub(m, CLIDX.zodiac); return spTotal(m); })()'), 50 + 2 + 10 + 5);
});
check('raising a skill raises its prerequisites; lowering prunes', () => {
  const r = run('(() => { const g = blankMember("F"); setClass(g, CLIDX.gladiator); setLevel(g, "main", "blade_rave", 3); const a = JSON.stringify(g.k); setLevel(g, "main", "sword_mastery", 4); return [a, JSON.stringify(g.k)]; })()');
  assert.deepStrictEqual(JSON.parse(r[0]), { blade_rave: 3, sword_mastery: 10, rush: 5 });
  assert.deepStrictEqual(JSON.parse(r[1]), { sword_mastery: 4, rush: 5 });
});
check('subclass gets full levels (Shogun/Buccaneer can reach Swashbuckling)', () => {
  const k = run('(() => { const m = blankMember("F"); setClass(m, CLIDX.shogun); setSub(m, CLIDX.buccaneer); setLevel(m, "sub", "swashbuckling", 10); return JSON.stringify(m.ks); })()');
  assert.deepStrictEqual(JSON.parse(k), { swashbuckling: 10, rapier_mastery: 8, gun_mastery: 8 });
});
check('subclass cannot learn the class skill', () => {
  const k = run('(() => { const m = blankMember("F"); setClass(m, CLIDX.monk); setSub(m, CLIDX.zodiac); setLevel(m, "sub", "ether_mastery", 3); return JSON.stringify(m.ks); })()');
  assert.strictEqual(k, '{}');
});
check('Yggdroid cannot be a subclass but can have one', () => {
  assert.strictEqual(run('(() => { const m = blankMember("F"); setClass(m, CLIDX.monk); setSub(m, CLIDX.yggdroid); return m.s; })()'), -1);
  assert.strictEqual(run('(() => { const m = blankMember("F"); setClass(m, CLIDX.yggdroid); setSub(m, CLIDX.arbalist); return m.s; })()'), run('CLIDX.arbalist'));
});
check('HD names shown where the wiki gives them', () => {
  assert.strictEqual(run('BYID.kagenui.s.n'), 'Shadow Bind');
  assert.strictEqual(run('BYID.kaishaku.s.n'), 'Execution');
});
check('build code round-trips', () => {
  assert.ok(run('JSON.stringify(decode(encode())) === JSON.stringify(state.members)'));
  assert.strictEqual(run('decode("EO3HD-not-a-code")'), null);
});
check('every view renders', () => {
  run('renderAll(); state.view = "member"; renderOverview(); state.cov = { t: "el", k: "fire" }; renderOverview(); state.cov = null; state.view = "type";');
  assert.ok(els.overview.innerHTML.length > 1000 && els['ed-body'].innerHTML.length > 1000 && els.formation.innerHTML.length > 200);
  run('CL.forEach(c => c.skills.forEach(s => detail(s, 1, s.m)))');
});
console.log(passed + ' checks passed');
