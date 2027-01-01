// Heat Check's picture: one shader that works out a temperature for every pixel, then colours it like a thermal camera.
const View = (() => {
  const canvas = document.getElementById("arena");
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, desynchronized: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const vs = `#version 300 es
  void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
  const fs = `#version 300 es
  precision highp float; out vec4 o;
  uniform vec2 uRes; uniform float uTime,uHeat,uTan,uShift; uniform vec2 uAim; uniform int uMap;
  uniform int uNT; uniform vec4 uT[8]; uniform float uTh[8];
  uniform int uNB; uniform vec4 uB[6]; uniform float uBk[6];
  uniform int uNC; uniform vec3 uC[3]; uniform vec3 uCh;
  const vec3 EYE=vec3(0,1.7,0), LO=vec3(-13,0,-15), HI=vec3(13,8.5,15);
  float hash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float noise(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z); }
  vec3 iron(float t){ t=clamp(t,0.,1.);
    vec3 c=mix(vec3(.022,.016,.085),vec3(.095,.045,.33),smoothstep(0.,.17,t)); c=mix(c,vec3(.42,.055,.55),smoothstep(.15,.36,t)); c=mix(c,vec3(.80,.10,.40),smoothstep(.34,.53,t));
    c=mix(c,vec3(.96,.36,.10),smoothstep(.5,.69,t)); c=mix(c,vec3(1.,.74,.16),smoothstep(.67,.85,t)); return mix(c,vec3(1.,.985,.89),smoothstep(.84,1.,t)); }
  vec3 ice(float t){ t=clamp(t,0.,1.); return mix(mix(vec3(.01,.03,.07),vec3(.02,.25,.38),smoothstep(0.,.4,t)),mix(vec3(.15,.78,.80),vec3(.97,1.,.98),smoothstep(.72,1.,t)),smoothstep(.36,.74,t)); }
  float box(vec3 ro,vec3 rd,vec3 c,vec3 h,out vec3 n){ vec3 m=1./rd,k=abs(m)*h,q=-m*(ro-c),a=q-k,b=q+k; float s=max(max(a.x,a.y),a.z),e=min(min(b.x,b.y),b.z); if(s>e||e<0.||s<0.) return 1e9; n=-sign(rd)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz); return s; }
  // Temperature of whatever a ray meets.
  float temp(vec3 ro,vec3 rd,float px,bool full){
    vec3 a=(LO-ro)/rd,b=(HI-ro)/rd,m=max(a,b); float t=min(min(m.x,m.y),m.z); vec3 p=ro+rd*t;
    vec3 n=step(m,m.yzx)*step(m,m.zxy);
    float flow=noise(p*.32+vec3(0,-uTime*.10,uTime*.06)),k=.055+.13*flow+uHeat*.13;
    k+=.045*smoothstep(8.,0.,p.y);
    // contour lines, like a heat map
    if(full){ float iso=(flow+p.y*.06)*9.,w=fwidth(iso)+.0001; k+=.05*(1.-smoothstep(0.,1.6,abs(fract(iso-.5)-.5)/w))*(.6+uHeat); }
    vec2 g=n.x>.5?p.yz:n.y>.5?p.xz:p.xy; if(full&&n.y>.5){ vec2 f=abs(fract(g*.5-.5)-.5)/(fwidth(g*.5)+.0001); k+=.05*(1.-min(min(f.x,f.y),1.))*exp(-t*.07); }
    for(int i=0;i<uNT;i++){ vec3 d=p-uT[i].xyz; k+=.34*uTh[i]*exp(-dot(d,d)/(7.*uT[i].w+2.2)); }
    for(int i=0;i<uNC;i++){ vec3 bn; float s=box(ro,rd,uC[i],uCh,bn); if(s<t){ t=s; p=ro+rd*s; vec3 q=abs((p-uC[i])/uCh); float e=max(min(q.x,q.y),min(max(q.x,q.y),q.z)); k=.10+.05*noise(p*2.)+.05*p.y+uHeat*.1+.10*smoothstep(.93,.985,max(q.x,q.y)); for(int j=0;j<uNT;j++){ vec3 d=p-uT[j].xyz; k+=.3*uTh[j]*exp(-dot(d,d)*.9); } } }
    for(int i=0;i<uNT;i++){ vec3 c=uT[i].xyz-ro; float r=uT[i].w,b2=dot(c,rd); if(b2<0.||b2>t+.9) continue; float d=length(c-rd*b2),aa=px*b2;
      k+=uTh[i]*.20*exp(-max(d-r,0.)/(r*.75))*step(r,d+aa)*step(b2,t+.02);
      float in_=1.-smoothstep(r-aa,r+aa,d); if(in_>0.&&b2-r<t){ float z=sqrt(max(r*r-d*d,0.))/r; vec3 q=ro+rd*(b2-z*r)-uT[i].xyz; float h=.60+.40*pow(z,.8)+.05*(noise(q*5./r+uTime*1.5)-.5); k=mix(k,h*mix(.5,1.,uTh[i]),in_); } }
    for(int i=0;i<uNB;i++){ vec3 c=uB[i].xyz-ro; float b2=dot(c,rd); if(b2<0.) continue; float d=length(c-rd*b2),g2=uB[i].w,R=.35+2.6*(1.-exp(-g2*5.)),f=exp(-g2*5.5)*uBk[i]; k+=f*(.75*exp(-pow((d-R)/(.10+g2*.35),2.))+.55*exp(-d*d*3.)); }
    return k; }
  void main(){ vec2 u=(gl_FragCoord.xy*2.-uRes)/uRes.y; u.x-=uShift; float px=2.2*uTan/uRes.y;
    vec3 rd=normalize(vec3(u*uTan,-1.)); float cp=cos(uAim.y),sp=sin(uAim.y),cy=cos(uAim.x),sy=sin(uAim.x);
    rd=vec3(rd.x,rd.y*cp-rd.z*sp,rd.y*sp+rd.z*cp); rd=vec3(rd.x*cy-rd.z*sy,rd.y,rd.x*sy+rd.z*cy);
    float k=temp(EYE,rd,px,true);
    if(rd.y<-.01){ float t=-EYE.y/rd.y; vec3 p=EYE+rd*t; if(t<15.5&&abs(p.x)<13.){ float fr=.10+.42*pow(1.-abs(rd.y),4.); float hid=0.; for(int i=0;i<uNC;i++){ vec3 bn; if(box(EYE,rd,uC[i],uCh,bn)<t) hid=1.; } for(int i=0;i<uNT;i++){ vec3 c=uT[i].xyz-EYE; float b2=dot(c,rd); if(b2<t&&length(c-rd*b2)<uT[i].w) hid=1.; }
      if(hid<.5){ vec3 r2=vec3(rd.x,-rd.y,rd.z); float g=0.; for(int i=0;i<uNT;i++){ vec3 c=uT[i].xyz-p; float b2=dot(c,r2); if(b2<0.) continue; float d=length(c-r2*b2); g+=uTh[i]*(1.-smoothstep(uT[i].w*.75,uT[i].w*1.35,d)); } k+=fr*min(g,1.); } } }
    k+=(hash(vec3(gl_FragCoord.xy,uTime*60.))-.5)*.012; k*=1.-.16*dot(u,u)*.35;
    o=vec4(uMap==1?ice(k):uMap==2?vec3(pow(clamp(k,0.,1.),.9)):iron(k),1); }`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
  const at = {}; for (const n of ["uRes", "uTime", "uHeat", "uTan", "uShift", "uAim", "uMap", "uNT", "uT", "uTh", "uNB", "uB", "uBk", "uNC", "uC", "uCh"]) at[n] = gl.getUniformLocation(prog, n);
  const T = new Float32Array(32), Th = new Float32Array(8), B = new Float32Array(24), Bk = new Float32Array(6), C = new Float32Array(9);
  let scale = 1, slow = 0, quick = 0;
  // 80 degrees across a 16:9 screen, the same as Fortnite.
  const TAN = Math.tan(40 * Math.PI / 180) * 9 / 16;
  return {
    TAN, canvas, get scale() { return scale; },
    // If frames come late, draw fewer pixels rather than letting your aim feel heavy.
    pace(ms) { if (ms > 60) return; if (ms > 11.5) slow++; else quick++; if (slow + quick >= 90) { if (slow > 55 && ms > 11.5 && scale > .5) scale = Math.max(.5, scale - .125); slow = quick = 0; } },
    draw(s) {
      const d = Math.min(devicePixelRatio || 1, 1.5) * scale, w = Math.max(2, Math.round(canvas.clientWidth * d)), h = Math.max(2, Math.round(canvas.clientHeight * d)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.uniform2f(at.uRes, w, h); gl.uniform1f(at.uTime, s.time); gl.uniform1f(at.uHeat, s.heat); gl.uniform1f(at.uTan, TAN); gl.uniform1f(at.uShift, s.shift || 0); gl.uniform2f(at.uAim, s.yaw, s.pitch); gl.uniform1i(at.uMap, s.map);
      const n = Math.min(8, s.targets.length); for (let i = 0; i < n; i++) { const t = s.targets[i]; T.set(t.pos, i * 4); T[i * 4 + 3] = t.show; Th[i] = t.glow; } gl.uniform1i(at.uNT, n); gl.uniform4fv(at.uT, T); gl.uniform1fv(at.uTh, Th);
      const b = s.bursts.slice(-6); b.forEach((x, i) => { B.set(x.pos, i * 4); B[i * 4 + 3] = x.age; Bk[i] = x.power; }); gl.uniform1i(at.uNB, b.length); gl.uniform4fv(at.uB, B); gl.uniform1fv(at.uBk, Bk);
      s.covers.forEach((c, i) => C.set(c, i * 3)); gl.uniform1i(at.uNC, s.covers.length); gl.uniform3fv(at.uC, C); gl.uniform3f(at.uCh, .95, 1.45, .3);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
})();
