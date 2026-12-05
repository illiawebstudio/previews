const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* marquee duplicate */
$('#mq').innerHTML += $('#mq').innerHTML;

/* nav, progress, glow */
addEventListener('scroll', () => {
  const h = document.documentElement;
  $('#progress').style.transform = `scaleX(${h.scrollTop / (h.scrollHeight - h.clientHeight)})`;
  $('#nav').classList.toggle('scrolled', h.scrollTop > 40);
}, {passive:true});
const glow = $('#glow'); let gx = innerWidth / 2, gy = innerHeight / 3, tx = gx, ty = gy;
addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; }, {passive:true});
(function gl() { gx += (tx - gx) * .12; gy += (ty - gy) * .12; glow.style.transform = `translate3d(${gx}px,${gy}px,0)`; requestAnimationFrame(gl); })();
$('#burger').onclick = () => $('#menu').classList.toggle('open');
$$('#menu a').forEach(a => a.onclick = () => $('#menu').classList.remove('open'));
$$('.lang span').forEach(s => s.onclick = () => { $$('.lang span').forEach(x => x.classList.remove('on')); s.classList.add('on'); });

/* smooth anchors: native browser scrolling (no wheel hijack) */
window.__smoothTo = y => scrollTo({top:y, behavior:RM ? 'auto' : 'smooth'});

/* reveal + counters */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  e.target.querySelectorAll('.count').forEach(c => {
    const to = +c.dataset.to, t0 = performance.now();
    const step = t => { const p = Math.min((t - t0) / 1600, 1); c.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  io.unobserve(e.target);
}), {threshold:.15});
$$('.reveal').forEach(el => io.observe(el));

/* tilt + shine */
$$('.tilt').forEach(c => {
  let raf = 0, ev = null;
  c.addEventListener('pointerenter', () => { c.style.transition = 'border-color .4s, transform .25s cubic-bezier(.2,.8,.2,1)'; });
  c.addEventListener('pointermove', e => {
    ev = e; if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; const r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
      if (!RM) c.style.transform = `perspective(1000px) rotateX(${(.5 - y) * 5}deg) rotateY(${(x - .5) * 5}deg) translate3d(0,-4px,0)`;
    });
  });
  c.addEventListener('pointerleave', () => { c.style.transition = 'border-color .4s, transform .9s cubic-bezier(.2,.8,.2,1)'; c.style.transform = ''; });
});

/* hero flow field canvas */
(() => {
  const cv = $('#flow'), ctx = cv.getContext('2d');
  const devicePixelRatio = 1;
  let W, H, pts = [], mouse = {x:-999, y:-999}, on = true;
  const resize = () => { W = cv.width = cv.offsetWidth * devicePixelRatio; H = cv.height = cv.offsetHeight * devicePixelRatio; };
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(frame); } on = v; }).observe(cv);
  resize(); addEventListener('resize', resize);
  cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = (e.clientX - r.left) * devicePixelRatio; mouse.y = (e.clientY - r.top) * devicePixelRatio; });
  const N = innerWidth < 700 ? 300 : 650;
  for (let i = 0; i < N; i++) pts.push({x:Math.random() * W, y:Math.random() * H, l:Math.random() * 200, h:Math.random()});
  let t = 0;
  const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const cols = ['rgba(62,230,255,.2)', 'rgba(62,230,255,.32)', 'rgba(62,230,255,.44)', 'rgba(123,92,255,.5)'];
  function frame() {
    if (!on) return;
    t += .003;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(5,8,13,.12)'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) paths[i] = new Path2D();
    const R2 = 180 * 180;
    for (const p of pts) {
      const a = Math.sin(p.x * .0018 + t) * 1.4 + Math.cos(p.y * .0022 - t * 1.3) * 1.2;
      let vx = Math.cos(a) * 1.3 + .9, vy = Math.sin(a) * 1.3;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < R2) { const d = Math.sqrt(d2) || 1; vx += dx / d * 3; vy += dy / d * 3; }
      const nx = p.x + vx * 1.3, ny = p.y + vy * 1.3;
      const b = p.h > .82 ? 3 : p.h > .55 ? 2 : p.h > .27 ? 1 : 0;
      paths[b].moveTo(p.x, p.y); paths[b].lineTo(nx, ny);
      p.x = nx; p.y = ny; p.l--;
      if (p.l < 0 || p.x > W || p.y < 0 || p.y > H) { p.x = Math.random() * W * .3; p.y = Math.random() * H; p.l = 100 + Math.random() * 200; }
    }
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = cols[i]; ctx.stroke(paths[i]); }
    if (!RM && on) requestAnimationFrame(frame);
  }
  frame();
})();

/* HUD simulation: 85% -> 52%, loops */
(() => {
  const arc = $('#arc'), rhEl = $('#rh'), st = $('#status'), fl = $('#flowv'), ta = $('#tA'), sp = $('#spark');
  let rh = 85, target = 52, hist = [];
  function tick() {
    if (rh > target + .3) rh -= (rh - target) * .035 + .02; else rh = target + Math.sin(Date.now() / 900) * .6;
    const done = rh < target + 1.5;
    rhEl.textContent = Math.round(rh);
    arc.style.strokeDashoffset = 540 - 540 * rh / 100;
    fl.textContent = (done ? 4.2 : 9.8 + (rh - target) * .2).toFixed(1) + ' L/h';
    ta.textContent = (29 + Math.sin(Date.now() / 2000) * .4).toFixed(1) + '°';
    st.className = 'status' + (done ? ' ok' : '');
    st.textContent = done ? '● Consigne atteinte · mode éco' : '▲ Déshumidification en cours…';
    hist.push(rh); if (hist.length > 60) hist.shift();
    sp.setAttribute('points', hist.map((v, i) => `${i * 5},${46 - (v - 40) / 50 * 44}`).join(' '));
  }
  setInterval(tick, 120);
  setInterval(() => { rh = 78 + Math.random() * 8; }, 22000);
})();

