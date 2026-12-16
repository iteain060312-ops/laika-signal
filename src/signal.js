// 감정 세 개 → 궤도가 이어진 신호 PNG (v: 세로 480x770, h: 가로 800x440)
// 깊은 감정일수록 크고, 선은 45도로만 꺾임. 궤도 원본은 orbits.json
const { Resvg } = require('@resvg/resvg-js');
const { orbits } = require('./orbits.json');
const { byId } = require('./keywords');

const cache = new Map();
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function soft(q, r0 = 34) {
  q = q.filter((p, i) => !i || dist(p, q[i - 1]) > 1);
  let s = `M${q[0]}`;
  for (let i = 1; i < q.length - 1; i++) {
    const [a, b, c] = [q[i - 1], q[i], q[i + 1]], l = dist(a, b), m = dist(b, c), r = Math.min(r0, l / 2, m / 2);
    const at = (t, n) => [(b[0] + (t[0] - b[0]) * r / n).toFixed(1), (b[1] + (t[1] - b[1]) * r / n).toFixed(1)];
    s += `L${at(a, l)}Q${b} ${at(c, m)}`;
  }
  return s + `L${q[q.length - 1]}`;
}

function build(ids, orient) {
  const v = orient === 'v', W = v ? 480 : 800, H = v ? 770 : 440;
  const ks = [...new Set(ids)].map((id) => byId.get(id)).filter((k) => k && orbits[k.name]).slice(0, 3)
    .map((k) => ({ ...orbits[k.name], name: k.name })).sort((a, b) => a.d - b.d);
  const n = ks.length;
  const spots = (v
    ? { 1: [[240, 385]], 2: [[315, 190], [185, 530]], 3: [[320, 135], [145, 355], [315, 605]] }
    : { 1: [[400, 220]], 2: [[220, 150], [560, 265]], 3: [[145, 130], [370, 290], [640, 200]] })[n];
  const P = ks.map((k, i) => {
    const size = k.s * (v ? 0.98 : 0.8);
    return { k, x: spots[i][0], y: spots[i][1], size, r: size * 34 / 160 * (k.name === '분노' ? 1.18 : 1), rv: size * 34 / 160 * ({ 분노: 1.18, 긴장: 0.45 }[k.name] || 1) };
  });
  let defs = '', body = '';
  const line = (q, c, d, w = 6) => {
    const id = 'l' + defs.length, a = q[0], b = q[q.length - 1];
    defs += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a[0]}" y1="${a[1]}" x2="${b[0] + 0.1}" y2="${b[1] + 0.1}"><stop offset=".15" stop-color="${c}"/><stop offset=".85" stop-color="${d}"/></linearGradient>`;
    body += `<path d="${soft(q)}" fill="none" stroke="url(#${id})" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  // 궤도를 잇는 선
  for (let i = 0; i < n - 1; i++) {
    const a = P[i], b = P[i + 1], sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y);
    let q;
    if (v) { // 아래로 나가서 45도, 다음 궤도의 위로
      const y0 = a.y + a.rv, y1 = b.y - b.rv, dx = Math.abs(b.x - a.x), dy = y1 - y0;
      if (dy >= dx) { const e = (dy - dx) / 2; q = [[a.x, y0], [a.x, y0 + e], [b.x, y1 - e], [b.x, y1]]; }
      else { const d = Math.min(dy * 0.8, dx - b.r - 12); q = [[a.x, y0], [a.x, b.y - d], [a.x + sx * d, b.y], [b.x - sx * b.r, b.y]]; }
    } else {
      const x0 = a.x + a.r, x1 = b.x - b.r, dy = Math.abs(b.y - a.y), dx = x1 - x0;
      if (dx >= dy) { const e = (dx - dy) / 2; q = [[x0, a.y], [x0 + e, a.y], [x1 - e, b.y], [x1, b.y]]; }
      else { const d = Math.min(dx, dy) * 0.7; q = [[a.x, a.y + sy * a.rv], [a.x, b.y - sy * d], [a.x + d, b.y], [x1, b.y]]; }
    }
    line(q, a.k.c, b.k.c);
  }
  // 화면 밖에서 들어오고 나가는 선
  const f = P[0], z = P[n - 1];
  if (v) { line([[-10, f.y - 70], [f.x - f.r - 100, f.y - 70], [f.x - f.r - 30, f.y], [f.x - f.r, f.y]], f.k.c, f.k.c); line([[z.x, z.y + z.rv], [z.x, H + 10]], z.k.c, z.k.c); }
  else { line([[-10, f.y], [f.x - f.r, f.y]], f.k.c, f.k.c); line([[z.x, z.y + z.rv], [z.x, H + 10]], z.k.c, z.k.c); }
  // 곁가지
  const twig = (q, c, kind) => {
    const e = q[q.length - 1], pr = q[q.length - 2], l = dist(e, pr), u = [(e[0] - pr[0]) / l, (e[1] - pr[1]) / l];
    const w = kind ? [...q.slice(0, -1), [e[0] - u[0] * 8, e[1] - u[1] * 8]] : q;
    body += `<path d="${soft(w, 22)}" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`;
    if (kind === 1) body += `<circle cx="${e[0]}" cy="${e[1]}" r="7.5" fill="none" stroke="${c}" stroke-width="3.6"/>`;
    else if (kind === 2) [8, 5.5, 3.5].forEach((r, j) => { body += `<circle cx="${e[0] + u[0] * j * 17}" cy="${e[1] + u[1] * j * 17}" r="${r}" fill="${c}"/>`; });
    else body += `<circle cx="${e[0]}" cy="${e[1]}" r="8" fill="${c}"/>`;
  };
  if (v && n === 3) {
    const y = f.y - 70;
    twig([[70, y], [100, y - 30], [150, y - 30]], '#f2542e', 0);
    twig([[40, y], [76, y + 36], [76, y + 92]], '#4e76f4', 1);
    twig([[f.x, f.y + f.rv + 26], [f.x + 44, f.y + f.rv + 70], [f.x + 44, f.y + f.rv + 126]], '#4e76f4', 0);
    twig([[z.x, 742], [z.x - 40, 702], [z.x - 150, 702]], '#f59c48', 1);
    twig([[P[1].x, P[1].y + P[1].rv + 26], [P[1].x - 42, P[1].y + P[1].rv + 68], [P[1].x - 42, P[1].y + P[1].rv + 130]], '#f2d066', 2);
  }
  if (!v && n === 3) {
    twig([[30, f.y], [60, f.y + 30], [60, f.y + 90]], '#4e76f4', 1);
    twig([[z.x, 400], [z.x - 36, 364], [z.x - 100, 364]], '#f2d066', 2);
    twig([[z.x, 385], [z.x + 34, 351], [z.x + 90, 351]], '#f59c48', 1);
  }
  const dots = P.map((p) => {
    const s = p.size / 160;
    let g = p.k.g;
    // 설렘 원본에는 별자리가 없어서 같은 모양으로 채움
    if (p.k.name === '설렘') g += `<g stroke="${p.k.c}" stroke-opacity=".45" stroke-width="1.6" fill="none"><path d="M-30 -44L-48 -26V-44M30 -44L48 -26V-44M-48 28L-30 46"/></g><g fill="${p.k.c}" fill-opacity=".85"><circle cx="-30" cy="-44" r="3.4"/><circle cx="-48" cy="-26" r="3.4"/><circle cx="30" cy="-44" r="3.4"/><circle cx="48" cy="-26" r="3.4"/><circle cx="-48" cy="-44" r="2"/><circle cx="48" cy="-44" r="2"/><circle cx="-48" cy="28" r="3.4"/><circle cx="-30" cy="46" r="2.4"/></g>`;
    return `<g transform="translate(${p.x} ${p.y}) scale(${s})">${g}</g>`;
  }).join('');
  let scan = '';
  for (let y = 0; y < H; y += 5) scan += `M0 ${y}H${W}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><rect width="${W}" height="${H}" fill="#07090d"/><path d="${scan}" stroke="#fff" stroke-opacity=".035" stroke-width="1.5"/>${body}${dots}</svg>`;
}

function render(ids, orient = 'v') {
  const key = orient + ids.join('-');
  if (cache.has(key)) return cache.get(key);
  const buf = new Resvg(build(ids, orient), { font: { loadSystemFonts: false } }).render().asPng();
  if (cache.size > 400) cache.clear();
  cache.set(key, buf);
  return buf;
}
module.exports = { render, build };
