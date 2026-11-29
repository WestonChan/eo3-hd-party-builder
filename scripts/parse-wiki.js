// Parses the EO3 skill tables out of the saved Etrian Odyssey Wiki pages (CC BY-SA).
const fs = require('fs');
const path = require('path');

const CLASS_ORDER = ['sovereign', 'gladiator', 'hoplite', 'buccaneer', 'ninja', 'monk', 'zodiac', 'wildling', 'arbalist', 'farmer', 'shogun', 'yggdroid'];
const CLASS_NAME = { sovereign: 'Sovereign', gladiator: 'Gladiator', hoplite: 'Hoplite', buccaneer: 'Buccaneer', ninja: 'Ninja', monk: 'Monk', zodiac: 'Zodiac', wildling: 'Wildling', arbalist: 'Arbalist', farmer: 'Farmer', shogun: 'Shogun', yggdroid: 'Yggdroid' };

function unwrapTemplates(s) {
  let prev;
  do { prev = s; s = s.replace(/\{\{\s*nowrap\s*\|([^{}]*)\}\}/gi, '$1'); } while (s !== prev);
  return s;
}
function clean(s) {
  s = unwrapTemplates(s);
  s = s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  s = s.replace(/'''?/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
  s = s.replace(/&nbsp;/g, ' ');
  return s.split('\n').map(x => x.trim()).join('\n').trim();
}
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const slug = s => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// split a cell into [attrs, content]
function splitAttr(c) {
  const m = c.match(/^\s*((?:[a-z-]+\s*=\s*"[^"]*"\s*)+)\|(?!\|)(.*)$/is);
  if (m) return [m[1], m[2]];
  return ['', c];
}

function skillTable(text) {
  const h = text.search(/^==\s*Skill(?:s| Tree)\s*==\s*$/m);
  if (h < 0) throw new Error('no skill heading');
  const start = text.indexOf('{|', h);
  const end = text.indexOf('\n|}', start);
  return text.slice(start, end);
}

function parseTable(tbl) {
  const lines = tbl.split('\n').slice(1);
  const rows = [];
  let row = null;
  for (const raw of lines) {
    const line = raw.replace(/\r$/, '');
    if (/^\|-/.test(line)) { row = []; rows.push(row); continue; }
    if (!row) { row = []; rows.push(row); }
    if (/^[!|]/.test(line)) {
      const isHead = line[0] === '!';
      const body = line.slice(1);
      const parts = isHead ? body.split('!!') : body.split('||');
      for (const p of parts) {
        const [attrs, content] = splitAttr(p);
        const rs = attrs.match(/rowspan\s*=\s*"?(\d+)/i);
        row.push({ head: isHead, content, rowspan: rs ? +rs[1] : 1 });
      }
    } else if (row.length) {
      row[row.length - 1].content += '\n' + line;
    }
  }
  // resolve rowspans into a 5-column grid (Skill, Description, Type, Requires, Extra)
  const grid = [];
  const pending = {};
  for (const r of rows) {
    if (!r.length) continue;
    if (r[0].head && /^\s*Skill\s*$/i.test(clean(r[0].content))) continue; // header row
    if (r.every(c => c.head)) continue;
    const out = new Array(5).fill(null);
    let ci = 0;
    for (const cell of r) {
      while (ci < 5 && pending[ci] && pending[ci].left > 0) { out[ci] = pending[ci].value; pending[ci].left--; ci++; }
      if (ci >= 5) break;
      out[ci] = cell.content;
      if (cell.rowspan > 1) pending[ci] = { left: cell.rowspan - 1, value: cell.content };
      ci++;
    }
    while (ci < 5 && pending[ci] && pending[ci].left > 0) { out[ci] = pending[ci].value; pending[ci].left--; ci++; }
    grid.push(out.map(x => x === null ? '' : x));
  }
  return grid;
}

function parseClass(file) {
  const text = fs.readFileSync(file, 'utf8');
  const grid = parseTable(skillTable(text));
  return grid.map(([nameCell, desc, type, req, extra]) => {
    const nm = clean(nameCell).split('\n').map(x => x.trim()).filter(Boolean);
    const ds = nm[0];
    const hdMatch = nm.slice(1).join(' ').match(/^\((.*)\)$/);
    const hd = hdMatch ? hdMatch[1].trim() : '';
    const reqClean = clean(req);
    const pre = /^-+$/.test(reqClean.replace(/\s/g, '')) || !reqClean ? [] : reqClean.split('\n').map(x => {
      const m = x.trim().match(/^(.*?)\s*Lv\.?\s*(\d+)$/i);
      return m ? [m[1].trim(), +m[2]] : ['??' + x.trim(), 0];
    });
    const ex = clean(extra);
    const ml = ex.match(/Max\.?\s*Lv\.?\s*(\d+)/i);
    return { ds, hd, d: clean(desc), type: clean(type), pre, extra: ex, m: ml ? +ml[1] : 10 };
  });
}

function loadWiki(dir) {
  return CLASS_ORDER.map(id => ({ id, name: CLASS_NAME[id], rows: parseClass(path.join(dir, id + '.wiki')) }));
}

module.exports = { loadWiki, norm, slug, clean, CLASS_ORDER };

if (require.main === module) {
  const W = loadWiki(process.argv[2]);
  for (const c of W) {
    console.log('## ' + c.name + ' (' + c.rows.length + ')');
    for (const r of c.rows) console.log(`- ${r.ds}${r.hd ? ' [' + r.hd + ']' : ''} | max${r.m} | ${r.type} | pre:${r.pre.map(p => p.join(' ')).join(' + ')} | ${r.extra.replace(/\n/g, ' / ')}`);
  }
}
