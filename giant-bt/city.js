// Marina Bay Sands at night, built in metres. x runs along the hotel (left is north), y is up, +z faces the bay and the viewer.
// Everything is geometry with one shader, which decides per surface kind how light behaves on it.
(() => {
const T = THREE;
const KIND = { hotel: 0, end: 1, hull: 2, office: 3, petal: 4, mall: 5, ground: 6, glow: 7, metal: 8 };

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const between = (a, b) => a + (b - a) * rnd();

const NOISE = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;

const VERT = `
attribute vec4 info; // kind, seed, two numbers whose meaning depends on the kind
varying vec3 vP,vN;varying vec2 vU;varying vec4 vI;
void main(){vP=position;vN=normal;vU=uv;vI=info;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

const FRAG = NOISE + `
varying vec3 vP,vN;varying vec2 vU;varying vec4 vI;
uniform vec3 eye;uniform float time,haze,life;
// a line of width w centred on every whole number of x, kept steady when it gets thinner than a pixel
float line(float x,float w,float px){float d=abs(fract(x+.5)-.5);float e=max(px,.001);return clamp((w*.5-d)/e+.5,0.,1.)*min(1.,w/e+.15);}
vec3 lampTone(float r){return r<.72?mix(vec3(1.,.47,.16),vec3(1.,.66,.33),r/.72):r<.95?vec3(1.,.82,.58):vec3(.62,.80,1.);}
// one lit room seen through its window: a box with walls, a ceiling, a bed-side lamp and sometimes a curtain
vec3 room(vec2 f,vec2 size,vec3 d,vec2 id,float lit,float fine){
  float r1=h1(id+3.1),r2=h1(id+7.7),r3=h1(id+12.3),r4=h1(id+21.9);
  if(r1>lit)return vec3(0.);
  vec3 tone=lampTone(r2);float power=.05+1.9*r3*r3*r3*r3+.30*r4*r4;
  float side=r4<.5?f.x:1.-f.x;
  if(h1(id+31.)<.42){float fold=.9+.1*sin(f.x*size.x*9.+r1*40.)*fine;return tone*power*.6*fold*(.55+.6*exp(-pow((f.y-.62)*2.3,2.))*(.6+.6*side));}
  vec3 p=vec3(f*size,0.);float depth=6.5;
  vec3 far=vec3(d.x>0.?size.x:0.,d.y>0.?size.y:0.,depth);
  vec3 t=(far-p)/(d+vec3(1e-4));float k=min(t.x,min(t.y,t.z));vec3 q=p+d*k;
  vec3 lamp=vec3(size.x*(.2+.6*r4),size.y*(r2<.5?.9:.38),depth*(.35+.5*r1));
  float l=1./(1.+.55*dot(q-lamp,q-lamp));
  vec3 wall=k==t.y?(d.y>0.?vec3(.95):vec3(.35,.26,.2)):k==t.z?mix(vec3(.75,.62,.5),vec3(.42,.27,.17),step(q.y,size.y*.42)):vec3(.8,.72,.62);
  vec3 c=wall*tone*power*(.10+2.6*l+5.*l*l*l*l*l*l);
  float drape=smoothstep(r3*.5-.03,r3*.5+.03,side*1.25);c*=mix(.22,1.,drape);
  float person=step(.93,h1(id+55.))*smoothstep(.1,.06,abs(f.x-.3-.4*r3))*step(f.y,.58);
  return c*(1.-.8*person);}
void main(){
  float kind=vI.x,sd=vI.y;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
  vec3 V=eye;if(dot(N,V)<0.)N=-N;
  float up=N.y;
  // light that is simply there: town glow from the sky, and warm spill from the streets below
  vec3 amb=vec3(.0125,.0095,.0090)*(.55+.45*up)+vec3(.080,.047,.024)*exp(-max(vP.y,0.)/26.)*(.65-.35*up);
  vec3 c=vec3(0.);
  float fres=pow(1.-clamp(dot(N,V),0.,1.),4.);
  if(kind<.5||(kind>2.5&&kind<3.5)){
    bool hotel=kind<.5;
    vec2 size=hotel?vec2(4.45,3.42):vec2(vI.z,3.9);
    vec2 g=vU/size,id=floor(g)+sd*97.,f=fract(g);vec2 px=fwidth(g);
    vec3 Tn=normalize(vec3(N.z,0.,-N.x)),B=cross(N,Tn);
    vec3 d=vec3(-dot(V,Tn),-dot(V,B)*sign(B.y),max(dot(V,N),.05));
    float floorDim=.45+.55*h1(vec2(id.y,sd*3.));
    float lit=hotel?(.16+.62*fbm(id*vec2(.21,.17)+3.)):vI.w*floorDim*(.4+1.2*vn(id*vec2(.21,.9)));
    vec2 slot=id;
    if(!hotel){slot.x=floor(id.x/3.)+id.y*.0;}
    float blink=life*step(.985,h1(id+77.))*step(.5,h1(vec2(floor(time/9.+h1(id)*9.),id.x+id.y)));
    vec3 in_=room(f,size,d,hotel?id:id,max(lit-blink,0.),smoothstep(.12,.03,px.x));
    if(!hotel)in_=mix(in_,vec3(dot(in_,vec3(.33)))*vec3(1.,.97,.88),.65)*.8;
    float mv=line(g.x,hotel?.075:.06,px.x),mh=line(g.y,hotel?.17:.24,px.y);
    float far=smoothstep(.35,1.1,max(px.x,px.y));
    in_=mix(in_,vec3(.17,.11,.062)*lit*1.5,far);
    // each pane sits at its own slight angle, so each mirrors a slightly different bit of night
    float tilt=h1(id+9.);vec3 sky=mix(vec3(.020,.0135,.0105),vec3(.0042,.0045,.0070),clamp(tilt*.8+.25*vP.y/200.,0.,1.));
    vec3 glass=sky*(.35+.9*tilt)*(.35+fres*2.)+vec3(.045,.028,.015)*exp(-vP.y/38.)*tilt;
    c=in_*.95+glass;
    vec3 slab=(hotel?vec3(.62,.6,.6):vec3(.4))*amb*1.5;
    c=mix(c,slab+in_*.05,mh*.93);c=mix(c,vec3(.3)*amb+vec3(.016,.012,.01)*exp(-vP.y/60.),mv*.85);
    if(hotel){ // the planted balconies and glass rails give each floor a faint lower band
      float rail=smoothstep(.34,.30,f.y)*smoothstep(.08,.12,f.y)*(1.-far);c*=1.-.34*rail;
      float edge=smoothstep(1.4,.0,min(vU.x,vI.z-vU.x));c=mix(c,vec3(.7,.68,.68)*amb*2.4,edge*.9);
      // from close by: a thin bar down the middle of each window, a handrail, and streaks on the floor edges
      float close_=smoothstep(.05,.012,px.x),bar=line(g.x*2.,.022,px.x*2.)*close_,hand=smoothstep(.012,.004,abs(f.y-.335))*close_;
      c*=1.-.55*bar*(1.-mv);c=mix(c,vec3(.62,.6,.58)*amb*2.2+c*.35,hand*.8);c*=1.-.22*close_*mh*vn(vec2(vU.x*2.6,vU.y*.7));
      // the light spilling down from the SkyPark lands on the frame, and hardly shows on the glass
      float catch_=mix(.10+.62*max(mh,mv*.55)+.10*rail+.35*hand,.42,far);
      c+=vec3(.20,.17,.15)*exp(-(191.-vP.y)/7.)*catch_*(1.-.25*close_*vn(vU*vec2(1.7,.5)));}
    else{float crown=smoothstep(4.,.0,vI.z>0.?abs(vP.y-sd*300.)-1.:9.);c+=vec3(.0);}
  }else if(kind<1.5){
    // the narrow end of a tower: pale cladding, washed from below, with one column of corridor windows
    float y=vP.y;vec2 g=vec2(vU.x,vU.y/3.42);float px=fwidth(g.y);
    vec3 wall=vec3(.74,.71,.69)*(.86+.14*vn(vU*vec2(.8,.25)));
    c=wall*(amb*1.7+vec3(.17,.110,.066)*exp(-y/40.)+vec3(.10,.083,.070)*exp(-(192.-y)/14.));
    c*=1.-.32*line(g.y,.09,px);
    float col=smoothstep(.62,.5,abs(vU.x-vI.z*.5)/1.3);float id=floor(g.y)+sd*31.;float on=step(.38,h1(vec2(id,2.)));
    float win=col*step(.25,fract(g.y))*step(fract(g.y),.85);
    c=mix(c,lampTone(h1(vec2(id,5.))*.8)*(.06+.5*h1(vec2(id,8.)))*on+.002,win);
  }else if(kind<2.5){
    // the SkyPark hull: metal panels lit from the tower tops
    float under=clamp(-N.y,0.,1.);
    float pools=0.;for(int i=0;i<3;i++){float dx=(vP.x-(-73.+102.*float(i)));pools+=exp(-dx*dx/1500.);}
    vec2 pg=vec2(vU.x/3.2,vU.y*7.);vec2 px=fwidth(pg);
    float seam=max(line(pg.x,.05,px.x),line(pg.y,.05,px.y));
    float pan=.88+.2*h1(floor(pg));
    vec3 lightc=mix(vec3(.25,.24,.29),vec3(.62,.52,.44),pools);
    c=vec3(.8,.8,.83)*pan*(amb*2.+lightc*(.10+.62*pools)*(.16+.95*pow(under,.75)));
    c+=vec3(.16,.135,.11)*smoothstep(.12,.0,abs(vU.y-.02))*.5;
    c*=1.-.35*seam;
    c+=vec3(.05,.045,.05)*fres;
  }else if(kind<4.5){
    float under=clamp(.5-.5*N.y,0.,1.);
    float px=fwidth(vU.x*9.);
    vec3 wall=vec3(.92,.9,.88)*(.93+.07*vn(vU*vec2(30.,9.)));
    c=wall*(amb*1.6+vec3(.60,.47,.36)*pow(under,1.6)*exp(-max(vP.y-4.,0.)/19.)+vec3(.052,.046,.052)*(.35+.65*vn(vec2(vI.y*3.,vU.x*2.))+.5*N.x));
    c*=1.-.16*line(vU.x*9.,.05,px);
    c=mix(c,vec3(1.,.78,.52)*.42,smoothstep(.955,.985,vU.x)*step(.5,vI.z));
  }else if(kind<5.5){
    // glass over a bright interior, ribbed; vU in metres
    vec2 g=vU/vec2(6.2,3.1);vec2 px=fwidth(g);vec2 id=floor(g);
    float rib=line(g.x,.09,px.x),bar=line(g.y,.06,px.y);
    // inside: lit floors one above the other, dark in between, brightest at the bottom
    float up_=clamp(vP.y/27.,0.,1.);
    float storey=pow(.5+.5*cos(vP.y*1.12+1.2),3.);
    float shop=(.10+.9*pow(vn(vec2(vU.x*.11+sd*9.,floor(vP.y/5.6)*3.)),2.5))*(.18+1.1*storey)*(1.25-1.02*up_);
    float spark=pow(h1(floor(vU*vec2(.75,.9))+sd),26.)*5.*(1.-up_*.7);
    vec3 tone=mix(vec3(1.,.56,.24),vec3(1.,.77,.50),vn(vec2(vU.x*.06,3.)));
    c=tone*(shop*1.5+spark)*vI.z;
    c=mix(c,vec3(.5)*amb+tone*.012*vI.z,max(rib,bar*.7)*.9)+vec3(.0085,.0068,.0075)*(.35+.9*h1(id*1.7)+fres*4.);
  }else if(kind<6.5){
    float pool=0.;float gx=fract(vP.x/14.)-.5;pool=exp(-gx*gx*22.);
    c=vec3(.42,.39,.36)*(amb*1.4+vec3(.42,.27,.14)*pool*vI.z)*(.8+.35*vn(vP.xz*.9));
  }else if(kind<7.5){c=vec3(vI.y,vI.z,vI.w);
  }else{c=vec3(.6,.6,.63)*(amb*2.+vec3(vI.y,vI.z,vI.w)*(.45-.45*up));}
  // tropical air between here and there
  float away=dot(vP,V);float k=exp(-haze*(1.+max(-away,0.)/1500.));
  vec3 air=mix(vec3(.0130,.0080,.0054),vec3(.0040,.0032,.0038),clamp(vP.y/230.,0.,1.));
  gl_FragColor=vec4(mix(air,c,k),1.);
}`;

const TREE_VERT = `
attribute vec4 spot; // foot of the tree, and its height
attribute vec3 look; // seed, how strongly it is lit from below, palm or round
uniform vec3 right;varying vec2 vQ;varying vec3 vL;varying vec3 vP;
void main(){float h=spot.w;vec3 p=spot.xyz+right*position.x*h*(look.z>.5?.95:.85)+vec3(0.,(position.y+.5)*h,0.);vQ=position.xy+vec2(0.,.5);vL=look;vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const TREE_FRAG = NOISE + `
varying vec2 vQ;varying vec3 vL,vP;uniform vec3 eye;uniform float haze,time;
void main(){vec2 q=vQ;float s=vL.x*61.;q.x+=.012*sin(time*.9+s)*q.y;float a;float shade;
  if(vL.z>.5){ // palm: a thin stem and drooping fronds
    vec2 c=q-vec2(.03*sin(s),.74);float an=atan(c.x,c.y),r=length(c);float n=an*9./6.2832+s;float fr=abs(fract(n)-.5)*2.;
    float droop=c.y+1.5*c.x*c.x;float leaf=step(r,.34)*smoothstep(.55,.9,fr+.35*(1.-r/.34))*step(-.17,droop);
    leaf*=step(.32,vn(vec2(an*22.,r*46.)+s));float stem=step(abs(q.x-.03*sin(s)*q.y),.013)*step(q.y,.76);a=max(leaf,stem);shade=.55+.6*(1.-r/.34);
  }else{vec2 c=(q-vec2(0.,.62))/vec2(.46,.38);float r=length(c);float n=fbm(q*9.+s);a=step(r+(n-.5)*1.25,.82)*step(.27,vn(q*34.+s));a=max(a,step(abs(q.x),.022)*step(q.y,.5));shade=.35+1.1*vn(q*13.+s);}
  if(a<.5)discard;
  vec3 leafc=mix(vec3(.17,.25,.08),vec3(.30,.27,.11),h1(vec2(s,2.)));
  vec3 c=leafc*(vec3(.020,.017,.014)+vec3(.72,.50,.27)*vL.y*exp(-q.y*2.1)*shade);
  float k=exp(-haze);gl_FragColor=vec4(mix(vec3(.012,.0085,.007),c,k),1.);}`;

const LAMP_VERT = `
attribute vec3 at;attribute vec4 glow; // colour, and a blink phase (0 = steady)
uniform vec2 px;uniform float time,gain;varying vec2 vQ;varying vec3 vC;
void main(){float on=glow.w>0.?.05+.95*smoothstep(.6,.85,sin(time*2.1+glow.w*6.)):1.;vC=glow.rgb*on*gain;vQ=position.xy*2.;vec4 c=projectionMatrix*modelViewMatrix*vec4(at,1.);c.xy+=position.xy*2.*px*c.w;gl_Position=c;}`;
const LAMP_FRAG = `varying vec2 vQ;varying vec3 vC;void main(){float d=dot(vQ,vQ);gl_FragColor=vec4(vC*exp(-d*4.5),1.);}`;

const SKY_FRAG = NOISE + `
varying vec2 vQ;uniform vec2 aim,half_;uniform float time,haze,flip;
void main(){vec2 p=aim+vQ*half_;p.y*=flip;float y=p.y;
  float cl=fbm(vec2(p.x/620.+time*.0016,y/210.+3.));float cl2=fbm(vec2(p.x/230.-time*.002,y/70.));
  vec3 c=mix(vec3(.0138,.0083,.0054),vec3(.0030,.0028,.0042),smoothstep(10.,420.,y));
  c*=.62+.62*cl+.16*cl2;
  if(y<64.){float land=smoothstep(64.,58.,y+2.5*vn(vec2(p.x*.05,1.)));vec3 g=mix(vec3(.0150,.0096,.0068),vec3(.0068,.0050,.0046),smoothstep(64.,0.,y));g*=.8+.4*vn(vec2(p.x*.03,y*.22));c=mix(c,g,land);}
  gl_FragColor=vec4(c,1.);}`;

const WATER_VERT = `varying vec4 vS;varying vec3 vP;void main(){vP=position;vS=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=vS;}`;
const WATER_FRAG = NOISE + `
varying vec4 vS;varying vec3 vP;uniform sampler2D mirror;uniform float time;uniform vec2 span; // span: metres across the picture
float rip(vec2 p){return (vn(p)+.6*vn(mat2(1.7,.5,-.6,1.9)*p+3.1)+.35*vn(mat2(3.3,-1.2,1.1,3.5)*p+7.7))/1.95-.5;}
void main(){vec2 uv=vS.xy/vS.w*.5+.5;float y=-vP.y;
  // the bay is seen at a very low angle, so ripples close up towards the far shore
  float row=9.*log(1.+y*.22),near_=clamp(y/110.,0.,1.);
  float wx=mix(.16,.045,near_);
  vec2 q=vec2(vP.x*wx+.35*row,row*1.15-time*.38);
  float big=rip(q*vec2(.35,.6)+4.);
  vec3 c=vec3(0.);
  for(int i=0;i<9;i++){float fi=float(i);
    float a=rip(q*(1.+fi*.13)+fi*11.3),b=rip(q*vec2(.7,.9)*(1.+fi*.09)+fi*5.9+50.);
    vec2 off=vec2((b*1.3+big)*(.7+y*.07),(a*2.6+big*1.2+(fi-4.)*.12)*(4.+y*.50));
    c+=texture2D(mirror,clamp(uv+off/span,.002,.998)).rgb;}
  c/=9.;
  float sp=smoothstep(-.22,.30,rip(q*vec2(1.6,2.4)+30.));c*=.28+1.15*sp;
  c*=vec3(.82,.78,.74)*mix(.85,.42,near_);
  c+=vec3(.0021,.0018,.0023)*(.7+1.2*sp);
  gl_FragColor=vec4(c,1.);}`;

const FULL_VERT = 'varying vec2 vQ;void main(){vQ=position.xy;gl_Position=vec4(position.xy,1.,1.);}';

// ---------- a bag of triangles that all share the shader above ----------
class Bag {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  tri(a, b, c, ua, ub, uc, info, na, nb, nc) {
    if (!na) { const x = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).normalize(); na = nb = nc = x; }
    for (const [q, w, m] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) { this.p.push(q.x, q.y, q.z); this.n.push(m.x, m.y, m.z); this.u.push(...w); this.i.push(...info); }
  }
  quad(a, b, c, d, ua, ub, uc, ud, info) { this.tri(a, b, c, ua, ub, uc, info); this.tri(a, c, d, ua, uc, ud, info); }
  // a surface from a function of two numbers, with smooth normals
  sheet(f, nu, nv, uvOf, info) {
    const P = [], N = [], e = 1e-3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = f(u, v);
      const du = f(Math.min(u + e, 1), v).sub(f(Math.max(u - e, 0), v)), dv = f(u, Math.min(v + e, 1)).sub(f(u, Math.max(v - e, 0)));
      P.push(p); N.push(du.cross(dv).normalize()); }
    const at = (i, j) => i * (nv + 1) + j;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], w = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => uvOf(a / nu, b / nv, P[at(a, b)]));
      this.tri(P[q[0]], P[q[1]], P[q[2]], w[0], w[1], w[2], info, N[q[0]], N[q[1]], N[q[2]]); this.tri(P[q[0]], P[q[2]], P[q[3]], w[0], w[2], w[3], info, N[q[0]], N[q[2]], N[q[3]]); }
  }
  // an upright block, turned by `turn`, with windows running in metres on every side
  block(x, z, w, d, y0, y1, turn, info, roof) {
    const c = Math.cos(turn), s = Math.sin(turn), at = (a, b, y) => new T.Vector3(x + a * c - b * s, y, z + a * s + b * c);
    const k = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
    for (let i = 0; i < 4; i++) { const [a, b] = k[i], [e, f] = k[(i + 1) % 4], l = Math.hypot(e - a, f - b), o = i * 200;
      this.quad(at(a, b, y0), at(e, f, y0), at(e, f, y1), at(a, b, y1), [o, y0], [o + l, y0], [o + l, y1], [o, y1], info); }
    this.quad(at(...k[0], y1), at(...k[1], y1), at(...k[2], y1), at(...k[3], y1), [0, 0], [1, 0], [1, 1], [0, 1], roof || [KIND.glow, .004, .003, .003]);
  }
  rod(a, b, r, info) { const d = new T.Vector3().subVectors(b, a), l = d.length(), g = new T.CylinderGeometry(r, r, l, 6, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); this.add(g, info); }
  add(g, info) { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position.array, N = q.attributes.normal.array, U = q.attributes.uv.array; for (let i = 0; i < P.length / 3; i++) { this.p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); this.n.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); this.u.push(U[i * 2], U[i * 2 + 1]); this.i.push(...info); } }
  geometry() { const g = new T.BufferGeometry(); for (const [n, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['info', this.i, 4]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); return g; }
}

