// The things you can hold: eyepieces and the binoculars themselves, built in 3D and lit by the city behind them.
// One unit is 100 mm.
(() => {
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
// body width, height above the barrel, eyecup width, eye lens width, colour of the lettering, how the grip is cut
const SHAPE = {
  xw: [.60, .84, .58, .36, '#d9efe0', 'diamond'], morph: [.54, .74, .50, .38, '#e8e8ea', 'bands'], delos: [.56, .92, .52, .36, '#7fd08a', 'ribs'], nag: [.48, .62, .44, .30, '#7fd08a', 'ribs'], eth: [.63, 1.06, .58, .40, '#7fd08a', 'ribs'],
  delite: [.46, .78, .42, .28, '#7fd08a', 'ribs'], uff: [.52, .74, .48, .32, '#dfe6ee', 'ribs'], pan: [.44, .52, .42, .30, '#7fd08a', 'ribs'], zoom: [.55, .86, .48, .30, '#e8e8ea', 'bands'], stock: [.46, .62, .44, .30, '#e8e8ea', 'ribs'], svb: [.45, .58, .42, .28, '#d8b04a', 'ribs'] };

const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
const bumps = {
  ribs: () => paint(64, 8, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#000'); l.addColorStop(.3, '#fff'); l.addColorStop(.7, '#fff'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, w, h); }),
  diamond: () => paint(64, 64, (g, w) => { const d = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const a = Math.abs((x + y) % w / w - .5) * 2, b = Math.abs((x - y + w) % w / w - .5) * 2, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.min(a, b) * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }),
  bands: () => paint(8, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, 18); }) };

window.Bench = class {
  constructor(renderer, optics) {
    this.r = renderer; this.optics = optics;
    const env = new T.Scene(), room = new T.Mesh(new T.SphereGeometry(50, 32, 24), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;
      float box(vec2 q,vec2 c,vec2 s,float e){vec2 d=abs(q-c)-s;return smoothstep(e,0.,max(d.x,d.y));}
      void main(){vec3 n=normalize(p);float a=atan(n.x,-n.z);vec3 c=mix(vec3(.010,.009,.012),vec3(.004,.005,.010),smoothstep(0.,.8,n.y));
      c+=vec3(1.7,.92,.44)*exp(-pow((n.y-.02)/.075,2.))*(.35+.65*smoothstep(1.7,.0,abs(a)))*(.6+.4*sin(a*23.)*sin(a*41.));
      c+=vec3(.55,.62,.80)*box(vec2(a,n.y),vec2(-1.75,.42),vec2(.24,.40),.16)*1.5;
      c+=vec3(.9,.75,.6)*box(vec2(a,n.y),vec2(1.55,.35),vec2(.07,.5),.08)*1.5;
      c+=vec3(.34,.38,.48)*box(vec2(n.x,n.z),vec2(.0,.15),vec2(.34,.20),.25)*step(.0,n.y)*.8;
      c+=vec3(1.,.16,.07)*box(vec2(abs(a),n.y),vec2(2.75,-.30),vec2(.16,.08),.2)*.30;
      gl_FragColor=vec4(c,1.);}` }));
    env.add(room); const pm = new T.PMREMGenerator(renderer); this.env = pm.fromScene(env, .012).texture;
    const M = o => new T.MeshPhysicalMaterial({ envMap: this.env, ...o });
    this.m = { black: M({ color: 0x0b0b0c, metalness: .55, roughness: .36 }), satin: M({ color: 0x141416, metalness: .7, roughness: .42 }), rubber: M({ color: 0x0c0c0d, metalness: 0, roughness: .74 }), chrome: M({ color: 0xc9cace, metalness: 1, roughness: .17 }), brass: M({ color: 0xb68a45, metalness: 1, roughness: .28 }),
      white: M({ color: 0xd9d8d4, metalness: 0, roughness: .34, clearcoat: .7, clearcoatRoughness: .12, bumpScale: .0016, bumpMap: paint(256, 256, (g, w) => { const d = g.createImageData(w, w); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 110 + Math.random() * 60; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }) }),
      lens: M({ color: 0x020203, metalness: 0, roughness: .02, clearcoat: 1, clearcoatRoughness: 0, specularColor: new T.Color(.45, 1, .72), envMapIntensity: 2.2 }) };
    this.m.white.bumpMap.repeat.set(5, 5);
    this.grip = {}; for (const k in bumps) { const t = bumps[k](); t.repeat.set(k === 'ribs' ? 44 : k === 'diamond' ? 46 : 1, k === 'ribs' ? 1 : k === 'diamond' ? 7 : 5); this.grip[k] = M({ color: 0x0d0d0e, metalness: 0, roughness: .66, bumpMap: t, bumpScale: k === 'bands' ? .012 : .010 }); }
    this.made = {}; this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(11, 1, 1, 200); this.build();
  }
  lathe(points, mat, seg = 72) { const m = new T.Mesh(new T.LatheGeometry(points.map(p => new T.Vector2(...p)), seg), mat); return m; }
  eyepiece(ep) {
    if (this.made[ep.id]) return this.made[ep.id];
    const [w, h0, cup, eye, ink, grip] = SHAPE[ep.fam.id], g = new T.Group(), h = h0 * (.86 + .14 * Math.min(1.6, Math.pow(12 / ep.fl, .5))), R = w / 2, C = cup / 2, E = Math.min(eye / 2, C - .05), B = .1585;
    g.add(this.lathe([[0, -.30], [B - .02, -.30], [B, -.285], [B, -.17], [B - .007, -.16], [B - .007, -.10], [B, -.09], [B, .0]], this.m.chrome));
    const y1 = h * .13, y2 = h * .30, y3 = h * .62, y4 = h * .74;
    g.add(this.lathe([[B, 0], [R * .72, .004], [R * .80, .02], [R * .97, y1 - .02], [R, y1], [R, y2 - .012], [R - .008, y2]], this.m.black));
    const sleeve = this.lathe([[R - .006, y2], [R + .006, y2 + .012], [R + .006, y3 - .012], [R - .006, y3]], this.grip[grip]); g.add(sleeve);
    g.add(this.lathe([[R - .010, y3], [R - .004, y3 + .008], [R - .004, y4 - .02], [R - .02, y4], [C + .006, y4 + .012]], this.m.satin));
    // the rubber eyecup, and the glass sunk inside it
    g.add(this.lathe([[C + .002, y4 + .008], [C + .008, y4 + .03], [C, h - .03], [C - .012, h - .006], [C - .028, h], [C - .040, h - .010], [E + .03, h - .055], [E + .008, h - .06]], this.m.rubber));
    const dome = []; for (let i = 0; i <= 12; i++) { const q = i / 12; dome.push([E * 1.02 * (1 - q) + 1e-4, h - .062 + .022 * (1 - (1 - q) ** 2)]); } g.add(this.lathe(dome, this.m.lens));
    // lettering painted round the body, where there is room for it
    const name = ep.fam.name.toUpperCase(), size = ep.fl + ' mm', ring = paint(1536, 96, (c, W, H) => { c.fillStyle = ink; c.textBaseline = 'middle'; for (let i = 0; i < 2; i++) { const x = W * (i * .5 + .045); c.font = '600 40px Barlow, Helvetica, Arial, sans-serif'; c.fillText(name.length > 16 ? name.slice(0, 16) : name, x, 30); c.font = '700 44px Barlow, Helvetica, Arial, sans-serif'; c.fillText(size + '  ' + ep.af + '\u00b0', x, 74); } });
    const tall = (y4 - y3) * .92, band = new T.Mesh(new T.CylinderGeometry(R - .001, R - .001, tall, 72, 1, true), new T.MeshPhysicalMaterial({ map: ring, transparent: true, envMap: this.env, roughness: .5, emissive: 0xffffff, emissiveMap: ring, emissiveIntensity: .05, depthWrite: false }));
    band.position.y = (y3 + y4) / 2 - .004; band.rotation.y = -1.02; g.add(band);
    g.userData = { top: h }; return this.made[ep.id] = g;
  }
  // a rounded box, bevelled all round
  slab(w, h, d, r, mat) { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, 1.5708); s.absarc(-x, y, r, 1.5708, 3.1416); s.absarc(-x, -y, r, 3.1416, 4.7124); s.absarc(x, -y, r, 4.7124, 6.2832); const b = Math.min(.05, r * .6), g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 10 }); g.translate(0, 0, -(d - 2 * b) / 2); return new T.Mesh(g, mat); }
  tube(points, mat) { const m = this.lathe(points, mat, 96); m.rotation.x = -Math.PI / 2; return m; }
  build() {
    const s = this.scene, bt = this.bt = new T.Group(), m = this.m; this.seats = [];
    for (const k of [-1, 1]) {
      const o = new T.Group(); o.position.x = k * .575;
      // tube, dew shield and objective, pointing away from you; y of the profile runs forward
      o.add(this.tube([[.44, -.1], [.47, -.06], [.47, 2.3]], m.white)); o.add(this.tube([[.47, 2.26], [.525, 2.28], [.53, 2.31], [.53, 3.5], [.522, 3.52]], m.white)); o.add(this.tube([[.532, 2.42], [.538, 2.43], [.538, 2.52], [.532, 2.53]], m.satin)); o.add(this.tube([[.522, 3.5], [.542, 3.51], [.542, 3.60], [.50, 3.61], [.50, 3.2]], m.satin));
      o.add(this.tube([[.475, -.16], [.50, -.14], [.50, .10], [.475, .12]], m.satin)); o.add(this.tube([[.472, .95], [.482, .96], [.482, 1.02], [.472, 1.03]], m.chrome));
      // prism housing at the back
      const box = this.slab(.98, .92, .82, .20, m.white); box.position.set(-k * .02, .03, .52); o.add(box); const plate = this.slab(.80, .74, .06, .16, m.satin); plate.position.set(-k * .02, .03, .95); o.add(plate);
      for (const [a, b] of [[-.3, -.27], [.3, -.27], [-.3, .3], [.3, .3]]) { const q = new T.Mesh(new T.CylinderGeometry(.032, .032, .02, 20), m.chrome); q.rotation.x = Math.PI / 2; q.position.set(a - k * .02, b + .03, .985); o.add(q); }
      // the 45 degree arm: focuser, holder and lock screw
      const arm = new T.Group(); arm.position.set(-k * .14, .28, .62); arm.rotation.x = Math.PI / 4;
      arm.add(this.lathe([[.0, 0], [.33, 0], [.33, .22], [.31, .24]], m.white)); const ring = this.lathe([[.31, .23], [.355, .25], [.355, .44], [.31, .46]], this.grip.ribs); arm.add(ring);
      arm.add(this.lathe([[.27, .45], [.27, .56], [.255, .575], [.17, .58]], m.satin)); arm.add(this.lathe([[.272, .485], [.278, .49], [.278, .51], [.272, .515]], m.brass));
      const screw = new T.Group(), stem = new T.Mesh(new T.CylinderGeometry(.018, .018, .12, 16), m.chrome), knob = new T.Mesh(new T.CylinderGeometry(.05, .05, .07, 28), this.grip.ribs); stem.rotation.z = knob.rotation.z = Math.PI / 2; stem.position.x = k * .31; knob.position.x = k * .39; screw.add(stem, knob); screw.position.y = .515; arm.add(screw);
      const seat = new T.Group(); seat.position.y = .59; arm.add(seat); this.seats.push(seat); this.rings = [...(this.rings || []), ring]; o.add(arm); bt.add(o);
    }
    const bridge = this.slab(.5, .30, 1.5, .08, m.satin); bridge.position.set(0, -.30, -.9); bt.add(bridge); const top = this.slab(.34, .16, .9, .06, m.satin); top.position.set(0, .34, -1.0); bt.add(top);
    const grip = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0, .40, -1.35), V(0, .78, -1.28), V(0, .92, -1.0), V(0, .78, -.72), V(0, .40, -.65)]), 40, .062, 16), m.rubber); bt.add(grip);
    // fork and tripod
    const base = this.slab(.62, .26, 1.1, .1, m.satin); base.position.set(0, -.62, -.75); bt.add(base);
    for (const k of [-1, 1]) { const p = this.slab(.10, 1.25, .40, .05, m.black); p.position.set(k * 1.2, -.42, -.75); bt.add(p); const n = new T.Mesh(new T.CylinderGeometry(.17, .17, .16, 40), this.grip.ribs); n.rotation.z = Math.PI / 2; n.position.set(k * 1.32, 0, -.75); bt.add(n); }
    const bar = this.slab(2.6, .16, .42, .06, m.black); bar.position.set(0, -1.02, -.75); bt.add(bar); const post = this.lathe([[.0, -5], [.22, -5], [.22, -1.6], [.34, -1.55], [.34, -1.25], [.26, -1.2], [.26, -1.05]], m.satin); post.position.z = -.75; bt.add(post);
    for (const a of [.5, 2.6, 4.7]) { const leg = new T.Mesh(new T.CylinderGeometry(.11, .13, 7, 20), m.black); leg.position.set(Math.sin(a) * 1.35, -5, -.75 + Math.cos(a) * 1.35); leg.rotation.set(-Math.cos(a) * .36, 0, Math.sin(a) * .36, 'YXZ'); bt.add(leg); }
    bt.rotation.x = .02; s.add(bt);
    const city = new T.DirectionalLight(0xffb268, 1.5); city.position.set(-3, 1.6, -7); const cool = new T.DirectionalLight(0x9db4d8, .42); cool.position.set(-5, 6, 4); const torch = new T.PointLight(0xff3a1c, .26, 9, 2); torch.position.set(1.7, -.4, 3.2); s.add(city, cool, torch); this.torch = torch;
    // the bright little disc you see floating in a real eyepiece when light is coming through
    this.pupils = this.seats.map(seat => { const p = new T.Mesh(new T.CircleGeometry(.5, 32), new T.MeshBasicMaterial({ color: new T.Color(2.6, 1.75, 1.0), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); p.rotation.x = -Math.PI / 2; seat.add(p); return p; });
  }
  fit(left, right) { [left, right].forEach((ep, i) => { const seat = this.seats[i], had = seat.userData.ep; if (had === ep) return; seat.userData.ep = ep; seat.children.filter(c => c.userData.body).forEach(c => seat.remove(c)); const g = this.eyepiece(ep).clone(); g.userData = { body: true }; g.rotation.y = i ? .1 : -.1; seat.add(g); const p = this.pupils[i], t = this.made[ep.id].userData.top; p.position.y = t - .035; p.scale.setScalar(Math.min(.13, .02 + ep.exit / 100 * 1.5)); }); }
  // lean 0 is standing back, 1 is with your eyes at the lenses
  pose(lean, w, h, sway) {
    const tall = h > w * 1.05, c = this.camera, eye = V(0, 1.02, 1.36), axis = V(0, .7071, .7071);
    const from = tall ? V(-9 + sway[0] * 2, 12 + sway[1], 36) : V(-15 + sway[0] * 3, 13.5 + sway[1] * 1.5, 34), at = tall ? V(0, .1, -.2) : V(-1.15, .02, 0);
    const to = eye.clone().addScaledVector(axis, 9), k = lean * lean * (3 - 2 * lean);
    c.aspect = w / h; const span = tall ? 5.6 / Math.min(1, w / h * 1.55) : 5.0; c.fov = 2 * Math.atan(span * (1 - .82 * k) / 2 / 40) * 57.3 * (1 + k * 2.2); c.position.copy(from).lerp(to, k); const gone = c.position.length(); c.near = Math.max(1, gone - 9); c.far = gone + 12; c.up.set(0, 1, 0); c.lookAt(at.clone().lerp(eye, Math.min(1, k * 1.5))); c.updateProjectionMatrix();
  }
  // one small picture per eyepiece for the case, made with the same materials and light
  portrait(ep, w, h) {
    const s = this.shoot ||= (() => { const sc = new T.Scene(), l = new T.DirectionalLight(0xffe2c4, .55), k = new T.DirectionalLight(0xff5a38, .30); l.position.set(-3, 4, 4); k.position.set(4, -1, 3); sc.add(l, k); return { sc, cam: new T.OrthographicCamera(-1, 1, 1, -1, .1, 20), hdr: this.optics.target(w, h, 4, true), out: new T.WebGLRenderTarget(w, h, { depthBuffer: false }),
      mat: new T.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader: FILM + 'varying vec2 vQ;uniform sampler2D src;void main(){vec4 c=texture2D(src,vQ*.5+.5);gl_FragColor=vec4(film(c.rgb*1.35),c.a);}', uniforms: { src: { value: null } }, depthTest: false, depthWrite: false }) }; })();
    const g = this.eyepiece(ep); s.sc.add(g); const tall = 1.62, wide = tall * w / h; Object.assign(s.cam, { left: -wide / 2, right: wide / 2, top: tall / 2, bottom: -tall / 2 }); s.cam.position.set(0, 2.1, 8); s.cam.lookAt(0, .45, 0); s.cam.position.y += 0; s.cam.updateProjectionMatrix();
    const r = this.r; r.setClearColor(0, 0); r.setRenderTarget(s.hdr); r.clear(); r.render(s.sc, s.cam); s.sc.remove(g); this.optics.pass(s.mat, s.out, { src: s.hdr.texture });
    const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(s.out, 0, 0, w, h, px); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    // the film curve darkens edges that are part see-through, so put their light back
    for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i + 3] / 255; if (a > 0 && a < 1) for (let j = 0; j < 3; j++) d.data[i + j] = Math.min(255, d.data[i + j] / Math.sqrt(a)); }
    x.putImageData(d, 0, 0); return c;
  }
};
})();
