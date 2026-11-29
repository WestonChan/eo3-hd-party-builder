// Parses the EO3 skill pages saved from etrianodyssey.wiki (CC BY-SA 4.0).
// Each skill is a {{#invoke:SkillTable|skill_table ...}} block with per-level values.
const fs = require('fs');
const path = require('path');

const CLASS_ORDER = ['sovereign', 'gladiator', 'hoplite', 'buccaneer', 'ninja', 'monk', 'zodiac', 'wildling', 'arbalist', 'farmer', 'shogun', 'yggdroid'];
const CLASS_NAME = { sovereign: 'Sovereign', gladiator: 'Gladiator', hoplite: 'Hoplite', buccaneer: 'Buccaneer', ninja: 'Ninja', monk: 'Monk', zodiac: 'Zodiac', wildling: 'Wildling', arbalist: 'Arbalist', farmer: 'Farmer', shogun: 'Shogun', yggdroid: 'Yggdroid' };

const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const slug = s => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

function stripRefs(s) {
  return s.replace(/<ref[^>]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
}
function clean(s) {
  s = stripRefs(s);
  s = s.replace(/\{\{EO3HD\}\}/g, 'EO3 HD').replace(/\{\{EO3\}\}/g, 'EO3');
  s = s.replace(/\{\{[^{}]*\}\}/g, '');
  s = s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  s = s.replace(/\[https?:\/\/\S+\s+([^\]]*)\]/g, '$1');
  s = s.replace(/'''?/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
  s = s.replace(/&nbsp;/g, ' ').replace(/&times;/g, '×').replace(/&amp;/g, '&');
  return s.split('\n').map(x => x.trim()).join('\n').trim();
}
function notes(s) {
  return clean(s).split('\n').filter(Boolean).map(l => {
    const m = l.match(/^(\*+)\s*(.*)$/);
    if (!m) return l;
    return (m[1].length > 1 ? '   ◦ ' : '• ') + m[2];
  }).join('\n');
}
const list = s => (s || '').split(';').map(x => clean(x)).filter(x => x !== '');

function blocks(text) {
  const out = [];
  const parts = text.split('{{#invoke:SkillTable|skill_table');
  for (const part of parts.slice(1)) {
    const end = part.search(/\n\}\}[ \t]*(\n|$)/);
    const body = end >= 0 ? part.slice(0, end) : part;
    const fields = {};
    let key = null;
    for (const line of body.split('\n')) {
      const m = line.match(/^\|([a-z0-9_]+)=(.*)$/);
      if (m) { key = m[1]; if (!(key in fields)) fields[key] = m[2]; else key = '__dup'; continue; }
      if (key && key !== '__dup') fields[key] += '\n' + line;
    }
    out.push(fields);
  }
  return out;
}

function toSkill(f, problems, where) {
  const name = clean(f.skill_name || '');
  const original = clean(f.skill_name_original || '');
  const max = parseInt(clean(f.max_level || '10'), 10);
  const rows = [];
  const tp = list(f.tp_cost);
  if (tp.length) rows.push(['TP cost', tp]);
  for (let i = 1; i <= 12; i++) {
    if (!f['param' + i]) continue;
    const label = clean(f['param' + i]);
    const type = clean(f['param' + i + '_type'] || '');
    const vals = list(f['param' + i + '_value']).map(v => (type && /^[+-]?[\d.]+$/.test(v) ? v + type : v));
    rows.push([label, vals]);
  }
  for (const [label, vals] of rows) {
    if (vals.length !== max) problems.push(`${where} ${name}: "${label}" has ${vals.length} values for max level ${max}`);
  }
  const pre = list(f.prereq), preLv = list(f.prereq_level).map(x => parseInt(x, 10));
  if (pre.length !== preLv.length) problems.push(`${where} ${name}: prereq/level count mismatch`);
  const part = clean(f.body_parts || '');
  return {
    name, original, jp: clean(f.skill_name_jp || ''),
    type: clean(f.skill_type || ''),
    desc: clean(f.skill_desc || ''),
    notes: notes(f.desc_notes || ''),
    max, rows,
    pre: pre.map((p, i) => [p, preLv[i]]),
    part: /^arm/i.test(part) ? 'Arms' : /^leg/i.test(part) ? 'Legs' : /^head/i.test(part) ? 'Head' : '',
    stats: clean(f.skill_stats || ''),
  };
}

function loadEoWiki(dir) {
  const problems = [];
  const classes = CLASS_ORDER.map(id => ({
    id, name: CLASS_NAME[id],
    skills: blocks(fs.readFileSync(path.join(dir, id + '.wiki'), 'utf8')).map(f => toSkill(f, problems, CLASS_NAME[id])),
  }));
  const common = blocks(fs.readFileSync(path.join(dir, 'common-skills.wiki'), 'utf8')).map(f => toSkill(f, problems, 'Common'));
  return { classes, common, problems };
}

module.exports = { loadEoWiki, norm, slug, clean, CLASS_ORDER };

if (require.main === module) {
  const W = loadEoWiki(process.argv[2]);
  for (const c of [...W.classes, { name: 'Common', skills: W.common }]) {
    console.log('## ' + c.name + ' (' + c.skills.length + ')');
    for (const s of c.skills) console.log(`- ${s.name}${s.original ? ' [' + s.original + ']' : ''} | max${s.max} | ${s.type} | ${s.part || '-'} | ${s.stats || '-'} | pre:${s.pre.map(p => p.join(' ')).join(' + ')} | ${s.rows.map(r => r[0] + '=' + r[1][0] + '..' + r[1][r[1].length - 1]).join('; ')}`);
  }
  console.log(W.problems.length ? 'PROBLEMS:\n' + W.problems.join('\n') : 'no problems');
}
