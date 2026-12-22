/* La porte : une ville vue à travers l'arc du logo, un mur de zellige qui s'éclaire sous la main,
   un sol qui reçoit la lumière. WebGL brut, aucune bibliothèque. */
import { photo, calm } from './lib.jsx';
export const ARCH = (x, y, w, h) => { const c = (a, b) => `${(x + a * w).toFixed(1)},${(y + b * w).toFixed(1)}`, H = h / w; return `M${c(0, 0)}C${c(-0.05, 0.17)} ${c(-0.22, 0.25)} ${c(-0.42, 0.33)}C${c(-0.78, 0.47)} ${c(-1, 0.68)} ${c(-1, 1.05)}L${c(-1, H)}L${c(1, H)}L${c(1, 1.05)}C${c(1, 0.68)} ${c(0.78, 0.47)} ${c(0.42, 0.33)}C${c(0.22, 0.25)} ${c(0.05, 0.17)} ${c(0, 0)}Z`; };
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;uniform vec2 R,M,sz;uniform float t,p;uniform sampler2D A,B,K;uniform vec4 X;uniform vec3 ca,cb;
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float star(vec2 f){f=abs(f);return min(max(f.x,f.y),(f.x+f.y)*.7071);}
vec2 cov(vec2 u,float b,float i){vec2 s=i>b?vec2(b/i,1.):vec2(1.,i/b);return (u-.5)*s*.93+.5;}
vec3 view(vec2 q){float b=2.*X.z/(X.w-X.y);vec2 d=(M-.5)*vec2(.05,.03);float z=1.-.03*sin(t*.12);vec2 g=q*vec2(6.,6./b),id=floor(g),f=fract(g)-.5;
 float dl=length((id+.5)/6.-vec2(.5,.5/b))*.75+h1(id)*.22,l=clamp(p*2.1-dl,0.,1.),r=l*l*(3.-2.*l)*.5,s=star(f);
 vec3 a=texture2D(A,cov((q-.5)*z+.5+d,b,sz.x)).rgb,c=texture2D(B,cov((q-.5)*z+.5+d+f*(1.-l)*.06,b,sz.y)).rgb;
 float on=step(s,r*1.01)*step(.001,l);vec3 o=mix(a,c,on);float e=smoothstep(.03,.0,abs(s-r))*step(.001,l)*step(l,.999);return o+e*vec3(.95,.76,.45);}
