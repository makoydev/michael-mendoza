// The evening itself: where you stand, where you point, what is in the binoculars, and how your eyes are doing.
{
const $ = id => document.getElementById(id), T = THREE, root = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// start: where the view opens. limit: how far it can be pushed. Units are metres for the city and degrees for the sky.
const PLACES = {
  mbs: { name: 'Marina Bay Sands', start: [-8, 118], limit: [-900, 880, -70, 300], expo: 4, shim: .0011 },
  moon: { name: 'The Moon', start: [.07, 0], limit: [-.6, .6, -.6, .6], expo: 1.5, shim: .0009 },
  birds: { name: 'Kingfishers', start: [-.02, .02], limit: [-.62, .62, -.5, .42], expo: 1.25, shim: .0003 },
  orion: { name: 'Orion Nebula', start: [0, -.07], limit: [-2.4, 2.4, -2.4, 2.4], expo: 7, shim: .0003, faint: 1 },
  pleiades: { name: 'Pleiades', start: [.22, -.02], limit: [-2, 2, -2, 2], expo: 7, shim: .0003, faint: 1 },
  jupiter: { name: 'Jupiter', start: [0, 0], limit: [-1, 1, -1, 1], expo: 3.4, shim: .0008 } };
const st = { mode: 'bench', place: 'mbs', eps: ['xw-10', 'svb-15'], two: false, slot: 0, far: 12000, focus: 0, life: null, screens: {} };
try { Object.assign(st, JSON.parse(localStorage.getItem('giant-bt') || '{}'), { mode: 'bench', focus: 0 }); } catch { /* a private window simply starts fresh */ }
const asked = new URLSearchParams(location.search).get('look'); if (Object.hasOwn(PLACES, asked)) st.place = asked; // a link can choose what to look at first
if (!PLACES[st.place]) st.place = 'mbs'; st.eps = st.eps.map((e, i) => EP[e] ? e : ['xw-10', 'svb-15'][i]);
const keep = () => { try { localStorage.setItem('giant-bt', JSON.stringify({ place: st.place, eps: st.eps, two: st.two, far: st.far, screens: st.screens })); } catch { /* nothing to do */ } };

// from close by, the middle of the view would be the gap between two towers, so it opens on the rooms under the SkyPark instead
const startOf = id => id === 'mbs' && st.far <= 3000 ? [40, 189] : PLACES[id].start.slice();
st.life = false;                                                       // it always opens on the whole circle; life size is a choice
if (!st.screens || typeof st.screens !== 'object') st.screens = {};

let gl, optics, city, heavens, bench, W = 0, H = 0, ratio = 1, quality = 1, ready = false;
let aim = startOf(st.place), push = [0, 0], lean = 0, leanTo = 0, dark = 0, clock = 20, sway = [0, 0], swayTo = [0, 0], dirty = true, backdrop = null;
let zoom = 0, zooming = false, gaze = [0, 0], byKeys = false;   // zoom: 0 whole circle, 1 life size. gaze: where in the circle you look, in degrees from its middle
const lens = [{ open: 0, blur: 0, slip: [0, 0] }, { open: 0, blur: 0, slip: [0, 0] }], moves = [];
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 3;
const move = (seconds, step, done, curve = ease) => { moves.push({ t: 0, d: calm.matches ? .001 : seconds, step, done, curve }); dirty = true; };
let sayT; const say = (text, ms = 4200) => { $('say').textContent = text; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), ms); };
const f1 = n => n >= 10 ? n.toFixed(0) : n.toFixed(1);

// ---------- how big a degree is on this screen ----------
// A browser cannot tell how wide a screen really is, so this starts from a guess and remembers what you set, for each screen.
const coarse = matchMedia('(pointer: coarse)'), screenKey = () => screen.width + 'x' + screen.height;
function guess() {
  const small = Math.min(screen.width, screen.height); if (coarse.matches) return small <= 500 ? { mm: .162, dist: 30 } : { mm: .19, dist: 40 };
  return screen.width >= 1900 ? { mm: 597 / screen.width, dist: 65 } : { mm: /Mac/.test(navigator.platform) ? .2 : 345 / screen.width, dist: 55 };
}
function viewer() { const g = guess(), s = st.screens[screenKey()] || {}; return { mm: s.dot > 0 ? s.dot * devicePixelRatio : g.mm, dist: s.dist > 0 ? s.dist : g.dist }; } // mm: width of one CSS pixel. dist: eye to screen in cm
const lifeDeg = () => { const s = viewer(); return s.dist * 10 * Math.PI / 180 / s.mm; };        // CSS pixels for one degree of what you see

