import * as THREE from 'three';
// Abstract hills: smooth, dark and matt, lit from behind so that only their crests catch the light.
const q = new URLSearchParams(location.search), W = 1440, H = 900;
const ALL = {
  sabah: { top: '#1C2C44', low: '#466990', glow: '#F2CBAA', rim: '#E9E4E6', body: '#253A58', key: '#A9C0DA', amt: .46, edge: .78 },
  gunbatimi: { top: '#0E0F13', low: '#2B2A33', glow: '#FF9F43', rim: '#FFB26B', body: '#1B1C22', key: '#8D95A8', amt: 1.0, edge: 1.0 },
  gece: { top: '#0A0B10', low: '#1A2338', glow: '#5C82D6', rim: '#9DB8F5', body: '#161922', key: '#6F7FA6', amt: .8, edge: .9 },
}, T = ALL[q.get('t') || 'gunbatimi'];
const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); r.setPixelRatio(+(q.get('d') || 1)); r.setSize(W, H); document.body.appendChild(r.domElement);
const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const u = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { value: typeof v === 'string' ? new THREE.Color(v) : v }])); u.res = { value: new THREE.Vector2(W, H).multiplyScalar(r.getPixelRatio()) }; u.look = { value: new THREE.Vector2(0, 0) }; u.time = { value: 0 }; u.sink = { value: 0 };
// A few stones and reeds on the banks. The ground below is the same as height() in the shader.
const river = z => -1 + 7 * Math.sin(z * .115 + 1.35) - .02 * z;
const bank = (z, side) => river(z) + side * .93 * (2.7 + .1 * Math.max(-z - 6, 0));
const hills = [[5.5,-17,7.5,5,3.4],[-14,-20,9,5,3.9],[19,-27,11,6,4.7],[-24,-34,13,7,5.6],[7,-41,12,6,4.2],[-12,-48,13,6,5],[-13,-8,7,4,2.4],[12,-8,7,4,2.3]];
const ground = (x, z) => {
  const X = x + 1.6 * Math.sin(z * .16 + .6), Z = z + 1.2 * Math.sin(x * .13);
  let h = .8 + .55 * Math.sin(X * .21 + Z * .33 + .4) + .4 * Math.sin(X * .12 - Z * .27 + 1.9) + .22 * Math.sin(X * .55 + Z * .31);
  for (const [cx, cz, rx, rz, k] of hills) h += k * Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
  return h - (h + 1.1) * Math.exp(-(((x - river(z)) / (2.7 + .1 * Math.max(-z - 6, 0))) ** 2));
};
// Where the water ends.
const shore = (z, side) => { let x = river(z); while (ground(x, z) < 0) x += side * .02; return x; };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// z, side (1 right, -1 left), distance from the bank (minus: in the water), radius, flatness
const stones = [[-12.6, 1, -.35, .62, .55], [-11.9, 1, -.75, .30, .55], [-13.5, 1, -.55, .26, .6], [-12.2, 1, .25, .22, .6],
  [-15.2, -1, -.9, .50, .5], [-14.6, -1, -1.35, .24, .55], [-18.3, 1, -.9, .42, .5], [-17.5, 1, -1.35, .20, .55]]
  .map(([z, side, off, rad, flat]) => new THREE.Vector4(bank(z, side) + side * off, z, rad, flat));
const reeds = [[-13.1, 1, .02, 26, 1.1], [-11.4, 1, .02, 16, .8], [-15.9, -1, 0, 26, 1.3], [-18.9, 1, 0, 14, 1.1]].flatMap(([z, side, off, n, tall]) =>
  Array.from({ length: n }, () => { const k = z + (rnd() - .5) * 1.1; return new THREE.Vector4(shore(k, side) + side * (off + (rnd() - .5) * .5), k, tall * (.45 + .65 * rnd()), (rnd() - .3) * .75 * rnd()); }));