const V3 = (x, y, z) => new T.Vector3(x, y, z);
const DECK = 200, LEFT = -170, LONG = 340;
const deckZ = s => 9 - 26 * (2 * s - 1) ** 2;               // the deck bends gently, like a banana seen from above
const deckHalf = s => 19 * Math.min(1, Math.pow(s / .2 + .02, .55)) * Math.min(1, Math.pow((1 - s) / .07 + .12, .5));
const TOWERS = [[-73, 62, 26], [29, 62, 33], [131, 62, 42]]; // centre, length, how far the back leg splays at the ground

function build() {
  const b = new Bag(), lamps = [], trees = [];
  const lamp = (x, y, z, c, k = 1, blink = 0) => lamps.push(x, y, z, c[0] * k, c[1] * k, c[2] * k, blink);
  const tree = (x, y, z, h, light, palm) => trees.push(x, y, z, h, rnd(), light, palm ? 1 : 0);
  const WARM = [1, .60, .28], SOFT = [1, .78, .52], WHITE = [1, .93, .82], RED = [1, .08, .04];

  // ---- the three towers: two slabs each, leaning together
  TOWERS.forEach(([cx, len, splay], n) => {
    const s0 = (cx - LEFT) / LONG, cz = deckZ(s0), top = 191.5, x0 = cx - len / 2, thick = 13;
    const front = y => cz + 14 + 9 * Math.pow(1 - y / top, 2.2);
    const back = y => cz - 2 - 3.5 * (1 - y / top) - splay * Math.pow(Math.max(0, 1 - y / 118), 1.55);
    const lean = y => 1.6 * Math.sin(y / top * 2.6);           // the ends are not quite straight either
    const wall = (zf, sign, sd) => b.sheet((u, v) => { const y = v * top; return V3(x0 + lean(y) + u * len, y, zf(y)); }, 2, 40, (u, v) => [u * len, v * top], [KIND.hotel, sd, len, 0]);
    wall(front, 1, .13 + n * .21);
    wall(y => back(y) - thick, -1, .5 + n * .1);
    for (const side of [0, 1]) for (const [za, zb, sd] of [[front, y => front(y) - thick, .1], [back, y => back(y) - thick, .2]])
      b.sheet((u, v) => { const y = v * top, f = za(y), k = zb(y); return V3(x0 + lean(y) + side * len, y, k + (f - k) * u); }, 1, 40, (u, v) => [u * thick, v * top], [KIND.end, sd + n + side * .3, thick, 0]);
    // the atrium glass that closes the gap between the legs
    b.sheet((u, v) => { const y = 1 + v * 70, f = front(y) - thick, k = back(y); return V3(x0 + 3, y, k + (Math.max(f, k) - k) * u); }, 2, 14, (u, v) => [u * 24, v * 70], [KIND.mall, .3 + n, .34, 0]);
    // the short neck under the deck
    b.block(cx, cz, len - 8, 22, top, top + 3.5, 0, [KIND.glow, .012, .010, .010]);
    for (let i = 0; i < 9; i++) lamp(x0 + 4 + i * 6.8, top + 1.2, front(top) + .4, WHITE, .35);
    b.block(cx + 4, cz - 5, 22, 13, DECK, DECK + 7.5, 0, [KIND.mall, .7 + n, .42, 0]);
  });

  // ---- the SkyPark
  const hull = (s, v) => { const x = LEFT + s * LONG, w = deckHalf(s), a = v * Math.PI, deep = 9.5 * Math.min(1, .25 + Math.pow(s / .3, .8)); return V3(x, DECK - deep * Math.pow(Math.sin(a), .75), deckZ(s) + w * Math.cos(a)); };
  b.sheet(hull, 130, 22, (u, v) => [u * LONG, v], [KIND.hull, 0, 0, 0]);
  for (const side of [0, 1]) b.sheet((u, v) => { const p = hull(u, side); p.y += v * 1.7; return p; }, 130, 1, (u, v) => [u * LONG, .2], [KIND.metal, .10, .085, .07]);
  b.sheet((u, v) => { const a = hull(u, 0), c = hull(u, 1); return a.lerp(c, v).setY(DECK + .2); }, 90, 1, u => [u, 0], [KIND.metal, .05, .04, .03]);
  // the long pool sends a faint blue light up at the edge
  b.sheet((u, v) => { const s = .33 + u * .42, p = hull(s, 0); return V3(p.x, DECK + 1.0 + v * .5, p.z + .15); }, 40, 1, () => [0, 0], [KIND.glow, .16, .25, .27]);
  for (let i = 0; i < 150; i++) { const s = between(.03, .98), w = deckHalf(s) * .82; if (s < .16 && rnd() < .6) continue; const z = deckZ(s) + between(-w, w * .9); tree(LEFT + s * LONG, DECK, z, between(4.2, 8.6), between(.25, 1.1), rnd() < .62); }
  for (let i = 0; i < 74; i++) { const s = between(.02, .985), p = hull(s, 0); lamp(p.x, DECK + between(1.6, 3.4), p.z - between(.5, 8), rnd() < .8 ? SOFT : WHITE, between(.12, .8)); }
  for (const s of [.004, .5, .996]) { const p = hull(s, .5); lamp(p.x, DECK + 9 + (s === .5 ? 5 : -4), deckZ(s), RED, 3.2, 1 + s); }
  // the restaurant at the far end and the round deck bar at the tip
  b.block(LEFT + 322, deckZ(.947), 20, 16, DECK, DECK + 6, 0, [KIND.mall, .2, .7, 0]);
  b.block(LEFT + 96, deckZ(.28), 20, 12, DECK, DECK + 5, 0, [KIND.mall, .9, .55, 0]);

  // ---- the mall and the promenade
  for (const [xa, xb, h] of [[-118, -14, 24], [-6, 84, 29], [92, 212, 25]])
    { b.sheet((u, v) => { const a = v * 1.45; return V3(xa + u * (xb - xa), 3 + h * Math.sin(a), 66 + 38 * Math.cos(a) + 5 * Math.sin(u * 3.14)); }, 34, 12, (u, v) => [u * (xb - xa), v * 44], [KIND.mall, xa * .01, .60, 0]);
      for (const x of [xa, xb]) b.sheet((u, v) => { const a = v * 1.45; return V3(x, 3 + h * Math.sin(a) * u, 66 + 38 * Math.cos(a)); }, 1, 12, (u, v) => [v * 40, u * h], [KIND.mall, xa * .02, .5, 0]); }
  b.sheet((u, v) => V3(-420 + u * 1100, 2.2, 60 + v * 78), 60, 1, () => [0, 0], [KIND.ground, 0, 1, 0]);
  b.sheet((u, v) => V3(-420 + u * 1100, v * 2.2, 138), 60, 1, () => [0, 0], [KIND.ground, 0, .7, 0]);
  for (let x = -410; x < 670; x += 14) { lamp(x + 7, 7, 131, WARM, between(.9, 1.7)); if (rnd() < .9) tree(x + between(0, 8), 2, between(110, 128), between(8, 13), between(.5, 1.1), rnd() < .75); if (rnd() < .6) tree(x + between(0, 9), 2, between(104, 120), between(6, 10), between(.3, .9), false); }
  for (let i = 0; i < 170; i++) lamp(between(-400, 660), between(2.6, 5), between(105, 137), rnd() < .8 ? SOFT : WHITE, between(.06, .4));
  // the glass pavilion standing in the bay
  { const c = V3(66, 0, 172), k = [[-22, 0, 8], [18, 0, 12], [24, 0, -8], [-16, 0, -12]].map(q => V3(...q).add(c)), t = [[-14, 15, 2], [12, 24, 3], [15, 21, -5], [-10, 13, -6]].map(q => V3(...q).add(c));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, l = k[i].distanceTo(k[j]); b.quad(k[i], k[j], t[j], t[i], [0, 0], [l, 0], [l - 4, t[j].y], [4, t[i].y], [KIND.mall, .37, .62, 0]); }
    b.quad(t[0], t[1], t[2], t[3], [0, 0], [26, 0], [26, 9], [0, 9], [KIND.mall, .5, .3, 0]); }

  // ---- the ArtScience Museum: ten white petals of different heights
  { const c = V3(-196, 3, 118);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + .22, side = .5 + .5 * Math.cos(a - 2.9), tall = 21 + 35 * Math.pow(side, 1.2), reach = 23 + 17 * side, w = 9.6;
      const shell = inner => (u, v) => { const q = (v - .5) * 2, r = 7 + reach * Math.pow(u, .72), half = (2.7 + w * Math.pow(u, .75)) * (1 - .62 * Math.pow(u, 4.5)), bow = (inner ? -2.1 : 2.1) * (1 - q * q) * (1 - u * .3), y = 4 + tall * Math.pow(u, 1.75) - bow * .75;
        const rr = r + bow * .8, t = q * half; return V3(c.x + Math.cos(a) * rr - Math.sin(a) * t, c.y + y, c.z + Math.sin(a) * rr + Math.cos(a) * t); };
      b.sheet(shell(false), 22, 10, (u, v) => [u, v], [KIND.petal, i, 0, 0]); b.sheet(shell(true), 22, 10, (u, v) => [u, v], [KIND.petal, i, 1, 0]); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; lamp(c.x + Math.cos(a) * 25, 3.4, c.z + Math.sin(a) * 14, SOFT, .55); } }

  // ---- the observation wheel, up the bay to the left
  { const c = V3(-640, 88, -120), R = 75, ring = (r, z, t, info) => { const g = new T.TorusGeometry(r, t, 5, 110); g.translate(c.x, c.y, c.z + z); b.add(g, info); };
    ring(R, 2, .45, [KIND.metal, .75, .60, .95]); ring(R, -2, .45, [KIND.metal, .6, .5, .9]); ring(R - 4, 0, .3, [KIND.metal, .4, .3, .6]);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, e = V3(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, c.z), o = V3(c.x + Math.cos(a) * (R + 4), c.y + Math.sin(a) * (R + 4), c.z);
      b.rod(c, e, .13, [KIND.metal, .28, .22, .4]); const g = new T.SphereGeometry(2.3, 10, 8); g.scale(1.6, 1, 1); g.translate(o.x, o.y, o.z); b.add(g, [KIND.metal, .4, .38, .42]); lamp(o.x, o.y, o.z + 3, [.86, .74, 1], .55); lamp(e.x, e.y, e.z + 2.5, [.72, .5, 1], .6); }
    for (const k of [-1, 1]) b.rod(V3(c.x + k * 46, 0, c.z + 8), c, 1.3, [KIND.metal, .2, .16, .2]);
    b.block(c.x, c.z, 110, 40, 0, 14, 0, [KIND.mall, .6, .4, 0]); }

  // ---- offices to the right, hotels and flats to the left, and the low town between
  const office = (x, z, w, d, h, turn, pane, lit) => { b.block(x, z, w, d, 0, h, turn, [KIND.office, rnd(), pane, lit]); if (rnd() < .7) b.block(x + between(-4, 4), z, w * .55, d * .55, h, h + between(4, 11), turn, [KIND.glow, .003, .0025, .0025]); if (h > 170) lamp(x, h + 13, z, RED, 2.4, .5 + rnd() * 2); };
  for (const [x, z, w, d, h] of [[292, -90, 38, 34, 148], [348, -30, 44, 40, 186], [402, -130, 46, 40, 232], [462, -40, 48, 42, 245], [520, -150, 44, 44, 204], [575, -50, 52, 42, 218], [640, -170, 46, 46, 278], [702, -70, 50, 44, 262], [770, -160, 54, 46, 281], [838, -60, 46, 46, 230], [905, -150, 58, 44, 254], [980, -90, 50, 50, 196]])
    office(x, z, w, d, h, between(-.3, .3), between(2.6, 5.2), between(.34, .62));
  for (let i = 0; i < 26; i++) office(between(-1180, -260), between(-520, -170), between(24, 58), between(20, 34), between(26, 92), between(-.5, .5), between(2.8, 4.6), between(.22, .5));
  for (let i = 0; i < 70; i++) office(between(-1300, 1300), between(-1100, -420), between(30, 74), between(16, 30), between(22, 58), between(-.5, .5), between(3, 4.4), between(.16, .42));
  // street lights, distant flats, and ships waiting out in the strait
  for (let i = 0; i < 1500; i++) { const far = Math.pow(rnd(), 1.5), x = between(-1500, 1500), clump = Math.sin(x * .021) * Math.sin(x * .0063 + 2); if (rnd() > .55 + .5 * clump) continue; lamp(x, 4 + far * 56, -300 - far * 900, rnd() < .72 ? WARM : rnd() < .6 ? SOFT : WHITE, Math.pow(rnd(), 2.2) * .42 * (1.25 - far * .8)); }
  for (let i = 0; i < 13; i++) { const x = between(-1000, 1100), y = between(46, 60); for (let k = 0; k < 7; k++) lamp(x + k * between(3, 6), y + (k > 4 ? between(1, 5) : between(0, 1)), -1300, k === 6 ? [.5, 1, .6] : WHITE, between(.12, .5)); }
  // a river boat with its string of lamps, which crosses the bay now and then
  const boat = new Bag(), row = []; boat.block(0, 150, 24, 5, .3, 2.6, 0, [KIND.metal, .05, .03, .02]); boat.block(-1, 150, 15, 4, 2.6, 5.2, 0, [KIND.glow, .30, .17, .07]); boat.block(-1, 150, 17, 5, 5.2, 5.7, 0, [KIND.metal, .1, .05, .03]);
  for (let i = 0; i < 9; i++) row.push(-10 + i * 2.4, 6.1, 153, 1 * .3, .62 * .3, .3 * .3, 0); row.push(12.4, 3.4, 153, .1, .9, .3, 0);
  // and an airliner on its way in
  const plane = [0, 0, 0, 1.6, 1.5, 1.3, 0, 13, 1.5, 0, 1.3, .1, .06, 0, -13, 1.5, 0, .1, 1.1, .35, 0, 0, 5, 0, 2.4, 2.4, 2.4, 1.7];
  return { boat: boat.geometry(), row: new Float32Array(row), plane: new Float32Array(plane), solid: b.geometry(), lamps: new Float32Array(lamps), trees: new Float32Array(trees) };
}