// ---------- where things sit on the screen ----------
const caseTall = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--case'));
function fitted() {
  const phone = W <= 760, low = H <= 520 && W > H, foot = caseTall();
  const top = phone && !low ? 104 : low ? 8 : 20, bottom = phone && !low ? foot + (st.two ? 172 : H <= 700 ? 178 : 248) : foot + (low ? 4 : 10);
  const w = W, h = Math.max(120, H - top - bottom), cy = top + h / 2;
  // a 70 degree circle fills the free space, and every other eyepiece is drawn to the same scale
  if (!st.two) { const r = Math.min(w * (phone && !low ? .485 : .36), h / 2); return [{ x: W / 2, y: cy, r70: r }]; }
  const big = Math.max(...st.eps.map(e => EP[e].af)) / 70;            // side by side, the larger circle has to fit whole
  if (phone && !low && w / 4 - 5 > h / 4 - 5) { const r = Math.min(w / 4 - 5, h / 2) / Math.max(1, big); return [0, 1].map(i => ({ x: W * (.25 + i / 2), y: cy, r70: r, box: [W / 2 * i, top, W / 2, h] })); }
  if (phone && !low) { const r = Math.min(w * .48, h / 4 - 5) / Math.max(1, big); return [{ x: W / 2, y: top + h * .25, r70: r, box: [0, top, W, h / 2] }, { x: W / 2, y: top + h * .75, r70: r, box: [0, top + h / 2, W, h / 2] }]; }
  const l = low ? 130 : 300, right = low ? 290 : 110, half = (W - l - right) / 2, r = Math.min(half / 2 - 8, h / 2) / Math.max(1, big); return [0, 1].map(i => ({ x: l + half * (i + .5), y: cy, r70: r, box: [l + half * i, 0, half, H] }));
}
function panes() {
  const fit = fitted(); if (!zoom && !zooming) return fit;
  const life = lifeDeg() * 35, edge = st.two && fit[0].x < fit[1].x ? (fit[0].x + fit[1].x) / 2 : 0;
  return fit.map((p, i) => { const r = Math.pow(p.r70, 1 - zoom) * Math.pow(life, zoom), deg = r / 35 * zoom, box = edge && W > 760 ? (i ? [edge + 1, 0, W - edge - 1, H] : [0, 0, edge - 1, H]) : p.box && p.box[0] === 0 && i ? [0, p.box[1] + 2, p.box[2], p.box[3] - 2] : p.box;
    return { x: p.x - gaze[0] * deg, y: p.y + gaze[1] * deg, r70: r, box, cx: p.x, cy: p.y }; });
}
// how far you can look towards the rim: until a few degrees of black show past it
function rim() {
  const deg = lifeDeg(), af = Math.max(...(st.two ? st.eps : [st.eps[0]]).map(e => EP[e].af)) / 2, all = panes();
  let hw = 1e9, hh = 1e9; for (const p of all) { const [x, y, w, h] = p.box || [0, 0, W, H], low = Math.min(y + h, H - caseTall()); hw = Math.min(hw, p.cx - x, x + w - p.cx); hh = Math.min(hh, p.cy - y, low - p.cy); }
  return [Math.max(0, af + 3 - hw / deg), Math.max(0, af + 3 - hh / deg)];
}
// slide the picture by some pixels. Life size, your eye wanders first, and the binoculars move once it reaches the rim
function shove(dx, dy) {
  const ep = EP[st.eps[0]], R = panes()[0].r70 * ep.af / 70, s = half(ep) / R;
  if (zoom > .5) { const deg = lifeDeg(), [a, b] = rim(), want = [gaze[0] + dx / deg, gaze[1] + dy / deg], k = Math.max(1, Math.hypot(a ? want[0] / a : 0, b ? want[1] / b : 0));
    gaze = [a ? want[0] / k : 0, b ? want[1] / k : 0]; dx = (want[0] - gaze[0]) * deg; dy = (want[1] - gaze[1]) * deg; }
  aim[0] += dx * s; aim[1] += dy * s; clampAim(PLACES[st.place]);
}
function grow(to, seconds = 1.5) {
  for (let i = moves.length; i--;) if (moves[i].zoom) moves.splice(i, 1);
  const from = zoom; if (from === to) { zooming = false; return; } zooming = true;
  move(seconds, t => { zoom = from + (to - from) * t; }, () => { zoom = to; zooming = false; dirty = true; if (!to) gaze = [0, 0]; }); moves.at(-1).zoom = true;
}
// the part of the field that is on the screen, where 1 is the field stop
function crop(p, R) {
  const [x, y, w, h] = p.box || [0, 0, W, H], cut = (from, to) => to - from >= 2.1 ? [0, 1.05] : [(from + to) / 2, (to - from) / 2 * 1.04];
  const [cx, ex] = cut((x - p.x) / R, (x + w - p.x) / R), [cy, ey] = cut((p.y - y - h) / R, (p.y - y) / R); return [cx, cy, ex, ey];
}
const light = ep => Math.pow(Math.min(ep.exit, 6.5) / 1.745, 1.25);     // brightness of a wide scene, softened a little as the eye does
const half = ep => (st.place === 'mbs' ? Math.tan(ep.tf / 2 / 57.2958) * st.far : ep.tf / 2);