float lat(vec2 u,float w){vec2 f=fract(u)-.5,g=abs(f);float s=star(f),l=abs(s-.33);l=min(l,max(abs(g.x-g.y)*.7071,.33-min(g.x,g.y)));l=min(l,max(min(g.x,g.y),.466-max(g.x,g.y)));return smoothstep(w,w*.25,l);}
void main(){vec2 x=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),m=(M-.5)*R.y*.014,y=x-m;vec4 k=texture2D(K,y/R);vec2 q=vec2((y.x-X.x)/(2.*X.z)+.5,(y.y-X.y)/(X.w-X.y));vec3 pig=mix(ca,cb,smoothstep(.2,.8,p));vec3 n=vec3(.02,.078,.09);vec3 c;
 float md=length(x-M*R)/R.y;
 if(y.y<X.w){vec2 u=(y-vec2(X.x,X.w))/(R.y*.094);vec2 id=floor(u);float wv=.5+.5*sin(length(id)*.55-t*.7);float li=.05+.75*exp(-md*md*26.)+k.g*.55+wv*wv*wv*.07;
  c=n*(.75+.5*(1.-q.y))+pig*k.g*.30;c+=lat(u,.022)*vec3(.80,.66,.44)*li;c+=smoothstep(.335,.325,star(fract(u)-.5))*pig*(exp(-md*md*40.)*.22+pow(wv,8.)*.05*h1(id));
  if(k.r>.003){vec3 v=view(clamp(q,0.,1.));v=mix(v,v*v*(3.-2.*v),.35);v*=1.-.18*smoothstep(.55,1.,q.y);c=mix(c,v,k.r);}c=mix(c,vec3(.86,.72,.48)*(.55+.6*k.g+.5*exp(-md*4.)),k.b);
 }else{float d=(y.y-X.w)/R.y,z=d+.055;vec2 u=vec2((y.x-X.x)/R.y/z*.62,.30/z);float s=(y.x-X.x)/(X.z*(1.+d*5.2)),li=smoothstep(1.25,.55,abs(s))*exp(-d*5.);
  vec3 v=view(vec2(clamp(s*.5+.5,.02,.98),clamp(1.-d*2.2,0.,1.)));float fade=smoothstep(0.,.06,d)*.7+.3;c=n*.8+v*li*.42+pig*li*.16;float w=.02+.012/z*.4;c+=lat(u,min(w,.12))*vec3(.85,.70,.46)*(li*.7+.05+.3*exp(-md*md*22.))*fade;c+=smoothstep(.33,.32,star(fract(u)-.5))*v*li*.25;}
 c*=1.-.35*pow(abs(x.x/R.x-.5)*2.,3.);gl_FragColor=vec4(c,1.);}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export function hero(cv, door, first, onFail) {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) { onFail(); return null; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { onFail(); return null; } gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['R', 'M', 'sz', 't', 'p', 'A', 'B', 'K', 'X', 'ca', 'cb'].forEach((n) => (U[n] = gl.getUniformLocation(pr, n))); gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.uniform1i(U.K, 2);
  const tex = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  const K = tex(), cache = {}; const get = (key) => (cache[key] ||= new Promise((ok, no) => { const i = new Image(); if (/^https:/.test(key)) i.crossOrigin = 'anonymous'; i.onload = () => { const x = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); ok({ x, r: i.width / i.height }); }; i.onerror = no; i.src = photo(key); }));
  let W, H, X = [0, 0, 1, 1], M = [0.5, 0.45], Mt = [0.5, 0.45], a = null, b = null, p = 1, t0 = performance.now(), from = 0, raf = 0, vis = true, dead = false, dirty = true, job = 0; const still = calm();
  const size = () => { const d = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.6 : 1.4), r = cv.getBoundingClientRect(), o = door.getBoundingClientRect(); if (!r.width) return; W = cv.width = Math.round(r.width * d); H = cv.height = Math.round(r.height * d); gl.viewport(0, 0, W, H);
    X = [(o.left - r.left + o.width / 2) * d, (o.top - r.top) * d, (o.width / 2) * d, (o.bottom - r.top) * d]; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    const path = (k) => { const w = X[2] * k; return new Path2D(ARCH(X[0], X[1] - X[2] * (k - 1) * 1.25, w, X[3] - X[1] + X[2] * (k - 1) * 1.25 + 4)); };
    g.save(); g.shadowColor = '#0f0'; g.fillStyle = '#0f0'; for (const q of [0.5, 1.3]) { g.shadowBlur = X[2] * q; g.globalAlpha = 0.5; g.fill(path(1)); } g.restore(); g.fillStyle = '#f00'; g.fill(path(1)); g.strokeStyle = '#00f'; for (const [k, w] of [[1.0, 2.4], [1.09, 1], [1.14, 3.2]]) { g.lineWidth = w * d; g.stroke(path(k)); }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, K); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); dirty = true; };
  const draw = (now) => { raf = 0; if (dead) return; if (a && vis && W) { if (from) { p = Math.min(1, (now - from) / 1500); if (p >= 1) { from = 0; a = b; } dirty = true; } M = M.map((v, i) => v + (Mt[i] - v) * 0.07);
      if (!still || dirty) { gl.uniform2f(U.R, W, H); gl.uniform2f(U.M, ...M); gl.uniform1f(U.t, still ? 8 : (now - t0) / 1000); gl.uniform1f(U.p, p); gl.uniform4f(U.X, ...X); gl.uniform2f(U.sz, a.r, b.r); gl.uniform3f(U.ca, ...a.c); gl.uniform3f(U.cb, ...b.c); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.x); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.x); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, K); gl.drawArrays(gl.TRIANGLES, 0, 3); dirty = false; } }
    if (vis && !document.hidden) raf = requestAnimationFrame(draw); };
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(draw); };
  const mv = (e) => { const r = cv.getBoundingClientRect(); Mt = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }; if (!still) addEventListener('pointermove', mv, { passive: true });
  const ro = new ResizeObserver(size); ro.observe(cv); ro.observe(door); const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; wake(); }); io.observe(cv); document.addEventListener('visibilitychange', wake); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; onFail(); });
  const show = async (key, pig) => { const n = ++job; let x; try { x = await get(key); } catch { return; } if (n !== job || dead) return; const o = { ...x, c: rgb(pig) }; if (!a) { a = b = o; p = 1; cv.classList.add('on'); } else { if (from) a = b; b = o; p = still ? 1 : 0; from = still ? 0 : performance.now(); if (still) a = b; } dirty = true; wake(); };
  size(); show(...first); wake();
  return { show, warm: (k) => get(k).catch(() => {}), stop: () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', mv); document.removeEventListener('visibilitychange', wake); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