function instanced(data, stride, parts, material) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position);
  const buf = new T.InstancedInterleavedBuffer(data, stride); let o = 0; for (const [n, s] of parts) { g.setAttribute(n, new T.InterleavedBufferAttribute(buf, s, o)); o += s; }
  g.instanceCount = data.length / stride; const m = new T.Mesh(g, material); m.frustumCulled = false; return m;
}

window.City = class {
  constructor() {
    const parts = build(), turn = -.50;                       // seen from a little up the bay, so the towers show their leaning ends
    this.dir = V3(Math.sin(turn), .012, Math.cos(turn)).normalize();
    this.right = V3(Math.cos(turn), 0, -Math.sin(turn));
    const shared = { eye: { value: this.dir }, right: { value: this.right }, time: { value: 0 }, haze: { value: .2 }, life: { value: 1 } };
    this.u = shared; this.scene = new T.Scene(); this.group = new T.Group(); this.camera = new T.PerspectiveCamera(1, 1, 10, 20000);
    const mat = (vertexShader, fragmentShader, uniforms, more) => new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms }, side: T.DoubleSide, ...more });
    this.lampMat = mat(LAMP_VERT, LAMP_FRAG, { px: { value: new T.Vector2() }, gain: { value: 4 } }, { blending: T.AdditiveBlending, depthWrite: false, transparent: true });
    const stone = mat(VERT, FRAG), solid = new T.Mesh(parts.solid, stone); solid.frustumCulled = false;
    this.boat = new T.Group(); const hull = new T.Mesh(parts.boat, stone); hull.frustumCulled = false; this.boat.add(hull, instanced(parts.row, 7, [['at', 3], ['glow', 4]], this.lampMat)); this.plane = instanced(parts.plane, 7, [['at', 3], ['glow', 4]], this.lampMat); this.group.add(this.boat, this.plane);
    this.group.add(solid, instanced(parts.trees, 7, [['spot', 4], ['look', 3]], mat(TREE_VERT, TREE_FRAG)));
    const lamps = instanced(parts.lamps, 7, [['at', 3], ['glow', 4]], this.lampMat); lamps.renderOrder = 5; this.group.add(lamps);
    this.sky = new T.Mesh(new T.PlaneGeometry(2, 2), mat(FULL_VERT, SKY_FRAG, { aim: { value: new T.Vector2() }, half_: { value: new T.Vector2(1, 1) }, flip: { value: 1 } }, { depthTest: false, depthWrite: false })); this.sky.frustumCulled = false; this.sky.renderOrder = -10;
    const wide = new T.PlaneGeometry(6000, 900); wide.translate(0, -450, 141);
    this.water = new T.Mesh(wide, mat(WATER_VERT, WATER_FRAG, { mirror: { value: null }, span: { value: new T.Vector2(1, 1) } })); this.water.frustumCulled = false;
    this.scene.add(this.sky, this.group, this.water);
  }
  // aim is in metres across and up at the hotel; tf is the true field in degrees; far is the distance in metres;
  // win is the part of the field to draw: its middle and half-size, where 1 is the field stop
  render(renderer, target, mirror, { aim, tf, win = [0, 0, 1, 1], far, time, still }) {
    const half = Math.tan(tf / 2 * Math.PI / 180) * far, c = this.camera, at = this.right.clone().multiplyScalar(aim[0]).add(V3(0, aim[1], 0));
    c.fov = tf; c.near = Math.max(10, far - 1200); c.far = far + 5000; c.position.copy(at).addScaledVector(this.dir, far); c.lookAt(at); c.setViewOffset(2, 2, win[0] - win[2] + 1, 1 - win[1] - win[3], 2 * win[2], 2 * win[3]);
    this.u.time.value = time; this.u.haze.value = far / 8000 * .22; this.u.life.value = still ? 0 : 1;
    this.sky.material.uniforms.aim.value.set(aim[0] + win[0] * half, aim[1] + win[1] * half); this.sky.material.uniforms.half_.value.set(half * win[2], half * win[3]);
    this.lampMat.uniforms.px.value.set(Math.max(2.6 / target.width, .55 / half / win[2]), Math.max(2.6 / target.height, .55 / half / win[3])); this.lampMat.uniforms.gain.value = 13;
    this.boat.position.x = still ? 40 : 420 - (time * 5.5 + 260) % 900; const fly = (time * 62 + 500) % 9000; this.plane.position.set(still ? 9999 : -1600 + fly, 330 - fly * .035, -700);
    // first the town upside down, for the bay to mirror
    if (aim[1] + (win[1] - win[3]) * half < 2) { this.water.visible = false; this.group.scale.y = -1; this.sky.material.uniforms.flip.value = -1; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(this.scene, c); this.group.scale.y = 1; this.sky.material.uniforms.flip.value = 1; this.water.visible = true; }
    this.water.material.uniforms.mirror.value = mirror.texture; this.water.material.uniforms.span.value.set(half * 2 * win[2], half * 2 * win[3]);
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(this.scene, c);
  }
};
window.NOISE = NOISE; window.FULL_VERT = FULL_VERT; window.instanced = instanced;
})();