function drawEye(i, p, time) {
  const ep = EP[st.eps[i]], place = PLACES[st.place], l = lens[i], R = p.r70 * ep.af / 70 * ratio, still = calm.matches, lum = light(ep), win = crop(p, R / ratio);
  // while the view grows it keeps the same picture size, so nothing has to be set up again half way
  if (!zooming || !l.size) { const w = 2 * win[2] * R * quality, h = 2 * win[3] * R * quality, k = Math.min(1, Math.sqrt(2.6e6 / (w * h))); l.size = [w, h].map(v => Math.max(256, Math.ceil(v * k / 64) * 64)); }
  const s = optics.set(l.size[0], 'eye' + i, l.size[1]), near = Math.max(0, Math.min(2, Math.round(Math.log2(l.size[0] / win[2] / 1240))));
  if (st.place === 'mbs') city.render(gl, s.main, s.mirror, { aim, tf: ep.tf, win, far: st.far, time, still });
  else heavens.render(gl, s.main, st.place, { aim, tf: ep.tf, win, time, dark, lum, star: place.faint ? .85 + .4 * dark : 1, still });
  optics.spread(s, near);
  gl.setRenderTarget(null); if (p.box) { const [x, y, w, h] = p.box; gl.setScissor(x, H - y - h, w, h); gl.setScissorTest(true); }
  const power = ep.mag / 47;
  optics.look(s, null, { mid: [p.x * ratio, (H - p.y) * ratio], R, edge: ep.edge, glare: ep.glare, ghost: Math.max(0, ep.glare - .32) * 2, fringe: ep.edge * .7 + .08, blur: l.blur + Math.abs(st.focus) * .0006, expo: place.expo * (st.place === 'mbs' ? lum : 1), time: still ? 0 : time, shim: still ? 0 : place.shim * power ** 1.2 * (st.place === 'mbs' ? st.far / 8000 : 1), grain: .022, open_: l.open, slip: l.slip, win,
    soft: st.place === 'birds' ? .0011 * zoom : 1.3 / (ep.tf * 1800) }, near); // 82 mm of glass and a little moving air cannot show anything finer than about an arcsecond
  gl.setScissorTest(false);
}

