// What the glass and the eye do to the light: spread it, bend it, blur it towards the rim, then expose it.
(() => {
const T = THREE;
const DOWN = `varying vec2 vQ;uniform sampler2D src;uniform vec2 d;uniform float cap;
vec3 s(vec2 u){return min(texture2D(src,u).rgb,vec3(cap));}
void main(){vec2 uv=vQ*.5+.5;gl_FragColor=vec4((s(uv)*4.+(s(uv+d)+s(uv-d)+s(uv+vec2(d.x,-d.y))+s(uv+vec2(-d.x,d.y)))*2.+s(uv+vec2(2.*d.x,0.))+s(uv-vec2(2.*d.x,0.))+s(uv+vec2(0.,2.*d.y))+s(uv-vec2(0.,2.*d.y)))/16.,1.);}`;
const UP = `varying vec2 vQ;uniform sampler2D src,big;uniform vec2 d;
void main(){vec2 uv=vQ*.5+.5;vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture2D(big,uv+vec2(float(x),float(y))*d).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;gl_FragColor=vec4(texture2D(src,uv).rgb+c,1.);}`;
const FILM = `
vec3 film(vec3 c){float Y=dot(c,vec3(.27,.62,.11))+1e-5;vec3 a=1.-exp(-c);vec3 b=c*(1.-exp(-Y))/Y;c=mix(a,min(b,vec3(1.)),.62);c=c*c/(c+.022)*1.02;
 // in very little light the eye stops seeing colour
 float s=dot(c,vec3(.27,.62,.11));c=mix(c,s*vec3(.90,.98,1.07),.62*(1.-smoothstep(.0,.055,s)));return pow(max(c,0.),vec3(1./2.2));}`;
const EYE = NOISE + FILM + `
uniform sampler2D src,close_,wide_;uniform vec2 mid;uniform float R,edge,glare,ghost,fringe,blur,expo,time,shim,grain,open_,soft;uniform vec2 slip;uniform vec4 win; // win: middle and half-size of the part of the field that was drawn
vec2 U(vec2 r){return (r-win.xy)/win.zw*.5+.5;}
float inside(vec2 u){vec2 e=smoothstep(vec2(0.),vec2(.04),u)*smoothstep(vec2(0.),vec2(.04),1.-u);return e.x*e.y;}
vec3 S(vec2 r){return clamp(texture2D(src,U(r)).rgb,0.,1e3);} // an overflowing light must not turn into a black hole
void main(){vec2 f=(gl_FragCoord.xy-mid)/R;float r=length(f);
 if(r>1.02){ // light that strays past the field stop
  float w=exp(-(r-1.)*5.);vec3 b=texture2D(wide_,U(f/r*.9)).rgb;vec3 g=film(b*expo*glare*glare*.05*w*open_);gl_FragColor=vec4(g,0.);return;}
 vec2 t=f*(1.03-.03*r*r);
 if(shim>0.){vec2 a=vec2(vn(t*6.+vec2(time*1.9,time*.7)),vn(t*6.+vec2(9.-time*1.3,time*1.7)))-.5;vec2 b=vec2(vn(t*23.+time*3.1),vn(t*23.-time*2.7+5.))-.5;t+=(a+b*.45)*shim;}
 float e=r*r*r;vec2 rd=r>1e-4?f/r:vec2(1.,0.),tn=vec2(-rd.y,rd.x);
 float tang=edge*e*.040,radi=edge*e*.026,round_=abs(blur)+edge*r*r*.0035+soft;float L=fringe*e*.012;
 vec3 c;
 if(tang+round_<.6/R&&L<.3/R)c=S(t);
 else{c=vec3(0.);float n0=h1(gl_FragCoord.xy)*6.283;const int N=44;float n=clamp(floor((tang+round_)*R*7.),16.,44.);for(int i=0;i<N;i++){float fi=float(i);if(fi>=n)break;float q=sqrt((fi+.5)/n),g=fi*2.39996+n0*.25;vec2 d=vec2(cos(g),sin(g))*q*round_;
   // astigmatism pulls half the light one way and half the other, which makes little crosses
   float k=(q*2.-1.)*(mod(fi,4.)<2.?1.:-1.);d+=mod(fi,2.)<.5?tn*k*tang:rd*k*radi;
   vec2 z=t+d;c+=L<.3/R?S(z):vec3(S(z+rd*L).r,S(z).g,S(z-rd*L*1.3).b);}c/=n;}
 vec3 n1=texture2D(close_,U(t)).rgb,w1=texture2D(wide_,U(t)).rgb;
 c=c*(1.-glare*.14)+n1*(.007+glare*.070)+w1*(.0010+glare*glare*.017);
 if(ghost>0.){vec2 g1=U(-t*.58),g2=U(-t*1.36);c+=inside(g1)*min(texture2D(close_,g1).rgb,vec3(7.))*ghost*.030*vec3(.6,1.,.78)*smoothstep(1.,.55,r);c+=inside(g2)*min(texture2D(close_,g2).rgb,vec3(7.))*ghost*.018*vec3(1.,.62,.9)*smoothstep(1.,.6,r);}
 c=film(c*expo);
 float gr=h1(gl_FragCoord.xy+fract(time*7.)*91.)-.5;c+=gr*grain*(1.-c)*(.5+c);
 // the field stop, and the black that slides in when your eye is not quite behind the lens
 float m=1.-smoothstep(1.-2.2/R,1.+1.2/R,r);c*=1.-.12*smoothstep(.72,1.,r);
 float bean=length(f-slip*1.7);m*=1.-smoothstep(1.35-1.25*(1.-open_)-.35*length(slip),1.6-1.0*(1.-open_)-.30*length(slip),bean);
 gl_FragColor=vec4(c*m,m);}`;
const BOKEH = NOISE + `varying vec2 vQ;uniform sampler2D src;uniform float r,ratio;
void main(){vec2 uv=vQ*.5+.5;vec3 c=vec3(0.);float w=0.;for(int i=0;i<240;i++){float fi=float(i),q=sqrt((fi+.5)/240.),a=fi*2.39996;float k=.86+.34*smoothstep(.80,1.,q);c+=min(texture2D(src,uv+vec2(cos(a),sin(a)*ratio)*q*r).rgb,vec3(90.))*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`;

window.FILM = FILM;
window.Optics = class {
  constructor(renderer) {
    this.r = renderer; this.pool = new Map(); this.cam = new T.Camera(); this.scene = new T.Scene(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const m = (fragmentShader, u, more) => new T.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, ...more });
    const v = () => new T.Vector2();
    this.down = m(DOWN, { src: null, d: v(), cap: 1e4 }); this.up = m(UP, { src: null, big: null, d: v() }); this.bokeh = m(BOKEH, { src: null, r: .02, ratio: 1 });
    this.eye = m(EYE, { src: null, close_: null, wide_: null, mid: v(), R: 1, edge: 0, glare: 0, ghost: 0, fringe: 0, blur: 0, expo: 1, time: 0, shim: 0, grain: .02, open_: 1, soft: 0, win: new T.Vector4(0, 0, 1.05, 1.05), slip: v() }, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  }
  target(w, h = w, samples = 0, depth = false) { return new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: depth, stencilBuffer: false, samples, generateMipmaps: false }); }
  set(w, slot, h = w) {
    const key = slot + ':' + w + 'x' + h; if (this.pool.has(key)) return this.pool.get(key);
    for (const [k, s] of this.pool) if (k.startsWith(slot + ':')) { this.pool.delete(k); [s.main, s.mirror, ...s.dn, ...s.up].forEach(t => t.dispose()); }
    const s = { main: this.target(w, h, 4, true), mirror: this.target(w >> 1, h >> 1, 0, true), dn: [], up: [] }; let k = w, l = h; for (let i = 0; i < 9; i++) { k = Math.max(4, k >> 1); l = Math.max(4, l >> 1); s.dn.push(this.target(k, l)); s.up.push(this.target(k, l)); }
    this.pool.set(key, s); return s;
  }
  pass(mat, to, u) { for (const k in u) { const q = mat.uniforms[k]; if (q.value && (q.value.isVector2 || q.value.isVector4)) q.value.set(...u[k]); else q.value = u[k]; } this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  // near: how many times over the picture has been doubled in size, so that a glow keeps its true width
  spread(s, near = 0) {
    let src = s.main; s.dn.slice(0, 7 + near).forEach((d, i) => { this.pass(this.down, d, { src: src.texture, d: [1 / src.width, 1 / src.height], cap: i ? 1e4 : 160 }); src = d; });
    let big = s.dn[6 + near]; for (let i = 5 + near; i >= 0; i--) { this.pass(this.up, s.up[i], { src: s.dn[i].texture, big: big.texture, d: [1 / big.width, 1 / big.height] }); big = s.up[i]; }
  }
  look(s, to, u, near = 0) { this.pass(this.eye, to, { src: s.main.texture, close_: s.up[1 + near].texture, wide_: s.up[3 + near].texture, ...u }); }
};
})();
