/* Marqilligent : un petit robot modelé en vraie 3D (champ de distances, WebGL brut, aucune bibliothèque).
   Antenne en jamour de minaret, visière en arc, khatim sur la poitrine. Sans WebGL rapide : le même en SVG. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { calm } from './lib.jsx';
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;uniform vec2 R,L;uniform float t,w,b,th;
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box(vec3 p,vec3 s,float r){vec3 q=abs(p)-s+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 c,float r){vec3 u=p-a,v=c-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-r;}
float disc(vec3 p,float r,float h){vec2 d=vec2(length(p.yz)-r,abs(p.x)-h);return length(max(d,0.))+min(max(d.x,d.y),0.)-.02;}
float sm(float a,float c,float k){float h=max(k-abs(a-c),0.)/k;return min(a,c)-h*h*k*.25;}
float star(vec2 f,float r){f=abs(f);return min(max(f.x,f.y),(f.x+f.y)*.7071)-r;}
vec3 hd(vec3 p){p.y-=.36;p.xz=r2(-L.x*.55)*p.xz;p.yz=r2(-L.y*.35+.04)*p.yz;p.xy=r2(sin(t*.9)*.045+w*.10)*p.xy;return p;}
vec2 mn(vec2 a,vec2 c){return a.x<c.x?a:c;}
vec2 map(vec3 p){p.y-=sin(t*1.7)*.035;vec3 q=hd(p);
 vec2 d=vec2(box(q,vec3(.74,.55,.52),.36),1.);
 d=mn(d,vec2(box(q-vec3(0.,-.02,.40),vec3(.55,.37,.17),.17),2.));
 vec3 e=vec3(abs(q.x)-.76,q.y+.02,q.z);d=mn(d,vec2(disc(e,.17,.05),3.));
 float j=cap(q,vec3(0.,.5,0.),vec3(0.,1.02,0.),.022);j=min(j,length(q-vec3(0.,.65,0.))-.105);j=min(j,length(q-vec3(0.,.83,0.))-.074);j=min(j,length(q-vec3(0.,.97,0.))-.05);d=mn(d,vec2(j,3.));
 d=mn(d,vec2(cap(p,vec3(0.,-.5,0.),vec3(0.,.0,0.),.085),3.));vec3 o=p-vec3(0.,-.76,0.);o.xz=r2(-L.x*.2)*o.xz;float bd=sm(box(o,vec3(.42,.36,.32),.27),length((o-vec3(0.,.20,0.))*vec3(.8,1.3,1.))-.30,.1);d=mn(d,vec2(bd,4.));
 d=mn(d,vec2(length(vec2(length(o.xz)-.17,o.y-.40))-.055,3.));
 vec3 s=vec3(.44,-.62,.02),h=vec3(.66,-1.0,.16);vec3 l=vec3(-p.x,p.yz);d=mn(d,vec2(cap(l,s,h,.085),1.));d=mn(d,vec2(length(l-h)-.125,3.));
 float g=w*(.55+.45*sin(t*9.));vec3 k=mix(h,vec3(.98+.10*sin(t*9.),-.14,.20),smoothstep(0.,1.,w*1.0));d=mn(d,vec2(cap(p,s,k,.085),1.));d=mn(d,vec2(length(p-k)-.125,3.));return d;}
vec3 nor(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
vec3 env(vec3 r){float u=r.y*.5+.5;vec3 c=mix(vec3(.05,.13,.14),vec3(.95,.93,.86),smoothstep(.35,.95,u));c+=vec3(1.,.55,.25)*pow(max(dot(r,normalize(vec3(.8,-.1,.35))),0.),6.)*.7;return c+vec3(1.)*smoothstep(.93,.97,dot(r,normalize(vec3(-.55,.75,.55))));}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec3 ro=vec3(0.,.12,7.),rd=normalize(vec3(u*2.78,-7.)+vec3(0.,-.06,0.));float px=2.78/7./R.y,z=5.4,bz=0.,be=1e3;vec2 d;float hit=0.;
 for(int i=0;i<54;i++){d=map(ro+rd*z);float q=d.x/(px*z);if(q<be){be=q;bz=z;}if(q<.35){hit=1.;bz=z;break;}z+=d.x*.92;if(z>8.8)break;}
 float al=hit>.5?1.:clamp(1.2-be,0.,1.);if(al<=0.){gl_FragColor=vec4(0.);return;}
 vec3 p=ro+rd*bz,n=nor(p),r=reflect(rd,n),kl=normalize(vec3(-.55,.75,.6));float m=map(p).y;
 float df=max(dot(n,kl),0.),sk=n.y*.5+.5,fr=pow(1.-max(dot(n,-rd),0.),3.),ao=clamp(map(p+n*.16).x/.16,0.,1.)*.6+.4,sh=1.;float zz=.05;for(int i=0;i<9;i++){float q=map(p+kl*zz).x;sh=min(sh,7.*q/zz);zz+=clamp(q,.05,.2);}sh=clamp(sh,0.,1.)*.75+.25;
 vec3 c,gl=vec3(1.,.80,.46);float sp=pow(max(dot(r,kl),0.),40.);vec3 q=hd(p-vec3(0.,sin(t*1.7)*.035,0.));
 if(m<2.5){vec3 sc=vec3(.93,.90,.82);sc=sc*(df*sh*.85+sk*.38+.06)*ao+sp*.35*sh;float vi=box(q,vec3(.74,.55,.52),.36)-box(q-vec3(0.,-.02,.40),vec3(.55,.37,.17),.17);c=vec3(.012,.055,.065)+env(r)*(.05+.35*fr);vec2 v=q.xy-vec2(L.x*.05,.02+L.y*.04);
  float ey=length(max(abs(vec2(abs(v.x)-.225,v.y-.03))-vec2(.012,.085*b),0.))-.062*mix(.55,1.,b);float sm_=abs(length(vec2(v.x,v.y+.04))-.13)-.018;sm_=max(sm_,v.y+.125);
  if(th>.5){ey=1.;sm_=1.;for(int i=0;i<3;i++){float f=float(i);ey=min(ey,length(v-vec2((f-1.)*.22,.05*sin(t*6.-f*1.1)))-.06);}}
  float g=min(ey,sm_);if(q.z>.3)c=mix(c+gl*exp(-max(g,0.)*13.)*.42,gl*1.12+vec3(0.,.05,.12),smoothstep(.012,-.012,g));c=mix(sc,c,smoothstep(-.012,.012,vi));}
 else if(m<3.5){c=vec3(.86,.62,.30)*env(r)*1.05+vec3(.20,.13,.05)*(df*sh+.4);c*=ao;if(abs(q.x)>.80&&abs(q.x)<.9&&length(q.yz)<.2)c=mix(c,vec3(.04,.16,.18),smoothstep(.012,-.004,abs(star(q.yz+vec2(.02,0.),.085))-.012));}
 else{c=vec3(.05,.235,.255);c=c*(df*sh*1.5+sk*.75+.12)*ao+sp*.35*sh+env(r)*fr*.35;vec2 v=p.xy-vec2(L.x*.05,-.84+sin(t*1.7)*.035);if(p.z>.1){float s=star(v,.085);c=mix(c+gl*exp(-max(s,0.)*22.)*.28,gl*(.92+.12*sin(t*2.4)),smoothstep(.01,-.006,abs(s+.02)-.018)+smoothstep(.01,-.006,length(v)-.028));}}
 c+=vec3(.95,.66,.38)*fr*.35*max(n.x,0.);c=c/(1.+max(c-.8,0.)*.6);gl_FragColor=vec4(clamp(c,0.,1.)*al,al);}`;
function start(cv, st, ok, bad) {
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true }); if (!gl) return bad();
  const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return bad(); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['R', 'L', 't', 'w', 'b', 'th']) U[n] = gl.getUniformLocation(pr, n);
  const still = calm(), L = [0, 0], G = [0, 0]; let raf = 0, last = 0, w = 0, t0 = performance.now(), slow = 0, idle = 0, dead = false, shown = true;
  const size = (k) => { const s = Math.round(cv.clientWidth * k); if (s && cv.width !== s) { cv.width = cv.height = s; gl.viewport(0, 0, s, s); } }; let dpr = Math.min(2, devicePixelRatio || 1); size(dpr);
  const draw = (now) => { const t = (now - t0) / 1000, c = t % 4.3, bl = c < 0.16 && t > 1 ? Math.abs(c - 0.08) / 0.08 : 1, hi = st.wave || (t > 0.8 && t < 3) || t % 14 < 1.8 && t > 10;
    w += ((hi && !still ? 1 : 0) - w) * 0.09; for (const i of [0, 1]) L[i] += ((still ? [-0.35, 0.05][i] : G[i]) - L[i]) * 0.08; if (still) { L[0] = -0.35; L[1] = 0.05; }
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.L, L[0], L[1]); gl.uniform1f(U.t, still ? 0 : t); gl.uniform1f(U.w, w); gl.uniform1f(U.b, still ? 1 : bl); gl.uniform1f(U.th, st.think ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const loop = (now) => { raf = 0; if (dead || !shown) return; raf = requestAnimationFrame(loop); if (now - last < 30) return; if (last && now - last > 90 && now - last < 1000) slow++; last = now;
    if (slow > 25) { slow = 0; if (dpr > 1) { dpr = 1; size(1); } else { end(); return bad(); } } if (now - idle > 3500) { G[0] = Math.sin(now / 2100) * 0.6 - 0.2; G[1] = Math.sin(now / 1700) * 0.25; } draw(now); };
  const move = (e) => { const r = cv.getBoundingClientRect(); idle = performance.now(); G[0] = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 420)); G[1] = Math.max(-1, Math.min(1, -(e.clientY - r.top - r.height / 2) / 420)); };
  const io = new IntersectionObserver(([e]) => { shown = e.isIntersecting; if (shown && !raf && !still) raf = requestAnimationFrame(loop); }); io.observe(cv);
  const lost = (e) => { e.preventDefault(); end(); bad(); }; cv.addEventListener('webglcontextlost', lost); if (!still) addEventListener('pointermove', move, { passive: true });
  function end() { if (dead) return; dead = true; cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', move); cv.removeEventListener('webglcontextlost', lost); }
  draw(performance.now()); ok(); return () => { end(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
const K = 'M0-9L2.6-6.4H6.4V-2.6L9 0L6.4 2.6V6.4H2.6L0 9L-2.6 6.4H-6.4V2.6L-9 0L-6.4-2.6V-6.4H-2.6Z';
const Flat = () => <svg viewBox="0 0 120 120" class="rb-f"><g class="rb-b"><path d="M78 88L92 102M42 88L28 102" stroke="#E9E3D2" stroke-width="8" stroke-linecap="round" /><circle cx="93" cy="103" r="6" fill="#CDB07B" /><circle cx="27" cy="103" r="6" fill="#CDB07B" /><rect x="40" y="78" width="40" height="36" rx="13" fill="#17545A" /><path d={K} transform="translate(60 96)" fill="none" stroke="#FFD08A" stroke-width="1.8" /><path d="M60 10V32" stroke="#CDB07B" stroke-width="2.4" /><circle cx="60" cy="25" r="5" fill="#CDB07B" /><circle cx="60" cy="16.5" r="3.6" fill="#CDB07B" /><circle cx="60" cy="10" r="2.4" fill="#E7C98F" /><rect x="19" y="44" width="9" height="18" rx="4" fill="#B8965A" /><rect x="92" y="44" width="9" height="18" rx="4" fill="#B8965A" /><rect x="24" y="29" width="72" height="50" rx="20" fill="#F1ECDD" /><rect x="33" y="36" width="54" height="36" rx="13" fill="#07191C" /><g class="rb-e" fill="#FFD08A"><rect x="44" y="43" width="7" height="15" rx="3.5" /><rect x="69" y="43" width="7" height="15" rx="3.5" /></g><path d="M54 62Q60 67 66 62" fill="none" stroke="#FFD08A" stroke-width="2.4" stroke-linecap="round" /></g></svg>;
export function Robot({ wave = false, think = false, class: k = '' }) {
  const cv = useRef(), st = useRef({}), [m, setM] = useState(''); st.current.wave = wave; st.current.think = think;
  useEffect(() => { let stop, live = true; const go = () => { if (live && cv.current) stop = start(cv.current, st.current, () => live && setM('gl'), () => live && setM('no')); }; const i = window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 200); return () => { live = false; (window.cancelIdleCallback || clearTimeout)(i); stop && stop(); }; }, []);
  return <span class={'robot ' + m + ' ' + k} aria-hidden="true">{m !== 'gl' && <Flat />}{m !== 'no' && <canvas ref={cv} />}</span>;
}