// ---------- the bench: the binoculars against the blurred city ----------
const PRINT = `varying vec2 vQ;uniform sampler2D near_,far_;uniform vec2 zoom,shift;uniform float show;`;
let printer, front;
function makeBackdrop() {
  const s = optics.set(1024, 'bench'); city.render(gl, s.main, s.mirror, { aim: [0, 105], tf: 4.4, far: 8000, time: 20, still: true }); optics.spread(s);
  backdrop ||= [optics.target(1024), optics.target(1024)]; optics.pass(optics.bokeh, backdrop[1], { src: s.main.texture, r: .0085, ratio: 1 }); optics.pass(optics.bokeh, backdrop[0], { src: backdrop[1].texture, r: .0022, ratio: 1 });
}
function drawBench() {
  const w = Math.round(W * ratio), h = Math.round(H * ratio);
  if (!front || front.width !== w || front.height !== h) { front?.dispose(); front = optics.target(w, h, 4, true); }
  if (!backdrop) makeBackdrop();
  bench.pose(lean, W, H, sway); gl.setClearColor(0, 0); gl.setRenderTarget(front); gl.clear(); gl.render(bench.scene, bench.camera);
  printer ||= new T.ShaderMaterial({ vertexShader: FULL_VERT, depthTest: false, depthWrite: false, uniforms: { near_: { value: null }, far_: { value: null }, zoom: { value: new T.Vector2() }, shift: { value: new T.Vector2() }, show: { value: 1 } },
    fragmentShader: NOISE + FILM + PRINT + `void main(){vec4 a=texture2D(near_,vQ*.5+.5);vec2 u=vQ*zoom+shift;vec3 b=texture2D(far_,clamp(u*.5+.5,.001,.999)).rgb*3.1;
      b*=smoothstep(1.02,.80,abs(u.x))*.92+.08;vec3 c=film(b*(1.-a.a)+a.rgb*2.3);c*=1.-.42*dot(vQ*vec2(.62,.72),vQ*vec2(.62,.72));c+=(h1(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(c*show,1.);}` });
  const tall = H > W * 1.05, k = 1 - .55 * lean, zx = (tall ? .50 * Math.min(1, W / H * 1.9) : Math.min(.98, .56 * W / H)) * k; printer.uniforms.zoom.value.set(zx, zx * H / W); printer.uniforms.shift.value.set((tall ? .02 : .13) + sway[0] * .02, (tall ? -.10 : -.06) + sway[1] * .012);
  optics.pass(printer, null, { near_: front.texture, far_: backdrop[0].texture, show: 1 - Math.max(0, (lean - .55) / .45) });
}

// ---------- the loop ----------
let last = 0, acc = 0, slow = 0, seen = 0;
function frame(ms) {
  requestAnimationFrame(frame); if (!ready || document.hidden) { last = ms; return; }
  const dt = Math.min(.1, (ms - last) / 1000); last = ms; acc += dt;
  const busy = moves.length || dragging || turning || Math.hypot(...push) > .001 || held.size, eye = lean >= 1;
  // about thirty pictures a second for shimmer and water, sixty while something is being moved
  if (!dirty && !busy) { if (calm.matches || !eye) { if (Math.hypot(swayTo[0] - sway[0], swayTo[1] - sway[1]) < .002) { acc = 0; return; } } else if (acc < 1 / 31) return; }
  const step = acc; acc = 0; clock += step;
  if (eye) { slow = slow * .92 + step * .08; if (busy && slow > .030 && ++seen > 24 && quality > .55) { quality -= .15; seen = 0; } }
  for (const m of [...moves]) { m.t = Math.min(1, m.t + step / m.d); m.step(m.curve(m.t)); if (m.t >= 1) { moves.splice(moves.indexOf(m), 1); m.done?.(); } }
  if (eye) {
    const place = PLACES[st.place], s = half(EP[st.eps[0]]), pace = zoom > .5 ? 1.1 : 2.6; if (held.size) { byKeys = true; push[0] += ((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0)) * step * pace; push[1] += ((held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0)) * step * pace; }
    if (!dragging) { const R = panes()[0].r70 * EP[st.eps[0]].af / 70;
      if (byKeys) { aim[0] += push[0] * s * step; aim[1] += push[1] * s * step; const back = Math.exp(-step * 2.5); gaze = Math.hypot(...push) > .02 ? gaze.map(v => v * back) : gaze; } else if (push[0] || push[1]) shove(push[0] * R * step, push[1] * R * step);
      const k = Math.exp(-step * (calm.matches ? 30 : 4.2)); push = [push[0] * k, push[1] * k]; } clampAim(place);
    const goal = place.faint && lens[0].open > .5 ? 1 : place.faint ? dark : 0; dark = calm.matches ? goal : goal > dark ? Math.min(1, dark + step / 15) : Math.max(goal, dark - step * 2);
    gl.setRenderTarget(null); gl.setClearColor(0, 1); gl.clear(); panes().forEach((p, i) => drawEye(i, p, clock));
  } else { sway = sway.map((v, i) => v + (swayTo[i] - v) * Math.min(1, step * 4)); drawBench(); }
  dirty = false;
}
const clampAim = p => { const l = p.limit, s = half(EP[st.eps[0]]) * .3; aim[0] = Math.max(l[0] - s, Math.min(l[1] + s, aim[0])); aim[1] = Math.max(l[2] - s * .5, Math.min(l[3] + s, aim[1])); };

