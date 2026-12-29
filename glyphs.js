// The night, drawn in glyphs. From gait winter's living glyphs (doux-v3, lib/gait/livingGlyphs.js): a picture that
// bends in the wind under a fine screen of strokes (. · : ¦ ! | l I) picked by brightness and turned to follow its
// edges. There the run leans on it; here each condition of the night edits the glyphs in its own way:
//   temperature  how heavy the strokes are, and whether the light leans cold or warm
//   wind         which way and how far everything bends and drags
//   trains       soft patches that glide out of line on the hats, more of them the more lines are delayed
//   the sun      which side the light falls from, and how bright the strokes are
//   my run       rows drawn sideways on the kick, and strokes that lean with it across the bottom
//   rain, snow   strokes or dots falling, only when it's really coming down
// The song moves the glyphs but never their brightness, so nothing flashes.
// Raw WebGL, one canvas. Without WebGL the page is simply plain.
window.Glyphs = (() => {
const make = () => {
  const CHARS = ['.', '·', ':', '¦', '!', '|', 'l', 'I'], ASP = .8, BOXES = 8;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D uImg,uAt;
uniform vec2 uRes,uCell,uIsz,uDir;
uniform vec4 uBox[${BOXES}];
uniform float uHold[${BOXES}];uniform float uSpin,uSoft,uSag,uT,uWind,uGust,uSmear,uWeight,uWarm,uAir,uLive,uShow,uSlip,uSkip,uWas,uGlide,uTear,uTurn,uKick,uJit,uTick,uFlip,uTrain,uWet,uFall,uWetOn,uSunX,uDay,uBase,uInk;
const vec3 LUM=vec3(.299,.587,.114),GROUND=vec3(.122,.055,.063);
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 tuv(vec2 uv){float k=max(uRes.x/uIsz.x,uRes.y/uIsz.y);uv.x=mix(uv.x,1.-uv.x,uFlip);if(uSpin!=0.){vec2 q=(uv-.5)*uRes;float c=cos(uSpin),s=sin(uSpin);uv=vec2(c*q.x+s*q.y,c*q.y-s*q.x)/uRes+.5;}return (uv-.5)*uRes/(uIsz*k)+.5;}
vec3 pic(vec2 uv){return pow(texture2D(uImg,tuv(uv)).rgb,vec3(1.3));}     // daylight, brought down toward night
float lum(vec2 uv){return dot(pic(uv),LUM);}
// the gusts, travelling the way the wind really blows
float field(vec2 uv){vec2 p=uv*vec2(uRes.x/uRes.y,1.),d=uDir*uT;
  return (n(p*vec2(2.2,3.2)-d*.55)*.7+n(p*7.5-d*1.1)*.3)*2.-1.;}
vec2 bend(vec2 uv,float W){return uv-uDir*W*uWind*.034*(.3+.7*lum(uv));}
// bright parts drag downwind, in streaks that breathe with the gusts
vec3 smear(vec2 q,float W){vec3 c=pic(q);if(uSmear<.001)return c;
  vec2 d=uDir*vec2(uRes.y/uRes.x,1.)*uSmear*.16*(.55+.45*W);vec3 a=vec3(0.);float w=0.;
  for(int i=1;i<=6;i++){float f=float(i)/6.,m;vec3 s=pic(q-d*f);m=dot(s,LUM);m*=m*(1.-f*.7);a+=s*m;w+=m;}
  return w>.001?max(c,mix(c,a/w,.7)):c;}
float slip(vec2 id,float k){vec2 p=id/vec2(15.,7.);return smoothstep(.72-.4*uSlip,.95-.4*uSlip,n(p+k*7.3))*(n(p*.6+k*3.1+40.)-.5)*6.5;}
void main(){
  vec2 px=vec2(v.x,1.-v.y)*uRes,uv=px/uRes;
  // the glyphs are a net, and the name and the place hang in it: the net stretches open behind them, sags under
  // their weight and bunches up below
  vec2 disp=vec2(0.);float deep=0.,lit=0.;
  for(int i=0;i<${BOXES};i++){vec4 b=uBox[i];if(b.z>0.){vec2 q=px-b.xy,k=b.zw+uSoft;float far=length(max(abs(q)-b.zw+uSoft*.3,0.));float w=(1.-smoothstep(0.,uSoft*1.3,far))*uHold[i];   // nothing moves past uSoft from the words
    disp+=q/k*uSoft*.2*w+vec2(0.,uSoft*uSag*.5*w);deep=max(deep,w);lit+=w*clamp(q.y/k.y,-1.,1.);}}
  vec2 net=px-disp,id=floor(net/uCell),lc=fract(net/uCell)-.5,e=uCell/uRes;uv-=disp*.4/uRes;vec2 cuv=uv+((id+.5)*uCell-net)/uRes;
  if(uShow<.004){gl_FragColor=vec4(GROUND,1.);return;}
  // the trains: on the hats, soft-edged patches glide a little out of line, from where they were to somewhere new
  float late=mix(slip(id,uWas),slip(id,uSkip),uGlide)*uTrain;
  // each kick draws a few rows sideways, and they ease back
  float row=n(vec2(id.y*.3,uKick*5.3))*2.-1.;late+=row*abs(row)*4.5*uTear;
  vec2 su=uv+vec2(late*e.x,0.),sc=cuv+vec2(late*e.x,0.);
  float F0=field(uv),F=field(cuv);
  vec3 bg=smear(bend(su,F0),F0*.5+.5);
  vec2 cw=bend(sc,F);vec3 cc=smear(cw,F*.5+.5);
  vec2 gr=vec2(lum(cw+vec2(e.x,0.))-lum(cw-vec2(e.x,0.)),lum(cw+vec2(0.,e.y))-lum(cw-vec2(0.,e.y)));
  float gs=smoothstep(.015,.14,length(gr))*.7,ea=atan(gr.y,gr.x+1e-5);ea-=3.14159*floor(ea/3.14159+.5);
  float a=ea*gs+F*uGust*(1.-gs*.6);
  float shade=clamp(.88+uSunX*(uv.x-.5)*.5,.6,1.);vec3 light=mix(vec3(.84,.95,1.12),vec3(1.14,.98,.78),uWarm)*uAir*shade;bg*=light;cc*=light;float L=dot(cc,LUM);
  float lv=smoothstep(.02,.85,L)*uWeight+(h(id)-.5)*.12,cover=uAir;
  vec3 tint=cc*(1.3+.5*uDay)+.06;float lift=0.;
  a+=step(h(id+uTick*1.7),uJit)*1.5708*uTurn;     // the melody: scattered strokes turn over and back
  // rain and snow
  if(uWetOn>.01){vec2 g=vec2(id.x+id.y*uDir.x*uWind*.25,id.y);float col=floor(g.x),sp=mix(26.,5.,step(1.5,uFall))*(.7+.6*h(vec2(col,1.)));
    float at=fract((g.y-uT*sp)/38.+h(vec2(col,2.))),on=step(h(vec2(col,5.)),uWet)*(uFall<1.5?smoothstep(.80,1.,at):step(.96,at));
    on*=uWetOn;a=mix(a,-uDir.x*uWind*.4,on);lv=mix(lv,uFall<1.5?.7:.2,on);tint=mix(tint,uFall<1.5?vec3(.56,.75,.71):vec3(.93,.95,.98),on);lift=max(lift,on);}
  vec2 q=lc;float r=uCell.x/uCell.y;q.x*=r;float c=cos(a),s=sin(a);q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y);q.x/=r;q+=.5;
  float inb=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
  float slot=floor(clamp(lv,0.,.999)*${CHARS.length}.);
  float gm=texture2D(uAt,vec2((slot+clamp(q.x,0.,1.))/${CHARS.length}.,clamp(q.y,0.,1.))).a*inb;
  gm*=1.-.5*smoothstep(.1,1.,deep);vec3 base=min(bg,1.)*uBase*(1.+.5*gm);
  vec3 col=mix(base,min(tint*1.08+lift*.12,1.)*uInk,clamp(gm*(.34+.66*max(min(L*1.25,1.),lift)),0.,1.));
  col*=clamp(1.-.1*deep+.16*lit,.5,1.15);
  gl_FragColor=vec4(mix(GROUND,col*mix(.8,1.,uLive),uShow),1.);
}`;
  let gl = null, U = {}, canvas = null, boxes = new Float32Array(BOXES * 4), holds = new Float32Array(BOXES), size = [0, 0], cell = 0, isz = [1, 1], tImg, tAt, W = 0, H = 0;

  let shown = null;
  function picture(img) {                    // any loaded picture, in its own colours
    shown = img;
    isz = [img.naturalWidth || img.width, img.naturalHeight || img.height];
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tImg); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }
  function atlas(px) {
    if (cell === px) return; cell = px;
    const sh = Math.max(24, Math.ceil(px * 2.5)), sw = Math.round(sh * ASP), c = document.createElement('canvas'); c.width = CHARS.length * sw; c.height = sh;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + Math.round(sh * .8) + 'px ui-monospace,Menlo,Consolas,monospace';
    CHARS.forEach((ch, i) => x.fillText(ch, (i + .5) * sw, .53 * sh));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tAt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }
  function setup() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    U = new Proxy({}, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k)) });
    const tex = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    tImg = tex(0); tAt = tex(1); gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uAt, 1); cell = 0; if (shown) picture(shown);
  }
  function start(el) {
    canvas = el;
    try { gl = el.getContext('webgl', { antialias:false, alpha:false, powerPreference:'low-power' }); if (!gl) return false; setup(); }
    catch (e) { console.warn('glyphs: off', e); gl = null; return false; }
    el.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; });
    el.addEventListener('webglcontextrestored', () => { gl = el.getContext('webgl'); try { setup(); } catch (e) { gl = null; } });
    return true;
  }
  // rects: what hangs in the net, in CSS px within the canvas
  let words = []; const clear = rects => { words = rects; };
  function draw(cssW, cssH, look, px, soft) {
    if (!gl || !cssW) return;
    const d = Math.min(px < 7 ? 2 : 1.5, devicePixelRatio || 1); W = Math.round(cssW * d); H = Math.round(cssH * d);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const c = px * d; atlas(c); gl.viewport(0, 0, W, H);
    boxes.fill(0); words.slice(0, BOXES).forEach((r, i) => { holds[i] = r.hold ?? 1; boxes.set([(r.left + r.right) / 2 * d, (r.top + r.bottom) / 2 * d, (r.right - r.left) / 2 * d, (r.bottom - r.top) / 2 * d], i * 4); });
    gl.uniform4fv(U['uBox[0]'], boxes); gl.uniform1fv(U['uHold[0]'], holds); gl.uniform1f(U.uSoft, soft * d); gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uCell, c * ASP, c); gl.uniform2f(U.uIsz, isz[0], isz[1]);
    gl.uniform2f(U.uDir, look.dir[0], look.dir[1]); for (const k in look) if (k !== 'dir') gl.uniform1f(U['u' + k], look[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { start, draw, clear, picture: img => { shown = img; if (gl) picture(img); } };
};
return { ...make(), make };
})();

// Headers: a word breaks into coarser pixels when the song rises above its running level, some words more than others,
// and heals a step at a time. Kuronuri's levels share their widths, so nothing moves. Used by the front page and /work
window.Pixels = els => {
  const RES = [10, 20, 35, 50, 70, 100], doc = document; let ready = false;
  const heads = [...els].map(h => {
    const words = h.textContent.trim().split(/\s+/).map(w => { const b = doc.createElement('b'); b.textContent = w; b.style.fontWeight = 'inherit'; return { b, res:0, was:0, seed:.35 + .65 * Math.random() }; });
    words[Math.floor(Math.random() * words.length)].seed = 1;     // at least one word in every header answers
    h.replaceChildren(...words.flatMap((w, n) => n ? [' ', w.b] : [w.b])); return { h, words, on:false };
  });
  const seen = new IntersectionObserver(es => es.forEach(e => { heads.find(s => s.h === e.target).on = e.isIntersecting; })); heads.forEach(s => seen.observe(s.h));
  Promise.all([20, 50, 70, 100].map(v => doc.fonts.load("400 20px 'Kuronuri " + v + "'"))).then(() => { ready = true; }).catch(() => {});
  const hear = (rise, frames) => {
    for (const s of heads) for (const w of s.words) {
      const to = ready && s.on ? Math.min(4, Math.max(0, rise - .012) * 70 * w.seed * w.seed) : 0;
      w.res += (to - w.res) * (1 - Math.pow(to > w.res ? .5 : .95, frames)); const at = Math.round(w.res);
      if (at !== w.was) { w.was = at; w.b.style.fontFamily = at ? "'Kuronuri " + RES[at] + "',Georgia,serif" : ''; }
    }
  };
  return { heads, hear };
};
