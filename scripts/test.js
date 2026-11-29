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
  addEventListener() {}, innerWidth: 1280, innerHeight: 800,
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
  assert.strictEqual(run('BYID.antifire.s.n'), 'Fire Wall');
});
check('per-level values: every row has one value per level', () => {
  assert.ok(run('Object.values(BYID).every(({ s }) => s.g.every(([, v]) => v.length === s.m))'));
  assert.strictEqual(run('BYID.attack_order.s.g[0][0]'), 'TP cost');
  assert.strictEqual(run('BYID.white_flame.s.m'), 5);
  const t = run('levelTable(BYID.attack_order.s, 7)');
  assert.ok(t.includes('class="cur"') && t.includes('TP cost'), 'table highlights the current level');
});
check('requirement corrections applied, no self or circular requirements', () => {
  assert.strictEqual(run('JSON.stringify(BYID.rally_order.s.pre)'), '[["guard_order",5]]');
  assert.strictEqual(run('JSON.stringify(BYID.eagle_eye.s.pre)'), '[]');
  assert.ok(run('Object.values(BYID).every(({ s }) => s.pre.every(([p]) => p !== s.id))'));
});
check('build code round-trips, buff targets included', () => {
  assert.ok(run('(() => { const d = decode(encode()); return JSON.stringify(d.members) === JSON.stringify(state.members) && JSON.stringify(d.assign) === JSON.stringify(state.assign); })()'));
  assert.strictEqual(run('decode("EO3HD-not-a-code")'), null);
});
check('buff targets: ally, row, self and party', () => {
  // example: Sovereign (3) gives Fire Arms to the Gladiator (1), Attack Order to the front row (0, 1, 2)
  assert.deepStrictEqual(JSON.parse(run('JSON.stringify(targetsOf({ mi: 3, s: BYID.fire_arms.s }))')), [1]);
  assert.deepStrictEqual(JSON.parse(run('JSON.stringify(targetsOf({ mi: 3, s: BYID.attack_order.s }))')), [0, 1, 2]);
  assert.deepStrictEqual(JSON.parse(run('JSON.stringify(targetsOf({ mi: 1, s: BYID.berserker_vow.s }))')), [1]);
  assert.deepStrictEqual(JSON.parse(run('JSON.stringify(targetsOf({ mi: 4, s: BYID.pop_flares.s }))')), [0, 1, 2, 3, 4]);
  const glad = JSON.parse(run('JSON.stringify(received(1).map(e => e.s.id))'));
  for (const id of ['attack_order', 'guard_order', 'fire_arms', 'berserker_vow', 'pop_flares']) assert.ok(glad.includes(id), 'Gladiator should receive ' + id);
  assert.ok(!glad.includes('freeze_arms'));
  // moving the target to the back row moves the row buff with it
  assert.deepStrictEqual(JSON.parse(run('(() => { state.members[1].row = "B"; const t = targetsOf({ mi: 3, s: BYID.attack_order.s }); state.members[1].row = "F"; return JSON.stringify(t); })()')), [0, 2]);
});
check('every view and hover card renders', () => {
  run('renderAll(); state.view = "member"; renderOverview(); state.cov = { t: "el", k: "fire" }; renderOverview(); state.cov = null; state.view = "type"; renderOverview();');
  assert.ok(els.overview.innerHTML.length > 1000 && els['ed-body'].innerHTML.length > 1000 && els.formation.innerHTML.length > 200);
  assert.ok(els.formation.innerHTML.includes('data-tip="buffs"'), 'party cards show a buff count');
  assert.ok(els.overview.innerHTML.includes('data-act="assign"'), 'overview has buff target pickers');
  run('CL.forEach(c => c.skills.forEach(s => skillTip(s, { lv: 1 })))');
  const html = run('tipContent({ dataset: { tip: "buffs", to: "1" } })');
  assert.ok(html.includes('Fire Arms') && html.includes('Sovereign'), 'buff card lists each buff and who gives it');
  assert.ok(run('tipContent({ dataset: { tip: "ov", i: "3", w: "main", id: "fire_arms" } })').includes('Gladiator'), 'skill card names the buff target');
  assert.ok(run('tipContent({ dataset: { tip: "cov", t: "el", k: "fire" } })').includes('Fire damage'));
});
console.log(passed + ' checks passed');