// ---------- things you do ----------
function open(i, from = .055, seconds = .9) { const l = lens[i], a = Math.random() * 6.28, far = [Math.cos(a) * .55, Math.sin(a) * .55]; if (calm.matches) { Object.assign(l, { open: 1, blur: 0, slip: [0, 0] }); dirty = true; return; }
  // the black clears first, then a hand finds focus, runs past it a little and comes back
  move(seconds * .7, t => { l.open = t; l.slip = far.map(v => v * (1 - t)); }, null, out); move(seconds * 1.5, t => { l.blur = Math.abs(from * Math.pow(1 - t, 1.6) * Math.cos(t * 5.2)); }, () => { l.blur = 0; }, t => t); }
function leanIn() { if (leanTo === 1 || !ready) return; leanTo = 1; clearTimeout(auto); st.mode = 'eye'; root.dataset.mode = 'lean'; lens.forEach(l => { l.open = 0; });
  move(1.7, t => { lean = Math.min(.9999, t); }, () => { lean = 1; root.dataset.mode = 'eye'; $('back').hidden = false; open(0, .07, 1.2); if (st.two) open(1, .07, 1.2); if (st.life) setTimeout(() => { if (leanTo && st.life) grow(1, 1.9); }, calm.matches ? 0 : 900); if (!hinted) { hinted = true; setTimeout(() => say(matchMedia('(pointer: coarse)').matches ? 'Drag to look around. Tap an eyepiece to swap it in.' : 'Drag to look around. Click an eyepiece to swap it in.', 6000), 1500); } }); show(); }
function leanOut() { if (!leanTo) return; leanTo = 0; move(.35, t => { lens.forEach(l => { l.open = Math.min(l.open, 1 - t); }); }, () => { grow(0, .001); zoom = 0; zooming = false; gaze = [0, 0]; lean = .9999; st.mode = 'bench'; root.dataset.mode = 'bench'; $('back').hidden = true; move(1.4, t => { lean = .9999 * (1 - t); }, () => { lean = 0; }); $('lean').focus({ preventScroll: true }); }); }
function pick(id) { const i = st.two ? st.slot : 0; if (st.eps[i] === id) return; st.focus = 0; turnTo(); const put = () => { st.eps[i] = id; seat(); show(); keep(); shove(0, 0); dirty = true; };
  if (lean < 1) { put(); return; } const l = lens[i], a = Math.random() * 6.28; move(.24, t => { l.open = 1 - t; l.slip = [Math.cos(a) * t * .5, Math.sin(a) * t * .5]; }, () => { put(); open(i); }); }
function point(id) { if (st.place === id) { aim = startOf(id); gaze = [0, 0]; push = [0, 0]; dirty = true; return; } const go = () => { st.place = id; aim = startOf(id); push = [0, 0]; gaze = [0, 0]; if (!PLACES[id].faint) dark = 0; show(); keep(); };
  if (lean < 1) { go(); return leanIn(); } move(.3, t => { lens.forEach(l => { l.open = 1 - t; }); }, () => { go(); open(0, .05); if (st.two) open(1, .05); if (PLACES[id].faint) setTimeout(() => say('Give your eyes a few seconds to get used to the dark.'), 900); }); }