u.stones = { value: stones }; u.reeds = { value: reeds }; u.feet = { value: reeds.map(r => Math.max(ground(r.x, r.y), 0) - .05) };
s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
precision highp float; uniform vec2 res, look; uniform vec3 top, low, glow, rim, body, key; uniform float amt, edge, time, sink; uniform vec4 stones[${stones.length}], reeds[${reeds.length}]; uniform float feet[${reeds.length}];
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,k=.5; for(int i=0;i<4;i++){ v+=k*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; k*=.5; } return v; }
float bump(vec2 p, vec2 c, vec2 r, float h){ vec2 d=(p-c)/r; return h*exp(-dot(d,d)); }
// The water winds from the lower left, past the main hill, towards the light.
float river(float z){ return -1.+7.*sin(z*.115+1.35)-.02*z; }
float height(vec2 p){
  vec2 w = p + vec2(1.6*sin(p.y*.16+.6), 1.2*sin(p.x*.13));
  float h = .8 + .55*sin(w.x*.21+w.y*.33+.4) + .4*sin(w.x*.12-w.y*.27+1.9) + .22*sin(w.x*.55+w.y*.31);
  h += bump(p, vec2(5.5,-17.), vec2(7.5,5.), 3.4);
  h += bump(p, vec2(-14.,-20.), vec2(9.,5.), 3.9);
  h += bump(p, vec2(19.,-27.), vec2(11.,6.), 4.7);
  h += bump(p, vec2(-24.,-34.), vec2(13.,7.), 5.6);
  h += bump(p, vec2(7.,-41.), vec2(12.,6.), 4.2);
  h += bump(p, vec2(-12.,-48.), vec2(13.,6.), 5.0);
  h += bump(p, vec2(-13.,-8.), vec2(7.,4.), 2.4);
  h += bump(p, vec2(12.,-8.), vec2(7.,4.), 2.3);
  float wd = 2.7+.10*max(-p.y-6.,0.);
  h -= (h+1.1)*exp(-pow((p.x-river(p.y))/wd,2.));
  return h;
}
vec3 normal(vec2 p, float e){ return normalize(vec3(height(p-vec2(e,0.))-height(p+vec2(e,0.)), 2.*e, height(p-vec2(0.,e))-height(p+vec2(0.,e)))); }
vec3 air(vec3 d){
  float y = d.y; vec3 c = mix(sqrt(low), sqrt(top), smoothstep(-.05,.62,y)); c*=c;
  float g = exp(-pow((d.x-.03)/.34,2.)) * exp(-max(y-.015+.03*sink,0.)*(9.+9.*sink))*(1.-.5*sink);
  return c + glow*g*.62*amt;
}
float ridge(float x, float k){ return fbm(vec2(x*k+k*3.1, k*.7)); }
vec3 sky(vec3 d){
  vec3 c = air(d); float x=d.x/max(-d.z,.2), y=d.y;
  // Thin clouds, lit from below by the light at the horizon.
  vec2 q = vec2(x*1.5, y*9.) + vec2(y*3.,0.); float f=fbm(q+fbm(q*1.3+4.)*1.1);
  float cl = smoothstep(.40,.80,f)*smoothstep(.03,.13,y)*(1.-smoothstep(.22,.46,y));
  c += (glow*exp(-pow((x-.03)/.75,2.))*.26*amt + low*.18)*cl;
  // Far ranges, each one closer to the colour of the air.
  for(int i=0;i<3;i++){ float fi=float(i), k=mix(2.2,4.2,fi/2.);
    float top_=.088-.030*fi+(.085-.012*fi)*(ridge(x,k)-.42)+.03*smoothstep(.1,.9,abs(x-.03));
    float m=smoothstep(.0012,-.0012,y-top_);
    vec3 b=air(vec3(d.x,.03,d.z)); vec3 rc=mix(b*.80, body*.55+b*.20, .30+.20*fi);
    rc += b*.30*smoothstep(.05,.0,y-(top_-.07)) ;
    rc += rim*.10*amt*exp(-pow((x-.03)/.35,2.))*smoothstep(-.012,0.,y-top_);
    c=mix(c, rc, m); }
  return c;
}
bool march(vec3 o, vec3 d, int n, out float t){
  t=.05; for(int i=0;i<260;i++){ if(i>=n) break; vec3 p=o+d*t; float k=p.y-height(p.xz); if(k<.002*t) return true; t+=max(k*.42,.012+.002*t); if(t>85.||p.y>9.) break; }
  return false;
}
vec3 land(vec3 o, vec3 d, float t){
  vec3 p=o+d*t, n=normal(p.xz,.02+.002*t);
  // Wind marks: fine, bent lines that fade with distance.
  float a = p.z*5.2+1.6*sin(p.x*.55+p.z*.2)+3.*fbm(p.xz*.35), fade=exp(-t*.05);
  n = normalize(n+vec3(.025,0.,.11)*cos(a)*fade*smoothstep(.2,1.2,p.y));
  vec3 L=normalize(vec3(.05,.30-.22*sink,-1.)), K=normalize(vec3(-.5,.9,.25));
  float back=max(dot(n,L),0.), kd=max(dot(n,K),0.), fr=pow(1.-max(dot(n,-d),0.),3.2);
  float hollow=smoothstep(-1.2,3.6,p.y);
  vec3 c = body*(.16+.56*kd*kd)*mix(.45,1.1,hollow) + key*.045*pow(kd,3.);
  float side = exp(-pow((p.x/max(t,1.)-.02)/.5,2.));
  c += rim*(pow(back,2.4)*.62 + fr*.40)*mix(.25,1.,side)*(.15+.85*hollow)*edge;
  return c;
}
float stone(vec3 o, vec3 d, float far, out vec3 n){
  float best=far; for(int i=0;i<${stones.length};i++){ vec4 s=stones[i]; vec3 r=vec3(s.z*1.25,s.z*s.w,s.z);
    vec3 a=(o-vec3(s.x,.02,s.y))/r, b=d/r; float A=dot(b,b), B=dot(a,b), D=B*B-A*(dot(a,a)-1.);
    if(D>0.){ float t=(-B-sqrt(D))/A; if(t>.02&&t<best){ best=t; n=normalize((a+b*t)/r); } } }
  return best;
}
vec3 stoneLight(vec3 p, vec3 d, vec3 n){
  n=normalize(n+(vec3(noise(p.xz*5.),noise(p.xy*6.+3.),noise(p.zy*5.+7.))-.5)*.28);
  float up=max(n.y,0.), back=max(dot(n,normalize(vec3(.05,.55,-1.))),0.), fr=pow(1.-max(dot(n,-d),0.),3.);
  return body*(.10+.30*up*up) + rim*(pow(back,2.)*.30+fr*.30)*edge*smoothstep(-.05,.25,p.y);
}
// Reeds are flat strokes standing at their own depth. up is -1 for their reflection.
vec4 reed(vec3 o, vec3 d, float far, float up){
  vec2 q=d.xy/-d.z; float px=1.24/res.y; vec4 r=vec4(0.);
  for(int i=0;i<${reeds.length};i++){ vec4 s=reeds[i]; float dz=o.z-s.y; if(up>0.&&dz>far+.5) continue;
    float y=(q.y*dz+o.y)*up-feet[i], v=y/s.z; if(v<0.||v>1.) continue;
    float x=(s.x-o.x+s.w*v*v)/dz, w=.0135*(1.-.9*v)/dz;
    if(up<0.) x+=.00045*sin(y*15.+s.x*9.)*v;
    float m=smoothstep(w+px*.7,w-px*.7,abs(q.x-x))*min(1.,w/px*1.5+.22);
    if(m>r.a){ float side=exp(-pow((q.x-.02)/.5,2.)); r=vec4(body*.10+rim*edge*(.04+.34*v*v)*side, m); } }
  return r;
}
vec3 haze(vec3 c, vec3 p, vec3 d, float t){
  vec3 b=air(normalize(vec3(d.x,.02,d.z)));
  float f=1.-exp(-pow(t*.0200,2.1)); c=mix(c, b*.72, f*.86);
  // Mist lies in the hollows, thicker further away.
  float m=smoothstep(2.4,-.4,p.y)*smoothstep(16.,44.,t)*(.45+.75*fbm(p.xz*vec2(.16,.3)+vec2(time*.07,0.)));
  return mix(c, b*.86, clamp(m*.62,0.,.75));
}
vec3 shade(vec2 uv){
  vec3 o = vec3(look.x, 4.6+look.y, 3.); vec3 d = normalize(vec3(uv.x*.62, uv.y*.62+.185, -1.));
  float t; bool hit=march(o,d,260,t);
  float tw = d.y<0. ? (o.y-0.)/-d.y : 1e5;
  float tn=min(hit?t:80.,tw); vec3 sn; float ts=stone(o,d,tn,sn);
  vec4 rd=reed(o,d,min(ts,tn)*-d.z,1.);
  if(ts<tn){ vec3 p=o+d*ts; vec3 c=haze(stoneLight(p,d,sn),vec3(p.x,.9,p.z),d,ts); return mix(c,rd.rgb,rd.a); }
  if(tw<(hit?t:80.)){
    vec3 p=o+d*tw; float w=exp(-tw*.03);
    vec3 n=normalize(vec3((noise(p.xz*vec2(.7,2.2)+vec2(0.,time*.35))-.5)*.012*w, 1., (noise(p.xz*vec2(.5,2.6)+vec2(9.,9.+time*.45))-.5)*.035*w));
    vec3 r=reflect(d,n); r.y=abs(r.y)+.002; float tr, open=0.; vec3 c;
    if(march(p+vec3(0.,.02,0.),r,110,tr)) c=haze(land(p,r,tr),p+r*tr,r,tr+tw)*.5; else { c=sky(r); open=1.; }
    vec3 rn; float rs=stone(p,r,14.,rn); if(rs<14.){ c=stoneLight(p+r*rs,r,rn)*.7; open=0.; }
    vec4 mr=reed(o,d,0.,-1.); c=mix(c,mr.rgb*.6,mr.a*.32); open*=1.-mr.a*.32;
    float fr=.58+.42*pow(1.-max(dot(n,-d),0.),3.);
    c=mix(body*.18, c, fr);
    c += mix(.12,1.,open)*glow*amt*.34*exp(-pow((p.x/tw+.06)/.20,2.))*(.55+.45*noise(p.xz*vec2(.35,3.)+vec2(time*.12,time*.6)))*smoothstep(0.,.7,-height(p.xz));
    return mix(haze(c,vec3(p.x,.9,p.z),d,tw), rd.rgb, rd.a);
  }
  vec3 c = hit ? haze(land(o,d,t),o+d*t,d,t) : sky(d);
  return mix(c, rd.rgb, rd.a);
}
void main(){
  vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 j=vec2(float(i%2),float(i/2))*.5-.25; vec2 uv=(2.*(gl_FragCoord.xy+j)-res)/res.y; c+=shade(uv); } c/=4.;
  c=c/(1.+max(max(c.r,max(c.g,c.b))-.85,0.)); gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy)-.5)*.012;
}` })));

const tm=(a,b,k)=>{const A=ALL[a],B=ALL[b];for(const n in A)typeof A[n]==='string'?u[n].value.copy(new THREE.Color(A[n]).lerp(new THREE.Color(B[n]),k)):u[n].value=A[n]+(B[n]-A[n])*k;u.sink.value=Math.sin(Math.PI*k)};
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x), out=[], shot=()=>{r.render(s,cam);out.push(r.domElement.toDataURL('image/jpeg',.88))};
if(q.get('m')==='live')for(let i=+q.get('a');i<+q.get('b');i++){const t=i/10;u.time.value=t;const x=ease((t-1.2)/1)-2*ease((t-2.4)/1.1)+ease((t-3.7)/1);u.look.value.set(.38*x,-.05*Math.abs(x));shot()}
if(q.get('m')==='light')for(let i=+q.get('a');i<+q.get('b');i++){tm('gunbatimi','gece',ease(i/18));shot()}
const o=document.createElement('pre');o.id='o';o.textContent=out.join('|');document.body.appendChild(o);