/* selector */
(() => {
  const area = $('#area'), wt = $('#wt');
  let type = .13, cover = .8;
  const ranges = [[0,'Murale Inverter'],[90,'Au sol / Gainable'],[400,'Gainable grande capacité'],[1200,'Industrielle · DEH-1000P']];
  function seg(id, cb) { $$(id + ' button').forEach(b => b.onclick = () => { $$(id + ' button').forEach(x => x.classList.remove('on')); b.classList.add('on'); cb(+b.dataset.v); calc(); }); }
  seg('#ptype', v => type = v); seg('#cover', v => cover = v);
  let shown = 0;
  function calc() {
    const A = +area.value, T = +wt.value;
    [area, wt].forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
    $('#areaO').textContent = A + ' m²'; $('#wtO').textContent = T + ' °C';
    const evap = A * type * (1 + (T - 26) * .045);
    const cap = Math.round(evap * 24 * cover * 1.15 / 5) * 5;
    $('#evap').textContent = evap.toFixed(1) + ' kg/h';
    $('#target').textContent = type > .2 ? '50–60 %' : '40–50 %';
    let r = ranges[0][1]; for (const [m, n] of ranges) if (cap >= m) r = n;
    $('#range').textContent = r;
    const load = Math.min(100, Math.round(cap / 2000 * 100));
    $('#load').style.width = Math.max(4, load) + '%'; $('#loadT').textContent = load + '%';
    const from = shown, t0 = performance.now();
    const anim = t => { const p = Math.min((t - t0) / 500, 1); shown = Math.round(from + (cap - from) * (1 - Math.pow(1 - p, 3))); $('#cap').textContent = shown.toLocaleString('fr-FR'); if (p < 1) requestAnimationFrame(anim); };
    requestAnimationFrame(anim);
    $('#askBtn').onclick = () => { $('#fm').value = `Piscine ${A} m², eau ${T} °C — capacité estimée ${cap} L/24h (${r}).`; $('#fprod').value = 'Déshumidificateur'; };
  }
  area.oninput = wt.oninput = calc; calc();
})();