function compare() { st.two = !st.two; st.slot = st.two ? 1 : 0; seat(); show(); keep(); if (st.two) { lens[1].open = 0; open(1); shove(0, 0); if (W > 760) say('One eyepiece in each side. Pick a side, then pick its eyepiece.', 5200); } dirty = true; }
function life(on = !st.life) { st.life = on; push = [0, 0]; if (lean >= 1) { lens.forEach(l => { l.size = null; }); grow(on ? 1 : 0); } show(); keep(); dirty = true;
  if (W <= 760) say(on ? 'As big as the real view, from ' + Math.round(viewer().dist) + ' cm away.' : 'The whole circle, about ' + smaller() + ' times smaller than the real view.');
  else if (on) say('Drag to look around. At the black rim, keep dragging and the binoculars move.', 6000); }
const smaller = () => { const n = lifeDeg() * 35 / fitted()[0].r70; return n >= 3 ? n.toFixed(0) : n.toFixed(1); };
const seat = () => bench.fit(EP[st.eps[0]], EP[st.eps[st.two ? 1 : 0]]);
let turn = 0; const turnTo = () => { $('focus').style.setProperty('--turn', (turn % 8).toFixed(1)); $('focus').setAttribute('aria-valuenow', Math.round(st.focus)); $('focus').setAttribute('aria-valuetext', Math.abs(st.focus) < 3 ? 'Sharp' : 'Out of focus by ' + Math.round(Math.abs(st.focus))); };
function twist(d) { turn += d; st.focus = Math.max(-100, Math.min(100, st.focus + d * .7)); turnTo(); dirty = true; }
let hinted = false, auto;

