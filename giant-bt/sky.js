// Everything that is not the city: the Moon, the kingfishers, the Orion Nebula, the Pleiades and Jupiter.
// Positions are in degrees from the middle of each field. Brightness is on the same open-ended scale as the city.
(() => {
const T = THREE;
const FRAG = NOISE + `
varying vec2 vQ;uniform vec2 aim,half_;uniform float time,dark,lum;uniform sampler2D pic;uniform vec2 picPx;
float ring(vec2 p,vec2 c,float r,float w){float d=(length(p-c)-r)/w;return exp(-d*d);}
void main(){vec2 p=aim+vQ*half_;vec3 c;
#if KIND == 0
  // the Moon, 0.518 degrees across, behind a little high thin cloud
  float R=.259,r=length(p)/R;vec2 t=p/(2.*R*1.0)+.5;float m=0.;
  if(r<1.02){m=texture2D(pic,t).r;float fine=fbm(p*340.)-.5;m*=1.+.16*fine*smoothstep(.12,.5,m);m=pow(m,2.05);}
  float veil=fbm(vec2(p.x*1.5-time*.012,p.y*2.6+4.)),thin=smoothstep(.42,.85,veil);
  float glow=exp(-max(r-1.,0.)*1.1)*(.35+.65*smoothstep(-1.4,1.2,p.x/R));
  c=vec3(1.,.955,.885)*m*3.6*smoothstep(1.004,.992,r)*(1.-.34*thin);
  c+=vec3(.55,.68,1.)*.0022*smoothstep(1.004,.93,r)*(.6+.8*fbm(p*11.));
  c+=vec3(.0050,.0046,.0052)+vec3(.060,.058,.057)*glow*glow*(.30+1.5*thin);
  c*=lum;
#elif KIND == 1
  // the kingfishers: a real photograph, 3.1 degrees wide. The bough moves a little in the wind.
  vec2 t=p/3.09;t.y*=4./3.;float sway=sin(time*.7)*.6+sin(time*1.13+1.)*.4;
  t.x+=sway*.0011*(t.y+.7);t+=(vec2(vn(t*9.+time*.35),vn(t*9.-time*.3+7.))-.5)*.0022*smoothstep(.09,.2,length((t-vec2(.0,.02))*vec2(1.,1.2)));
  float e=max(abs(t.x)*1.02,abs(t.y))*2.;
  vec3 b=pow(texture2D(pic,clamp(t+.5,.001,.999)).rgb,vec3(2.2));
  vec3 far=mix(vec3(.0016,.0040,.0010),vec3(.014,.027,.005),smoothstep(.3,.75,fbm(p*1.7+4.)));
  c=mix(b,far,max(smoothstep(.70,.98,e),smoothstep(.245,.345,t.y+.05*fbm(p*4.))))*2.1*lum;
#elif KIND == 2
  // the Orion Nebula as an eye sees it: no pink, and it grows as you get used to the dark
  float r=length(p);vec2 w=p+.034*(vec2(fbm(p*9.),fbm(p*9.+7.))-.5);float f=fbm(p*14.+3.),g=fbm(p*31.+11.);
  float see=.10+.90*dark;
  float heart=1.15*exp(-r/.030)+.60*exp(-r/.075);
  float wing=ring(w,vec2(.02,-.20),.215,.085)*smoothstep(-.36,-.03,w.y)*.17*(1.-.55*smoothstep(-.05,.22,w.x))+.20*exp(-pow(length((w-vec2(-.01,-.13))*vec2(1.,.85))/.19,2.));
  float bar=exp(-pow(dot(w-vec2(-.035,-.045),normalize(vec2(.62,.78)))/.012,2.))*exp(-pow(dot(w-vec2(-.035,-.045),normalize(vec2(-.78,.62)))/.075,2.))*.45;
  float n=(heart+bar+wing*(.25+.75*dark))*(.45+.85*f+.30*g);
  vec2 bd=normalize(vec2(-.62,.78));float al=dot(w,bd),ac=dot(w,vec2(-bd.y,bd.x));n*=1.-.88*smoothstep(.0,.03,al)*exp(-pow(ac/(.018+al*.42),2.));
  n+=.30*exp(-length((w-vec2(-.062,.125))*vec2(1.2,1.))/.024)*(.6+.8*f)*see;
  c=(vec3(.0068,.0062,.0066)*(1.15-.35*dark)+n*see*vec3(.066,.086,.080))*lum;
#elif KIND == 3
  float f=fbm(p*vec2(4.,9.)+2.);float n=exp(-length(p-vec2(.27,-.19))/.12)*.5+exp(-length(p)/.11)*.22+exp(-length(p-vec2(.37,.25))/.12)*.25+exp(-length(p-vec2(.595,0.))/.1)*.18;
  c=(vec3(.0060,.0056,.0064)*(1.15-.35*dark)+n*f*vec3(.004,.0052,.0085)*dark)*lum;
#else
  // Jupiter, 45 arcseconds
  vec2 j=mat2(.94,.34,-.34,.94)*p/.00625;j.y/=.935;float r=length(j);float d=smoothstep(1.05,.93,r);
  float y=j.y+.03*(vn(vec2(j.x*5.,j.y*3.))-.5);float b=1.-.40*exp(-pow((y-.21)/.085,2.))-.46*exp(-pow((y+.20)/.10,2.))-.14*exp(-pow((y-.52)/.09,2.))-.12*exp(-pow((y+.55)/.09,2.))-.22*smoothstep(.6,1.,abs(y));
  c=vec3(.0055,.0050,.0058)*lum;c=mix(c,mix(vec3(1.,.80,.58),vec3(1.,.95,.85),clamp(b*b,0.,1.))*b*sqrt(max(1.-r*r*.82,0.))*4.2*pow(lum,.6),d);
#endif
  gl_FragColor=vec4(c,1.);}`;
const STAR_VERT = `
attribute vec3 at;attribute vec4 glow;uniform vec2 aim,half_,px;uniform float time,gain,twinkle;varying vec2 vQ;varying vec3 vC;
void main(){float s=glow.w;float k=1.+twinkle*(.30*sin(time*(5.+s*4.)+s*40.)+.18*sin(time*(11.+s*7.)+s*9.));vC=glow.rgb*gain*k;vQ=position.xy*2.;
gl_Position=vec4((at.xy-aim)/half_+position.xy*2.*px,0.,1.);}`;
const STAR_FRAG = 'varying vec2 vQ;varying vec3 vC;void main(){float d=dot(vQ,vQ);gl_FragColor=vec4(vC*exp(-d*5.),1.);}';

// colour index to a gentle tint, the way stars look by eye
const tint = bv => { const t = Math.max(-.3, Math.min(1.7, bv)); return t < .4 ? [.74 + .3 * (t + .3) / .7, .85 + .13 * (t + .3) / .7, 1.06] : [1.04, .98 - .26 * (t - .4) / 1.3, 1.02 - .58 * (t - .4) / 1.3]; };
let n = 19; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
const starRow = (x, y, mag, bv) => { const f = 26 * Math.pow(10, -.4 * (mag - 4) * .82), c = tint(bv); return [x, y, 0, c[0] * f, c[1] * f, c[2] * f, rnd()]; };
const faint = (count, span, from, to) => Array.from({ length: count }, () => starRow((rnd() - .5) * span, (rnd() - .5) * span, from + (to - from) * Math.sqrt(rnd()), rnd() * 1.2 - .1)).flat();

window.Heavens = class {
  constructor(pictures) {
    const a = 1 / 3600, S = window.STARS;
    // the four Trapezium stars are set a little further apart than life, so that a screen can split them
    const trap = [[0, 0, 5.1], [9.6, 8.5, 6.7], [5, 16, 7.6], [-11.8, 6.3, 6.7]].map(([x, y, m]) => [x * a * 2.2, y * a * 2.2 - .003, m + .9, -.05]);
    const fields = { orion: [...S.orion.filter(s => Math.hypot(s[0], s[1]) > .012), ...trap].flatMap(s => starRow(...s)).concat(faint(900, 9, 9.4, 12)), pleiades: S.pleiades.flatMap(s => starRow(...s)).concat(faint(700, 9, 9.6, 12)),
      jupiter: [[-.108, .039, 5.3, .5], [-.047, .017, 5.6, .9], [.029, -.0105, 5.5, .8], [.078, -.028, 4.9, .7]].flatMap(s => starRow(...s)).concat(faint(420, 9, 8, 12)) };
    this.kinds = { moon: 0, birds: 1, orion: 2, pleiades: 3, jupiter: 4 }; this.scenes = {};
    const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    for (const k in this.kinds) {
      const s = new T.Scene(), u = { aim: { value: new T.Vector2() }, half_: { value: new T.Vector2(1, 1) }, time: { value: 0 }, dark: { value: 0 }, lum: { value: 1 }, pic: { value: pictures[k] || blank }, picPx: { value: new T.Vector2(1, 1) }, px: { value: new T.Vector2() }, gain: { value: 1 }, twinkle: { value: 1 } };
      const back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ defines: { KIND: this.kinds[k] }, vertexShader: FULL_VERT, fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false })); back.frustumCulled = false; s.add(back);
      if (fields[k]) { const m = instanced(new Float32Array(fields[k]), 7, [['at', 3], ['glow', 4]], new T.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: u, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true })); m.renderOrder = 2; s.add(m); }
      this.scenes[k] = { s, u };
    }
    this.camera = new T.Camera();
  }
  render(renderer, target, kind, { aim, tf, win = [0, 0, 1, 1], time, dark, lum, star, still }) {
    const { s, u } = this.scenes[kind]; const r = tf / 2; u.aim.value.set(aim[0] + win[0] * r, aim[1] + win[1] * r); u.half_.value.set(win[2] * r, win[3] * r); u.time.value = still ? 0 : time; u.dark.value = dark; u.lum.value = lum; // a star is a point, so when only part of the field fills the screen it is drawn finer
    const dot = Math.max(.0011, .0034 * Math.min(1, win[2] / 1.05) ** 1.3); u.px.value.set(Math.max(2.5 / target.width, dot / win[2]), Math.max(2.5 / target.height, dot / win[3])); u.gain.value = star; u.twinkle.value = still ? 0 : 1;
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(s, this.camera);
  }
};
})();