/* world map — dotted, fully offline (embedded land mask, Natural Earth projection) + hub zoom */
(() => {
  const cv = $('#world'), ctx = cv.getContext('2d'), box = $('#mapbox'), tip = $('#mtip'), zp = $('#zpanel');
  const DPR = Math.min(devicePixelRatio || 1, 1.5);
  const MASK = '720;720;720;213,2,58,1,6,30,410;195,40,32,50,403;184,52,21,5,5,39,7,1,406;177,51,7,80,8,11,386;171,4,4,49,4,103,216,1,168;168,10,4,41,4,103,124,3,1,4,83,11,164;167,18,2,3,4,26,5,100,71,17,41,4,86,14,162;167,19,1,31,11,95,58,5,3,6,4,14,132,14,160;149,2,21,15,3,18,18,96,60,19,147,12,3,3,154;136,3,11,9,4,4,5,37,9,103,62,18,154,2,4,9,150;155,5,3,6,8,5,4,22,6,107,64,13,5,3,154,8,152;133,7,27,5,12,20,13,104,67,9,5,6,312;120,7,57,18,18,102,66,7,169,7,149;117,10,13,2,24,11,4,23,14,101,73,1,98,6,65,12,3,5,138;115,8,4,6,6,5,11,9,8,6,19,3,22,97,163,15,59,31,133;126,11,4,7,7,10,9,7,10,6,44,80,156,13,55,43,47,13,72;125,23,10,6,3,5,3,25,43,77,152,12,54,49,47,16,2,6,62;133,7,28,4,5,23,45,75,151,9,53,50,54,4,16,3,60;111,11,124,74,149,8,56,47,140;112,16,30,2,4,1,4,9,8,2,11,2,46,72,149,7,48,63,56,3,75;111,16,1,2,14,1,2,4,6,8,3,9,4,6,3,7,1,9,42,65,153,7,47,77,8,10,27,4,73;110,27,2,3,2,5,6,11,2,6,6,8,1,10,2,1,2,1,45,65,150,7,26,7,16,97,22,5,75;109,12,2,20,1,6,7,10,2,3,8,19,1,9,41,61,153,7,27,7,5,1,4,5,2,96,21,20,61;109,10,3,28,10,7,2,3,8,31,38,66,148,8,26,7,4,3,1,106,6,1,14,21,60;0,5,41,2,65,5,6,27,16,8,6,36,36,63,150,7,21,10,3,113,3,40,55,2;41,14,68,30,14,9,5,39,31,58,3,4,92,12,48,6,20,11,3,171,41;36,29,39,2,23,2,2,24,10,10,9,38,27,57,95,18,73,12,2,172,40;34,44,18,12,2,1,3,3,9,32,4,5,2,7,13,6,2,2,6,20,26,62,85,23,3,1,56,2,11,11,2,173,20,13,7;33,50,5,34,5,28,6,7,3,8,10,8,10,19,32,52,86,32,53,9,6,9,3,189,4,17,2;0,2,25,103,3,9,4,1,24,8,1,3,6,8,11,16,33,50,86,42,31,2,9,1,3,12,5,8,3,211;0,5,22,104,12,7,13,4,4,13,4,9,15,14,28,48,89,47,10,4,10,6,2,26,1,10,2,211;0,8,22,111,3,12,4,24,3,10,9,4,4,17,22,42,95,51,7,5,5,48,4,210;0,10,22,165,9,3,5,18,20,41,95,54,6,3,5,49,4,211;0,10,1,6,18,160,18,23,17,39,95,55,7,3,2,50,4,212;0,19,9,5,3,152,24,13,2,9,17,36,24,4,4,1,3,6,55,42,6,6,3,4,1,56,1,215;0,1,1,17,6,162,25,12,4,7,19,31,27,19,53,21,4,21,11,279;0,1,7,7,11,160,2,4,12,22,5,2,22,25,35,17,51,20,8,19,10,280;9,6,12,158,3,7,8,25,27,24,34,19,50,21,6,21,3,4,3,279,1;13,1,24,145,4,10,8,2,6,17,26,23,36,15,50,22,5,24,3,282,4;38,141,8,6,1,5,17,14,26,22,40,8,52,22,5,312,3;19,3,13,144,10,1,26,8,1,6,27,19,99,22,5,315,2;30,146,17,3,23,7,3,1,29,16,98,23,6,317,1;29,145,18,2,6,1,3,5,2,3,9,4,33,15,96,24,8,283,3,24,7;28,145,27,1,3,12,45,14,95,25,8,282,3,21,11;29,143,32,13,45,12,96,25,8,270,6,5,3,19,14;29,27,1,8,2,104,33,17,47,6,96,25,8,269,8,1,5,17,17;26,3,2,24,2,7,6,101,34,16,48,4,97,27,8,6,6,253,13,13,3,2,19;36,18,2,5,17,93,34,16,8,3,139,26,20,252,13,5,33;36,16,5,1,23,90,33,17,7,5,138,9,1,15,11,242,5,4,5,7,10,6,34;36,2,3,12,30,90,30,20,4,7,137,7,4,12,13,237,35,6,35;45,7,35,87,31,30,114,4,20,2,8,10,15,234,35,7,36;45,4,3,3,37,83,31,30,112,4,31,10,16,231,34,11,35;43,4,4,3,39,82,32,30,111,8,23,2,3,9,10,3,2,230,35,13,34;42,3,49,89,24,30,111,7,22,4,4,8,9,235,35,14,34;40,3,53,89,21,31,112,5,22,5,4,7,10,233,36,15,34;36,6,54,92,17,34,110,7,20,4,2,7,13,231,38,13,36;34,3,60,96,11,37,109,7,20,3,3,2,17,230,39,13,36;31,3,65,96,6,44,98,5,3,7,19,3,14,2,4,231,40,12,37;99,96,6,45,96,6,5,6,18,5,2,3,4,243,4,1,32,10,39;94,2,5,94,7,44,95,7,6,6,17,264,4,1,26,8,40;94,2,6,94,6,46,93,7,3,10,9,272,1,3,26,8,40;96,1,5,94,7,46,92,6,4,12,6,277,26,5,43;96,1,7,93,6,46,92,5,5,12,5,279,26,4,43;104,94,4,45,94,3,6,12,6,274,1,4,26,3,44;105,139,2,3,102,12,3,275,3,3,26,1,46;106,135,4,3,102,11,2,278,3,3,73;103,137,5,2,102,2,1,1,10,278,3,4,72;106,4,1,115,5,3,10,5,111,281,3,5,71;108,4,1,111,10,2,7,10,103,285,3,5,71;109,4,2,107,3,6,11,11,99,3,1,284,4,2,74;111,1,3,106,2,7,12,12,97,289,4,2,74;111,3,1,105,1,9,11,14,98,286,5,1,75;112,107,1,10,19,1,2,3,100,283,6,2,74;112,121,19,2,102,77,3,201,7,3,73;112,119,1,3,3,1,118,64,4,5,6,200,8,1,75;112,128,118,62,7,3,6,199,85;112,126,119,28,2,32,7,7,1,200,10,1,75;112,114,3,5,123,28,5,28,9,2,6,198,10,3,74;112,111,5,4,125,20,1,7,6,26,20,195,11,4,73;112,108,8,2,127,18,5,7,4,26,22,192,12,8,69;111,108,123,26,3,2,8,6,7,22,24,189,12,10,69;111,107,124,24,12,1,2,7,8,20,27,180,3,1,13,8,72;111,107,124,24,11,2,4,7,8,18,27,178,19,3,2,2,73;112,107,123,24,11,2,5,8,7,17,9,7,11,177,20,2,78;112,104,126,22,22,7,6,19,5,12,7,177,22,2,77;111,104,127,19,16,2,9,7,4,9,4,2,4,184,2,15,21,3,77;111,101,130,19,16,3,10,3,2,2,2,6,1,2,6,186,4,13,23,4,76;112,100,130,18,17,3,11,2,7,6,7,186,4,4,2,6,25,4,76;112,99,130,19,17,2,13,2,7,5,7,185,5,2,6,4,25,4,76;113,97,131,19,32,1,8,5,7,182,15,6,23,4,77;114,93,1,2,132,17,32,1,10,6,5,183,14,7,22,3,78;115,92,135,17,26,6,12,5,6,184,3,1,10,6,19,5,78;115,92,135,15,21,2,7,4,12,3,9,184,1,5,8,6,17,6,78;116,92,139,9,10,16,7,1,14,2,9,189,9,6,14,9,78;116,92,140,2,11,20,38,2,4,3,4,169,12,6,13,9,79;117,91,150,24,50,168,13,6,10,1,1,11,78;118,90,140,6,2,26,25,5,14,2,4,167,14,5,7,16,79;119,88,140,34,44,2,5,167,14,3,8,14,82;121,84,141,34,51,169,22,4,2,1,1,4,86;123,80,142,36,50,170,20,2,2,4,1,2,88;125,77,141,39,48,171,18,5,1,2,93;126,74,142,46,14,2,26,172,17,5,96;126,73,142,49,10,7,23,173,18,2,97;126,72,143,50,9,10,19,175,16,3,97;127,3,3,64,143,52,8,16,3,4,5,176,17,1,98;128,2,4,63,144,55,4,203,117;128,3,3,47,7,9,144,262,117;129,2,4,46,8,1,3,5,143,115,5,143,116;130,2,3,35,8,3,13,4,141,117,5,143,116;131,2,3,33,25,5,139,91,1,27,5,142,116;132,2,3,30,28,4,138,120,6,140,117;131,4,4,27,28,5,135,93,4,27,6,138,118;131,4,4,26,30,5,133,94,4,28,7,135,119;133,3,4,25,31,4,2,2,1,1,127,95,4,28,7,3,4,126,120;135,2,4,24,31,4,5,1,125,97,5,27,14,126,120;136,1,4,25,31,3,131,98,5,26,2,1,9,1,2,124,121;136,2,5,22,33,1,131,99,5,29,7,3,8,8,4,105,122;136,3,5,21,38,2,125,100,4,29,6,4,21,104,4,2,116;137,2,6,20,39,1,124,102,4,28,5,6,21,102,4,2,117;139,1,6,19,163,103,6,39,20,99,5,3,117;140,1,6,17,164,103,6,41,20,95,7,3,117;148,16,28,9,126,105,6,41,20,93,9,1,118;149,15,27,2,3,8,123,106,5,42,19,42,2,44,14,1,118;149,16,35,6,120,108,4,41,20,38,7,41,135;149,16,16,5,17,4,119,108,4,40,22,34,10,31,4,3,138;47,1,101,17,13,7,18,5,118,107,5,38,28,29,11,29,5,2,139;149,17,13,6,20,6,116,107,6,36,30,27,12,28,147;48,2,99,18,12,6,29,5,108,107,7,34,31,25,16,25,6,4,138;48,2,100,18,10,7,29,7,106,108,7,33,31,24,17,24,6,4,139;152,17,7,9,30,8,105,107,7,32,32,23,19,24,5,4,139;153,18,1,12,20,3,4,7,1,1,6,3,99,108,7,30,33,22,21,23,6,1,22,4,115;156,28,21,1,122,109,7,27,35,21,22,24,28,4,115;158,25,144,111,7,25,37,18,24,25,27,4,115;161,22,144,111,7,22,40,17,25,26,26,4,115;163,20,144,111,8,19,42,16,26,4,2,21,24,4,116;166,2,5,19,135,112,7,18,43,14,34,22,23,3,117;174,19,133,114,5,18,45,12,35,23,22,3,117;175,19,131,117,4,13,50,11,36,22,22,3,117;176,17,133,117,3,12,51,11,36,22,23,5,114;180,13,133,118,2,9,54,11,36,22,24,6,112;182,11,133,119,2,4,59,11,36,3,2,17,22,2,3,2,112;185,8,133,120,1,3,60,10,37,3,2,17,23,1,4,1,112;186,7,23,1,110,120,63,10,37,3,5,13,24,1,6,2,109;187,6,22,2,3,1,106,119,15,1,49,9,37,3,6,12,26,1,5,1,109;188,4,20,4,3,4,106,118,9,6,49,9,37,2,7,11,27,2,3,2,109;188,5,16,15,10,1,2,1,92,118,3,11,50,8,37,2,8,9,22,1,5,1,1,2,1,1,110;188,5,16,7,1,12,2,4,1,2,93,131,50,7,38,1,11,5,24,1,7,2,112;189,1,1,4,14,7,2,19,95,129,52,5,39,1,12,3,24,1,7,2,113;192,3,5,4,4,30,95,128,52,5,2,2,35,2,11,2,24,1,8,1,5,1,108;193,8,2,2,2,32,95,127,52,3,4,2,34,4,10,1,24,1,13,4,107;194,5,4,38,93,126,55,1,3,4,33,5,45,7,107;197,3,3,39,92,126,60,3,35,3,43,9,107;204,39,92,124,61,3,36,2,43,1,3,5,107;205,39,93,122,61,3,37,3,30,2,13,3,1,1,107;205,40,93,120,62,3,37,4,29,2,13,3,109;205,47,88,21,9,88,103,4,27,5,13,1,109;205,50,86,18,11,87,94,4,6,5,24,8,122;205,51,86,5,24,85,95,5,5,6,22,8,123;205,52,115,1,5,77,97,5,4,6,21,9,123;205,53,121,76,98,5,4,5,20,8,125;205,53,121,75,100,5,3,5,19,9,125;204,54,121,74,102,5,3,4,16,13,124;203,56,120,73,104,5,3,4,15,13,124;202,58,119,71,107,7,2,2,11,17,19,1,104;202,58,119,70,109,7,2,1,10,19,12,1,5,2,103;200,60,119,69,110,8,12,18,4,9,6,2,103;200,59,120,67,113,8,11,17,5,1,6,1,7,2,103;199,63,116,67,114,8,11,17,4,1,15,1,104;199,64,1,1,113,66,116,7,12,16,4,2,5,1,15,6,92;198,71,109,66,117,8,10,15,5,6,16,7,92;198,73,107,65,118,8,11,13,5,6,20,5,5,3,83;198,73,108,63,120,8,10,13,5,6,22,3,4,7,80;200,76,104,61,122,9,8,13,5,6,21,4,3,11,19,1,57;200,81,100,59,124,8,12,2,1,6,5,3,1,3,7,2,2,5,4,21,18,1,55;198,85,99,58,124,8,17,3,7,2,1,3,8,1,12,1,1,21,15,2,54;198,86,99,56,126,7,27,2,2,3,23,22,12,1,1,1,54;197,88,98,55,129,5,27,2,2,1,1,1,27,19,11,2,55;198,91,95,54,130,4,27,2,4,1,29,17,10,2,5,1,50;198,92,94,54,131,3,64,18,3,6,6,2,49;198,92,95,53,134,4,52,1,8,18,4,2,9,2,48;199,91,95,53,133,7,3,3,44,1,8,17,17,1,1,1,46;200,90,96,53,134,13,51,17,20,1,45;201,89,96,52,141,10,47,13,1,6,21,1,42;202,88,96,52,145,8,5,1,38,3,2,7,5,5,22,1,40;202,88,96,53,150,1,4,4,2,5,5,4,27,6,6,4,24,1,38;203,86,97,53,169,3,34,1,8,5,23,1,37;203,85,98,54,159,2,6,3,45,5,20,2,38;204,83,100,53,167,2,48,4,59;204,82,101,54,242,1,36;205,81,101,54,183,2,18,2,74;205,80,102,54,184,2,17,2,74;206,78,103,54,181,12,9,3,74;206,78,102,55,17,2,161,13,10,3,73;207,75,103,56,16,3,160,13,10,4,73;207,75,103,56,15,4,160,12,11,4,73;208,74,103,56,15,4,152,4,3,13,11,5,72;208,74,102,57,14,6,149,7,2,12,12,7,70;210,72,102,57,13,7,148,23,11,8,42,1,26;211,71,102,57,12,8,148,25,9,8,69;213,69,101,57,9,11,148,28,7,8,43,1,24,1;215,67,101,56,9,12,145,1,1,30,5,10,65,2,1;217,65,101,54,11,11,146,34,3,10,68;217,64,103,51,13,11,146,47,63,2,3;219,62,103,49,15,11,145,48,63,1,4;219,62,104,47,16,10,145,50,67;220,61,104,46,18,9,145,51,66;220,60,106,44,19,9,143,55,64;220,59,107,43,19,9,140,60,31,1,31;220,59,108,43,18,9,136,65,31,2,29;220,58,109,43,17,10,134,68,31,2,28;220,58,110,43,16,9,134,69,32,2,27;220,57,112,42,16,9,132,73,32,1,26;219,57,113,42,16,9,131,75,58;219,53,117,42,16,9,132,74,58;219,50,120,42,16,8,132,76,57;219,48,122,42,16,8,132,77,56;219,46,124,40,19,6,133,78,55;219,45,125,38,22,3,136,78,54;219,44,127,35,162,79,54;218,45,127,36,161,79,54;218,45,127,36,161,79,54;218,45,128,34,163,78,54;218,45,128,34,163,79,53;218,45,129,33,164,78,53;217,45,131,31,165,78,53;217,44,132,30,167,77,53;217,43,134,28,168,77,53;217,43,135,26,169,76,54;217,42,136,26,170,75,54;217,41,138,24,171,75,54;217,40,139,23,172,28,4,43,54;217,39,140,22,174,23,12,38,55;217,38,141,20,175,19,18,36,56;217,37,142,19,176,17,21,6,1,27,57;216,37,144,15,178,18,22,4,2,27,57;216,27,1,9,144,6,187,9,31,3,2,27,58;216,28,3,4,148,1,192,5,34,1,3,1,1,25,44,1,13;215,30,392,24,45,3,11;215,30,393,23,46,2,11;214,32,393,21,48,1,11;214,32,394,20,49,1,10;213,33,394,20,49,3,8;213,32,396,18,50,4,2,2,3;213,31,399,6,1,5,54,8,3;213,28,410,3,55,7,4;213,23,472,6,6;213,23,473,5,6;213,22,475,4,6;212,23,415,1,54,1,4,3,7;212,18,420,7,47,4,2,2,8;212,18,420,7,46,6,11;212,1,1,17,1,1,418,5,46,6,12;212,1,1,18,419,5,46,5,13;214,16,421,4,45,6,14;214,16,469,7,14;211,1,2,15,467,7,17;211,18,466,8,17;211,15,468,8,18;211,14,468,8,19;210,15,469,6,20;210,16,494;211,17,492;210,18,492;209,19,492;209,17,272,1,221;209,16,272,4,219;209,15,274,2,220;209,14,497;210,12,498;210,12,20,2,476;210,12,16,6,476;210,12,498;212,7,1,3,497;211,7,1,5,496;213,12,495;214,13,493;216,13,491;220,5,2,2,491;720;720;720;720;720;720;720;720;720';
  const MW = 720, MH = 290, mask = new Uint8Array(MW * MH);
  MASK.split(';').forEach((row, y) => { let x = 0, v = 0; row.split(',').forEach(n => { n = +n; if (v) mask.fill(1, y * MW + x, y * MW + x + n); x += n; v ^= 1; }); });
  const isLand = (lon, lat) => { const x = Math.floor((lon + 180) * 2), y = Math.floor((85 - lat) * 2); return x >= 0 && x < MW && y >= 0 && y < MH && mask[y * MW + x] === 1; };
  const neX = l => { const l2 = l * l, l4 = l2 * l2; return .8707 - .131979 * l2 + l4 * (-.013791 + l4 * (.003971 * l2 - .001529 * l4)); };
  const neY = l => { const l2 = l * l, l4 = l2 * l2; return l * (1.007226 + l2 * (.015085 + l4 * (-.044475 + .028874 * l2 - .005916 * l4))); };
  const RAD = Math.PI / 180, LAT_T = 84, LAT_B = -57;
  let W, H, k, ox, oy, HB = [], dots = [], fine = [], mouse = null, hover = null, t0 = performance.now();
  const base = ([lon, lat]) => [ox + lon * RAD * neX(lat * RAD) * k, oy - neY(lat * RAD) * k];
  const baseInv = ([x, y]) => { const ty = (oy - y) / k; let lo = -90, hi = 90; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; neY(m * RAD) < ty ? lo = m : hi = m; } const lat = (lo + hi) / 2; return [(x - ox) / k / neX(lat * RAD) / RAD, lat]; };
  // camera
  const cam = {x:0, y:0, s:1}; let anim = null, focus = null;
  const T = ([x, y]) => [(x - cam.x) * cam.s + W / 2, (y - cam.y) * cam.s + H / 2];
  const proj = c => T(base(c));
  const invert = ([x, y]) => baseInv([(x - W / 2) / cam.s + cam.x, (y - H / 2) / cam.s + cam.y]);

  const HUBS = [
    {n:'France', s:'Entrepôt · Europe', c:[2.35, 46.6], col:'#3ee6ff', zoom:5.2, view:[4, 46.5], region:'Europe · Afrique du Nord & de l’Ouest', code:'FR-HUB'},
    {n:'Dubaï', s:'Entrepôt · MEA', c:[55.27, 25.2], col:'#7b5cff', zoom:5.2, view:[60, 27], region:'Moyen-Orient · Golfe · Afrique de l’Est', code:'AE-HUB'}
  ];
  const CITIES = [
    ['Berlin',[13.4,52.5],0],['Madrid',[-3.7,40.4],0],['Rome',[12.5,41.9],0],['Varsovie',[21,52.2],0],['Stockholm',[18.1,59.3],0],
    ['Londres',[-0.1,51.5],0],['Athènes',[23.7,38],0],['Casablanca',[-7.6,33.6],0],['Lagos',[3.4,6.5],0],['Dakar',[-17.4,14.7],0],
    ['Istanbul',[29,41],1],['Riyad',[46.7,24.7],1],['Doha',[51.5,25.3],1],['Le Caire',[31.2,30],1],['Nairobi',[36.8,-1.3],1],
    ['Johannesburg',[28,-26.2],1],['Mascate',[58.4,23.6],1],['Amman',[35.9,31.9],1],['Bakou',[49.9,40.4],1]
  ].map(([n, c, h]) => ({n, c, h, s:'Zone de distribution'}));
  HUBS.forEach((h, i) => h.count = CITIES.filter(c => c.h === i).length);

  function build() {
    const r = cv.getBoundingClientRect();
    W = cv.width = Math.max(300, r.width) * DPR; H = cv.height = Math.max(150, r.height) * DPR;
    const xMax = Math.PI * neX(0), yT = neY(LAT_T * RAD), yB = neY(LAT_B * RAD), pad = 30 * DPR;
    k = Math.min((W - pad * 2) / (2 * xMax), (H - pad * 2.4) / (yT - yB));
    ox = W / 2; oy = pad * 1.5 + yT * k;
    HB = HUBS.map(h => base(h.c));
    const gap = 6.5 * DPR, step = Math.max(.9, gap / (k * RAD));
    dots = [];
    for (let lat = LAT_T; lat >= LAT_B; lat -= step) {
      const ls = step / Math.max(.35, neX(lat * RAD) / neX(0));
      for (let lon = -180 + ls / 2; lon < 180; lon += ls) if (isLand(lon, lat)) { const [x, y] = base([lon, lat]); dots.push([x, y, Math.random(), ...HB.map(b => Math.sqrt((x - b[0]) ** 2 + (y - b[1]) ** 2))]); }
    }
    if (focus) { buildFine(focus); const [x, y] = base(focus.view); Object.assign(cam, {x, y, s:focus.zoom}); }
    else Object.assign(cam, {x:W / 2, y:H / 2, s:1});
  }
  function buildFine(h) {
    fine = [];
    const [lon0, lat0] = h.view;
    for (let lat = Math.floor((lat0 + 20) * 2) / 2 + .25; lat > lat0 - 20; lat -= .5)
      for (let lon = Math.floor((lon0 - 34) * 2) / 2 + .25; lon < lon0 + 34; lon += .5)
        if (isLand(lon, lat)) { const [x, y] = base([lon, lat]); fine.push([x, y, Math.random(), ...HB.map(b => Math.sqrt((x - b[0]) ** 2 + (y - b[1]) ** 2))]); }
  }
  build();
  let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(build, 150); });

  // camera flight: zoom out a little, travel, zoom in
  const ease = p => p < .5 ? 16 * p ** 5 : 1 - Math.pow(-2 * p + 2, 5) / 2;
  function flyTo(h) {
    focus = h;
    if (h) buildFine(h);
    const from = {...cam}, [tx, ty] = h ? base(h.view) : [W / 2, H / 2], ts = h ? h.zoom : 1, start = performance.now(), dur = RM ? 1 : 2100;
    const mid = Math.min(from.s, ts) * (from.s > 2 && ts > 2 ? .38 : .8);
    anim = now => {
      const p = Math.min((now - start) / dur, 1), e = ease(p);
      cam.x = from.x + (tx - from.x) * e; cam.y = from.y + (ty - from.y) * e;
      const ls = Math.log(from.s) + (Math.log(ts) - Math.log(from.s)) * e;
      cam.s = Math.exp(ls - Math.sin(e * Math.PI) * Math.max(0, ls - Math.log(mid)) * .55);
      if (p >= 1) { anim = null; if (!h) fine = []; }
    };
    $$('.geo-item').forEach(el => el.classList.toggle('active', h ? +el.dataset.hub === HUBS.indexOf(h) : false));
    box.classList.toggle('zoomed', !!h);
    if (h) {
      const i = HUBS.indexOf(h);
      zp.style.setProperty('--hc', h.col);
      zp.innerHTML = `<div class="zp-top"><span class="zp-code">${h.code}</span><span class="zp-live">● EN LIGNE</span></div>
        <div class="zp-name">${h.n === 'France' ? 'France' : 'Dubaï · EAU'}</div>
        <div class="zp-sub">${h.s}</div>
        <div class="zp-grid">
          <div><span>Coordonnées</span><b>${h.c[1].toFixed(2)}°N ${h.c[0].toFixed(2)}°E</b></div>
          <div><span>Zone</span><b>${h.region}</b></div>
          <div><span>Livraison</span><b>Depuis stock</b></div>
          <div><span>Assistance</span><b>24/7</b></div>
        </div>
        <div class="zp-bar"><span>Disponibilité stock</span><i><em></em></i></div>
        <div class="zp-act"><a href="#contact" class="btn btn-p">Commander depuis ce hub →</a><button class="btn btn-g" id="zpBack">← Vue mondiale</button></div>`;
      $('#zpBack').onclick = () => flyTo(null);
      $('#fprod') && zp.querySelector('.btn-p').addEventListener('click', () => { $('#fm').value = `Livraison depuis le hub ${h.n}.`; });
    }
  }
  $$('.geo-item').forEach(el => {
    const i = el.dataset.hub;
    el.style.cursor = 'pointer';
    el.onclick = () => { const h = i === undefined ? null : HUBS[+i]; flyTo(focus === h ? null : h); const y = box.getBoundingClientRect().top + scrollY - (innerHeight - box.offsetHeight) / 2; window.__smoothTo ? window.__smoothTo(y) : scrollTo({top:y, behavior:RM ? 'auto' : 'smooth'}); };
    if (i !== undefined) { el.onmouseenter = () => hover = HUBS[+i]; el.onmouseleave = () => hover = null; }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && focus) flyTo(null); });

  const routes = CITIES.map(c => ({from:HUBS[c.h], to:c, off:Math.random(), sp:.12 + Math.random() * .1}));
  box.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(); mouse = [(e.clientX - r.left) * DPR, (e.clientY - r.top) * DPR];
    const [lon, lat] = invert(mouse);
    if (isFinite(lon) && Math.abs(lon) <= 180) { $('#clat').textContent = (lat >= 0 ? '+' : '') + lat.toFixed(2) + '°'; $('#clon').textContent = (lon >= 0 ? '+' : '') + lon.toFixed(2) + '°'; }
  });
  box.addEventListener('pointerleave', () => { mouse = null; });
  cv.addEventListener('click', () => {
    if (!mouse) return;
    const h = HUBS.find(h => { const [x, y] = proj(h.c); return Math.hypot(x - mouse[0], y - mouse[1]) < 30 * DPR; });
    if (h) flyTo(focus === h ? null : h); else if (focus) flyTo(null);
  });

  const curve = (a, b) => { const [x1, y1] = proj(a), [x2, y2] = proj(b), d = Math.hypot(x2 - x1, y2 - y1); return [x1, y1, (x1 + x2) / 2, (y1 + y2) / 2 - d * .32, x2, y2]; };
  const bez = (c, p) => { const q = 1 - p; return [q*q*c[0] + 2*q*p*c[2] + p*p*c[4], q*q*c[1] + 2*q*p*c[3] + p*p*c[5]]; };
  const onScreen = (x, y, m = 40) => x > -m * DPR && x < W + m * DPR && y > -m * DPR && y < H + m * DPR;

  const SC = {}, B = new Map(); let sm = null, smA = 0, running = false, last = {};
  const setText = (id, v) => { if (last[id] !== v) { last[id] = v; document.getElementById(id).textContent = v; } };
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !running) { running = true; requestAnimationFrame(draw); } else if (!v) running = false; }, {rootMargin:'100px'}).observe(box);
  function draw(now) {
    if (!running) return;
    if (anim) anim(now);
    if (mouse) { sm = sm ? [sm[0] + (mouse[0] - sm[0]) * .18, sm[1] + (mouse[1] - sm[1]) * .18] : mouse.slice(); smA = Math.min(1, smA + .08); } else if (sm) { smA = Math.max(0, smA - .06); if (!smA) sm = null; }
    const t = (now - t0) / 1000, zf = Math.max(0, Math.min(1, (cam.s - 1.6) / 2));
    ctx.clearRect(0, 0, W, H);
    // graticule (denser when zoomed)
    const gs = cam.s > 2.5 ? 5 : 20, ms = cam.s > 2.5 ? 10 : 30;
    ctx.strokeStyle = `rgba(140,200,255,${.05 + zf * .03})`; ctx.lineWidth = DPR;
    const c0 = invert([0, 0]), c1 = invert([W, H]), c2 = invert([W / 2, 0]), c3 = invert([W / 2, H]);
    const zoomed = cam.s > 1.3, la0 = zoomed ? Math.max(-40, Math.floor((c3[1] - 5) / gs) * gs) : -40, la1 = zoomed ? Math.min(80, c2[1] + 5) : 80;
    const lo0 = zoomed ? Math.max(-180, Math.floor((Math.min(c0[0], c1[0]) - 15) / ms) * ms) : -180, lo1 = zoomed ? Math.min(180, Math.max(c0[0], c1[0]) + 15) : 180, seg = zoomed ? 1 : 4;
    ctx.beginPath();
    for (let lat = la0; lat <= la1; lat += gs) { for (let lon = lo0; lon <= lo1; lon += seg) { const p = proj([lon, lat]); lon === lo0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); } }
    for (let lon = lo0; lon <= lo1; lon += ms) { for (let lat = Math.max(LAT_B, la0 - gs); lat <= Math.min(LAT_T, la1 + gs); lat += seg) { const p = proj([lon, lat]); lat === Math.max(LAT_B, la0 - gs) ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); } }
    ctx.stroke();
    if (zf > .3) {
      ctx.font = `${9 * DPR}px JetBrains Mono, monospace`; ctx.fillStyle = `rgba(62,230,255,${zf * .45})`;
      for (let lat = 10; lat <= 70; lat += gs) { const p = proj([focus ? focus.view[0] - 30 : 0, lat]); if (p[1] > 70 * DPR && p[1] < H - 60 * DPR) ctx.fillText(lat + '°N', 14 * DPR, p[1] - 4 * DPR); }
    }
    ctx.strokeStyle = 'rgba(62,230,255,.12)'; ctx.setLineDash([4 * DPR, 6 * DPR]); ctx.beginPath(); ctx.moveTo(...proj([-180, 0])); ctx.lineTo(...proj([180, 0])); ctx.stroke(); ctx.setLineDash([]);
    if (zf < .5) { ctx.font = `${9 * DPR}px JetBrains Mono, monospace`; ctx.fillStyle = 'rgba(62,230,255,.4)'; ctx.fillText('ÉQUATEUR 0°', proj([-178, 0])[0], proj([0, 0])[1] - 5 * DPR); }
    // dots
    const scanX = ((t * .08) % 1.2 - .1) * W, hp = HUBS.map(h => proj(h.c));
    const sc = cam.s / DPR, RR = 200 + zf * 120, w0 = (t * 120) % 520, w1 = (t * 120 + 200) % 520, scanW = 60 * DPR, mR = 90 * DPR, mR2 = mR * mR;
    const shade = (x, y, r, base, mul, d0, d1) => {
      let a = base + r * .12, col = '140,200,255';
      const dx = x > scanX ? x - scanX : scanX - x; if (dx < scanW) a += (1 - dx / scanW) * .35;
      d0 *= sc; d1 *= sc;
      if (d0 < RR) { a += (1 - d0 / RR) * (.3 + zf * .25); col = '62,230,255'; }
      if (d1 < RR) { a += (1 - d1 / RR) * (.3 + zf * .25); col = '170,150,255'; }
      if (d0 > w0 - 14 && d0 < w0 + 14) a += .35 * (1 - w0 / 520);
      if (d1 > w1 - 14 && d1 < w1 + 14) a += .35 * (1 - w1 / 520);
      if (sm) { const ex = x - sm[0], ey = y - sm[1], e2 = ex * ex + ey * ey; if (e2 < mR2) { a += (1 - Math.sqrt(e2) / mR) * .6 * smA; col = '62,230,255'; } }
      const q = Math.round(Math.min(a, 1) * mul * 24) / 24; if (q <= 0) return null;
      const key = col + q; return SC[key] || (SC[key] = `rgba(${col},${q})`);
    };
    const put = (st, x, y, d) => { if (!st) return; let a = B.get(st); if (!a) B.set(st, a = []); a.push(x - d / 2, y - d / 2, d); };
    if (zf < 1) {
      const ds = 1.8 * DPR * Math.min(cam.s, 2.2);
      for (const [bx, by, r, d0, d1] of dots) { const x = (bx - cam.x) * cam.s + W / 2, y = (by - cam.y) * cam.s + H / 2; if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue; put(shade(x, y, r, .3, 1 - zf, d0, d1), x, y, ds); }
    }
    if (zf > 0 && fine.length) {
      const sp = .5 * RAD * k * neX(46 * RAD) * cam.s, ds = Math.max(1.5 * DPR, sp * .34);
      for (const [bx, by, r, d0, d1] of fine) { const x = (bx - cam.x) * cam.s + W / 2, y = (by - cam.y) * cam.s + H / 2; if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue; put(shade(x, y, r, .26, zf, d0, d1), x, y, ds); }
    }
    for (const [st, a] of B) { ctx.fillStyle = st; ctx.beginPath(); for (let i = 0; i < a.length; i += 3) ctx.rect(a[i], a[i + 1], a[i + 2], a[i + 2]); ctx.fill(); }
    B.clear();
    // scan line
    const g = ctx.createLinearGradient(scanX - 80 * DPR, 0, scanX, 0); g.addColorStop(0, 'rgba(62,230,255,0)'); g.addColorStop(1, 'rgba(62,230,255,.08)');
    ctx.fillStyle = g; ctx.fillRect(scanX - 80 * DPR, 0, 80 * DPR, H);
    ctx.fillStyle = 'rgba(62,230,255,.35)'; ctx.fillRect(scanX, 0, DPR, H);
    // radar sweep around focused hub
    if (focus && zf > 0) {
      const [x, y] = proj(focus.c), R = 170 * DPR, a0 = t * 1.4;
      ctx.save(); ctx.globalAlpha = zf;
      for (let j = 1; j <= 3; j++) { ctx.strokeStyle = focus.col; ctx.globalAlpha = zf * .18; ctx.setLineDash([2 * DPR, 6 * DPR]); ctx.beginPath(); ctx.arc(x, y, R * j / 3, 0, 7); ctx.stroke(); }
      ctx.setLineDash([]);
      const cg = ctx.createConicGradient ? ctx.createConicGradient(a0 - .9, x, y) : null;
      if (cg) { cg.addColorStop(0, 'rgba(0,0,0,0)'); cg.addColorStop(.14, focus.col + '55'); cg.addColorStop(.145, 'rgba(0,0,0,0)'); cg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = zf; ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); }
      ctx.globalAlpha = zf * .6; ctx.strokeStyle = focus.col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a0) * R, y + Math.sin(a0) * R); ctx.stroke();
      // ticks around outer ring
      ctx.globalAlpha = zf * .5;
      for (let j = 0; j < 72; j++) { const a = j / 72 * Math.PI * 2, l = j % 6 ? 4 : 10; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.lineTo(x + Math.cos(a) * (R + l * DPR), y + Math.sin(a) * (R + l * DPR)); ctx.stroke(); }
      ctx.restore();
    }
    // routes
    let active = 0;
    routes.forEach(r => {
      const c = curve(r.from.c, r.to.c), sel = focus || hover, on = !sel || sel === r.from;
      ctx.strokeStyle = r.from.col; ctx.globalAlpha = on ? .25 + zf * .25 : .04; ctx.lineWidth = DPR * (1 + zf * .6);
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]); ctx.stroke(); ctx.globalAlpha = 1;
      const p = (t * r.sp + r.off) % 1.4; if (p > 1) return; active++;
      if (!on) return;
      for (let i = 0; i < 14; i++) { const pp = p - i * .012; if (pp < 0) break; const [x, y] = bez(c, pp); ctx.fillStyle = r.from.col; ctx.globalAlpha = (1 - i / 14) * .9; ctx.beginPath(); ctx.arc(x, y, (2.4 + zf - i * .13) * DPR, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    });
    setText('ships', String(active));
    // cities
    let near = null, nd = 22 * DPR;
    CITIES.forEach(c => {
      const [x, y] = proj(c.c); if (!onScreen(x, y)) return;
      const pul = (Math.sin(t * 2 + x) + 1) / 2, mine = !focus || HUBS[c.h] === focus;
      ctx.globalAlpha = mine ? 1 : .35;
      ctx.fillStyle = 'rgba(93,255,176,.18)'; ctx.beginPath(); ctx.arc(x, y, (4 + pul * 4 + zf * 3) * DPR, 0, 7); ctx.fill();
      ctx.fillStyle = '#5dffb0'; ctx.beginPath(); ctx.arc(x, y, (2.4 + zf) * DPR, 0, 7); ctx.fill();
      if (zf > .2) { ctx.globalAlpha = zf * (mine ? 1 : .4); ctx.font = `600 ${10 * DPR}px JetBrains Mono, monospace`; ctx.fillStyle = '#e8f1f8'; ctx.fillText(c.n.toUpperCase(), x + 9 * DPR, y + 3.5 * DPR); }
      ctx.globalAlpha = 1;
      if (mouse) { const d = Math.hypot(x - mouse[0], y - mouse[1]); if (d < nd) { nd = d; near = c; } }
    });
    // hubs
    HUBS.forEach((h, i) => {
      const [x, y] = proj(h.c); if (!onScreen(x, y, 120)) return;
      const big = hover === h || focus === h ? 1.4 : 1;
      for (let j = 0; j < 3; j++) { const pr = (t * .6 + j / 3) % 1; ctx.strokeStyle = h.col; ctx.globalAlpha = (1 - pr) * .8; ctx.lineWidth = 1.5 * DPR; ctx.beginPath(); ctx.arc(x, y, (5 + pr * 34 * big) * DPR, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (i ? -.6 : .6)); ctx.strokeStyle = h.col; ctx.setLineDash([3 * DPR, 4 * DPR]); ctx.beginPath(); ctx.arc(0, 0, 13 * DPR * big, 0, 7); ctx.stroke(); ctx.restore();
      ctx.shadowColor = h.col; ctx.shadowBlur = 16 * DPR; ctx.fillStyle = h.col; ctx.beginPath(); ctx.arc(x, y, 5.5 * DPR, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2 * DPR, 0, 7); ctx.fill();
      const dir = i ? 1 : -1, lx = x + dir * 26 * DPR, ly = y - 30 * DPR;
      ctx.strokeStyle = 'rgba(232,241,248,.5)'; ctx.lineWidth = DPR; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.lineTo(lx + dir * 74 * DPR, ly); ctx.stroke();
      ctx.textAlign = i ? 'left' : 'right';
      ctx.font = `600 ${11 * DPR}px JetBrains Mono, monospace`; ctx.fillStyle = '#e8f1f8'; ctx.fillText(h.n.toUpperCase(), lx + dir * 4 * DPR, ly - 6 * DPR);
      ctx.font = `${9 * DPR}px JetBrains Mono, monospace`; ctx.fillStyle = h.col; ctx.fillText(`${h.c[1].toFixed(1)}°N ${h.c[0].toFixed(1)}°E`, lx + dir * 4 * DPR, ly + 12 * DPR);
      ctx.textAlign = 'left';
      if (mouse && Math.hypot(x - mouse[0], y - mouse[1]) < 28 * DPR) near = h;
    });
    // crosshair
    if (mouse) {
      ctx.strokeStyle = 'rgba(62,230,255,.25)'; ctx.lineWidth = DPR; ctx.setLineDash([2 * DPR, 5 * DPR]);
      ctx.beginPath(); ctx.moveTo(mouse[0], 0); ctx.lineTo(mouse[0], H); ctx.moveTo(0, mouse[1]); ctx.lineTo(W, mouse[1]); ctx.stroke(); ctx.setLineDash([]);
    }
    if (near) { const [x, y] = proj(near.c); if (last.tip !== near) { last.tip = near; tip.innerHTML = `<b>${near.n}</b>${HUBS.includes(near) ? 'Cliquez pour zoomer' : near.s}`; cv.style.cursor = HUBS.includes(near) ? 'pointer' : 'crosshair'; } tip.style.transform = `translate(${x / DPR}px,${y / DPR}px) translate(-50%,-135%)`; tip.style.opacity = 1; }
    else if (last.tip) { last.tip = null; tip.style.opacity = 0; cv.style.cursor = 'crosshair'; }
    setText('zoomv', '×' + cam.s.toFixed(1));
    setText('clock', new Date().toISOString().slice(11, 19));
    requestAnimationFrame(draw);
  }
})();

/* FAQ */
$$('.qa button').forEach(b => b.onclick = () => { const q = b.parentElement, o = q.classList.contains('open'); $$('.qa').forEach(x => x.classList.remove('open')); if (!o) q.classList.add('open'); });

/* form (démo) */
$('#form').onsubmit = e => { e.preventDefault(); const t = $('#toast'); t.classList.add('show'); e.target.reset(); setTimeout(() => t.classList.remove('show'), 3200); };