// ---------- the words ----------
function show() {
  root.toggleAttribute('data-two', st.two); $('compare').setAttribute('aria-pressed', st.two); $('compare').textContent = st.two ? 'Back to one' : 'Compare two'; $('away').hidden = st.place !== 'mbs'; $('far').value = st.far;
  for (const b of $('targets').children) b.setAttribute('aria-pressed', b.dataset.id === st.place);
  const ids = st.two ? st.eps : [st.eps[0]];
  $('slots').replaceChildren(...ids.map((id, i) => { const ep = EP[id], b = document.createElement(st.two ? 'button' : 'div'); b.className = 'slot'; const n = document.createElement('b'), s = document.createElement('span'), p = document.createElement('p'); n.textContent = ep.name + ' mm'; s.textContent = f1(ep.mag) + '\u00d7, ' + ep.tf.toFixed(2) + '\u00b0 of sky' + (st.place === 'mbs' ? ', ' + Math.round(2 * half(ep)) + ' m across' : ''); if (st.place !== 'mbs' && st.place !== 'birds') s.textContent = f1(ep.mag) + '\u00d7, ' + ep.tf.toFixed(2) + '\u00b0 of sky, ' + ep.exit.toFixed(1) + ' mm exit pupil'; if (st.place === 'birds') s.textContent = f1(ep.mag) + '\u00d7, ' + ep.tf.toFixed(2) + '\u00b0 across'; p.textContent = ep.note; b.append(n, s, p); if (st.two) { b.type = 'button'; b.setAttribute('aria-pressed', i === st.slot); b.setAttribute('aria-label', (i ? 'Right' : 'Left') + ' side: ' + ep.name + ' mm, ' + f1(ep.mag) + ' times'); b.onclick = () => { st.slot = i; show(); }; } return b; }));
  root.toggleAttribute('data-life', st.life); $('life').textContent = st.life ? 'Show whole circle' : 'Show life size';
  $('scale').firstChild.textContent = st.life ? 'Life size, if your eyes are ' + Math.round(viewer().dist) + ' cm from the screen. ' : 'Shrunk to fit. The real view looks about ' + smaller() + ' times bigger. ';
  const now = st.eps[st.two ? st.slot : 0]; for (const b of document.querySelectorAll('.ep')) { const on = b.dataset.id === now; if (on && b.getAttribute('aria-pressed') !== 'true' && b.offsetParent) { const c = $('case'), x = b.offsetLeft - c.clientWidth / 2 + 30; if (b.offsetLeft < c.scrollLeft + 40 || b.offsetLeft > c.scrollLeft + c.clientWidth - 100) c.scrollTo({ left: x, behavior: calm.matches ? 'auto' : 'smooth' }); } b.setAttribute('aria-pressed', on); }
}
function furnish() {
  $('targets').append(...Object.entries(PLACES).map(([id, p]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.textContent = p.name; b.onclick = () => point(id); return b; }));
  const todo = [];
  $('case').append(...FAMILIES.map(f => { const s = document.createElement('section'), row = document.createElement('div'), h = document.createElement('h2'); s.className = 'fam'; h.textContent = f.name;
    row.append(...f.eps.map(ep => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ep'; b.dataset.id = ep.id; b.setAttribute('aria-label', ep.name + ' mm, ' + f1(ep.mag) + ' times, ' + ep.af + ' degrees'); const n = document.createElement('span'); n.textContent = ep.fl; const c = document.createElement('canvas'); c.width = 116; c.height = 174; b.append(c, n); b.onclick = () => pick(ep.id); todo.push([ep, c]); return b; })); s.append(row, h); return s; }));
  // the pictures of the eyepieces are taken a few at a time, so nothing stalls
  const shoot = () => { for (let i = 0; i < 4 && todo.length; i++) { const [ep, c] = todo.shift(); c.getContext('2d').drawImage(bench.portrait(ep, 116, 174), 0, 0); } dirty = true; if (todo.length) setTimeout(shoot, 16); }; shoot();
  $('case').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $('case').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
}

// ---------- hands ----------
let dragging = null, turning = null; const held = new Set(), view = $('view');
view.addEventListener('pointerdown', e => { clearTimeout(auto); if (st.mode === 'bench') { leanIn(); return; } dragging = { x: e.clientX, y: e.clientY, t: performance.now() }; push = [0, 0]; byKeys = false; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => { if (st.mode === 'bench') { swayTo = [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2]; return; } if (!dragging) return;
  const R = panes()[0].r70 * EP[st.eps[0]].af / 70, dx = dragging.x - e.clientX, dy = e.clientY - dragging.y, now = performance.now(), gap = Math.max(8, now - dragging.t) / 1000; shove(dx, dy); push = [push[0] * .6 + dx / gap / R * .4, push[1] * .6 + dy / gap / R * .4]; dragging = { x: e.clientX, y: e.clientY, t: now }; dirty = true; });
const drop = () => { if (dragging && performance.now() - dragging.t > 90) push = [0, 0]; push = push.map(v => Math.max(-3, Math.min(3, v))); dragging = null; };
view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
view.addEventListener('wheel', e => { if (st.mode === 'eye') { e.preventDefault(); twist(-Math.sign(e.deltaY) * Math.min(9, Math.abs(e.deltaY) * .25)); } }, { passive: false });
const knob = $('focus'), along = e => getComputedStyle(knob).cursor === 'ew-resize' ? e.clientX : -e.clientY;
knob.addEventListener('pointerdown', e => { turning = { v: along(e) }; knob.setPointerCapture(e.pointerId); }); knob.addEventListener('pointermove', e => { if (turning) { const v = along(e); twist((v - turning.v) * (getComputedStyle(knob).cursor === 'ew-resize' ? 1 : -1)); turning.v = v; } }); for (const n of ['pointerup', 'pointercancel']) knob.addEventListener(n, () => { turning = null; });
knob.addEventListener('keydown', e => { const d = { ArrowUp: 4, ArrowRight: 4, ArrowDown: -4, ArrowLeft: -4 }[e.key]; if (d) { twist(d); e.preventDefault(); e.stopPropagation(); } });
const row = Object.keys(EP);
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || $('about').open || $('size').open || /SELECT/.test(e.target.tagName)) return; const onButton = e.target.tagName === 'BUTTON';
  if (e.key.startsWith('Arrow') && st.mode === 'eye' && !e.target.closest('#case')) { held.add(e.key); e.preventDefault(); }
  else if (e.key.startsWith('Arrow') && e.target.closest('.ep')) { const all = [...document.querySelectorAll('.ep')], n = all.indexOf(e.target.closest('.ep')) + (/Right|Down/.test(e.key) ? 1 : -1); all[n]?.focus(); e.preventDefault(); }
  else if (/^[+=]$/.test(e.key) || e.key === '-') { const n = row.indexOf(st.eps[st.two ? st.slot : 0]) + (e.key === '-' ? -1 : 1); if (row[n]) pick(row[n]); }
  else if (/^[fg]$/i.test(e.key) && st.mode === 'eye') twist(/f/i.test(e.key) ? -4 : 4); else if (/^c$/i.test(e.key) && st.mode === 'eye') compare(); else if (/^l$/i.test(e.key) && st.mode === 'eye') life(); else if (e.key === 'Escape') leanOut(); else if (e.key === 'Enter' && !onButton && st.mode === 'bench') leanIn(); });
addEventListener('keyup', e => held.delete(e.key)); addEventListener('blur', () => held.clear());
$('lean').onclick = leanIn; $('back').onclick = leanOut; $('compare').onclick = compare; $('life').onclick = () => life(); $('notes').onclick = () => { clearTimeout(auto); $('about').showModal(); }; $('far').onchange = e => { const near = st.far <= 3000; st.far = +e.target.value; if (near !== st.far <= 3000) { aim = startOf(st.place); gaze = [0, 0]; } show(); keep(); dirty = true; };

// ---------- telling it how big your screen is, with a bank card ----------
const CARD = [85.6, 53.98], upright = () => W < 560;
function measure() { const s = viewer(), card = $('card'), [w, h] = upright() ? [CARD[1], CARD[0]] : CARD; card.style.width = w / s.mm + 'px'; card.style.height = Math.min(h / s.mm, upright() ? 150 : 1e4) + 'px';
  $('cardsize').value = Math.log(1 / s.mm); $('dist').value = s.dist; $('distout').textContent = Math.round(s.dist) + ' cm'; }
function setScreen(more) { const s = viewer(); st.screens[screenKey()] = { dot: s.mm / devicePixelRatio, dist: s.dist, ...more }; measure(); show(); keep(); shove(0, 0); lens.forEach(l => { l.size = null; }); dirty = true; }
$('cardsize').oninput = e => setScreen({ dot: 1 / Math.exp(+e.target.value) / devicePixelRatio }); $('dist').oninput = e => setScreen({ dist: +e.target.value });
$('forget').onclick = () => { delete st.screens[screenKey()]; measure(); show(); keep(); shove(0, 0); dirty = true; };
for (const b of document.querySelectorAll('.setscreen')) b.onclick = () => { clearTimeout(auto); $('about').close(); $('cardhow').textContent = upright() ? 'Hold a bank card upright against the screen and move the slider until the outline is as wide as the card.' : 'Hold a bank card against the screen and move the slider until the outline is the same size.'; $('size').showModal(); measure(); };

function resize() { W = innerWidth; H = innerHeight; ratio = Math.min(devicePixelRatio || 1, W < 760 ? 2 : 1.6); if (!gl) return; gl.setPixelRatio(ratio); gl.setSize(W, H, false); lens.forEach(l => { l.size = null; }); if (ready) { show(); shove(0, 0); } dirty = true; }
addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { dirty = true; });

async function begin() {
  resize();
  try { gl = new T.WebGLRenderer({ canvas: view, antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl.capabilities.isWebGL2) throw Error('no WebGL 2'); }
  catch { const p = document.createElement('p'); p.id = 'sorry'; p.textContent = 'This needs WebGL 2 to draw the view, and this browser has it switched off or does not have it. A current version of Chrome, Safari, Edge or Firefox will work.'; root.append(p); return; }
  gl.autoClear = false; view.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; say('The graphics stopped. Reload the page to carry on.', 60000); });
  resize(); const pic = u => new Promise((ok, no) => new T.TextureLoader().load(u, t => { t.anisotropy = 8; ok(t); }, undefined, no));
  const [moon, birds] = await Promise.all([pic('images/moon.jpg').catch(() => null), pic('images/kingfishers.jpg').catch(() => null)]); await document.fonts?.load('600 40px Barlow').catch(() => {});
  optics = new Optics(gl); city = new City(); heavens = new Heavens({ moon, birds }); bench = new Bench(gl, optics); seat(); furnish(); show(); ready = true; requestAnimationFrame(frame);
  // left alone, you lean in by yourself
  if (calm.matches) leanIn(); else auto = setTimeout(leanIn, 4600);
}
begin();
}
