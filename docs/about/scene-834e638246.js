import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';


var BASE = window.BOOK_BASE || 'https://strklvskyy11.github.io/exmptmind-content/';
var DESK = 'https://strklvskyy11.github.io/exmptmind-content/w/desk-v4.webp';   
var FILES = { 'logo.png': 'brand/logo_white.png' };   
var LEAVES = 10, W = 1.5, H = 2.0, T = 0.045, COV = 0.005, OVER = 0, LS = T + COV, NAVY = '#16233f';
var STILL = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var stage = document.querySelector('.bk__stage'), wrap = document.querySelector('.bk'), hint = document.querySelector('.bk__hint');
var phone = Math.min(innerWidth, innerHeight) < 700;

var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); };
var ss = function (a, b, v) { var t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var PAGES_END = .86, CLOSE_A = .87, CLOSE_B = .95, OUT_A = .9, OUT_B = .995;
function openness(s) { return ss(.05, .15, s) * (1 - ss(CLOSE_A, CLOSE_B, s)); }
function closeness(s) { return ss(.01, .17, s) * (1 - ss(OUT_A, OUT_B, s)); }


THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment
  .replace('#ifdef USE_SHADOWMAP', '#ifdef USE_SHADOWMAP\n' +
    '#define PCSS_N ' + (phone ? 12 : 16) + '\n' +
    'float pcssDepth(sampler2D m, vec2 uv){ return unpackRGBAToDepth(texture2D(m, uv)); }\n' +
    'float pcss(sampler2D m, vec4 c){\n' +
    '  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * PI2, sum = 0.0, blockers = 0.0;\n' +
    '  for (int i = 0; i < PCSS_N; i++) { float r = sqrt((float(i) + .5) / float(PCSS_N)); float t = a + float(i) * 2.399963;\n' +
    '    vec2 o = vec2(cos(t), sin(t)) * r * 0.012; float d = pcssDepth(m, c.xy + o); if (d < c.z) { sum += d; blockers += 1.0; } }\n' +
    '  if (blockers < 0.5) return 1.0;\n' +
    '  if (blockers > float(PCSS_N) - .5) { }\n' +
    '  float fr = clamp((c.z - sum / blockers) * 0.6, 0.0022, 0.018), lit = 0.0;\n' +
    '  for (int i = 0; i < PCSS_N; i++) { float r = sqrt((float(i) + .5) / float(PCSS_N)); float t = a + float(i) * 2.399963;\n' +
    '    vec2 o = vec2(cos(t), sin(t)) * r * fr; lit += step(c.z, pcssDepth(m, c.xy + o)); }\n' +
    '  return lit / float(PCSS_N);\n' +
    '}\n')
  .replace('#if defined( SHADOWMAP_TYPE_PCF )', 'return pcss(shadowMap, shadowCoord);\n#if defined( SHADOWMAP_TYPE_PCF )');


var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
stage.insertBefore(renderer.domElement, stage.firstChild);
var ANISO = renderer.capabilities.getMaxAnisotropy();

var scene = new THREE.Scene();
scene.background = new THREE.Color('#8f6a41');
var camera = new THREE.PerspectiveCamera(28, 1, 1, 80);
camera.up.set(0, 0, -1);   


(function () {
  var env = new THREE.Scene(), room = new THREE.Mesh(new THREE.BoxGeometry(40, 20, 40), new THREE.MeshBasicMaterial({ color: '#8d8378', side: THREE.BackSide }));
  env.add(room);
  var bright = function (w, h, v, x, y, z) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v * .97, v * .92), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  bright(16, 10, 9, -12, 9, -8); bright(6, 14, 3, 15, 5, 6); bright(24, 24, 1.3, 0, 9.5, 0);
  var pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.035).texture; pm.dispose();
})();


var sun = new THREE.SpotLight('#fff1df', 3.3, 0, 0.62, 0.55, 0);
sun.position.set(-7.5, 15, -6.5);
sun.target.position.set(0, 0, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 2048 : 4096);
sun.shadow.camera.near = 8; sun.shadow.camera.far = 30;
sun.shadow.bias = -0.00012; sun.shadow.normalBias = 0.006;
scene.add(sun, sun.target);

function M(p, physical) {
  p = Object.assign({ envMapIntensity: .5 }, p);
  return new (physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(p);
}
function canvas(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function ctex(c, srgb) {
  var t = new THREE.CanvasTexture(c); if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
}
function img(name) {
  return new Promise(function (res) {
    var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { res(i); }; i.onerror = function () { res(null); };
    i.src = (window.BOOK_FILES && window.BOOK_FILES[name]) || BASE + (FILES[name] || name);
  });
}
function noiseCanvas(size, base, amp, stretchX, stretchY) {
  return canvas(size, size, function (x) {
    x.fillStyle = base; x.fillRect(0, 0, size, size);
    for (var i = 0; i < size * size / 5; i++) {
      var v = Math.random() < .5 ? 0 : 255; x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (Math.random() * amp) + ')';
      x.fillRect(Math.random() * size, Math.random() * size, stretchX || 1.4, stretchY || 1.4);
    }
  });
}

function rbox(w, d, h, r, b) {
  b = b === undefined ? Math.min(.012, h / 4) : b; r = Math.max(.001, Math.min(r, Math.min(w, d) / 2 - b));
  var x = w / 2 - b - r, y = d / 2 - b - r, s = new THREE.Shape();
  s.moveTo(-x, -y - r); s.lineTo(x, -y - r); s.absarc(x, -y, r, -Math.PI / 2, 0, false); s.lineTo(x + r, y);
  s.absarc(x, y, r, 0, Math.PI / 2, false); s.lineTo(-x, y + r); s.absarc(-x, y, r, Math.PI / 2, Math.PI, false); s.lineTo(-x - r, -y);
  s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false);
  var g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, b); g.rotateX(-Math.PI / 2);
  var p = g.attributes.position, uv = g.attributes.uv;
  for (var i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, 1 - (p.getZ(i) + d / 2) / d);
  return g;
}
function shadow(m, cast, receive) { m.castShadow = cast !== false; m.receiveShadow = receive !== false; return m; }

function strip(points, width, mat, repeat, y) {
  var c = new THREE.CatmullRomCurve3(points.map(function (p) { return new THREE.Vector3(p[0], p[1] === undefined ? (y || .01) : p[1], p[2]); }), false, 'catmullrom', .5);
  var n = 90, pos = [], uv = [], idx = [], len = c.getLength();
  for (var i = 0; i <= n; i++) {
    var t = i / n, p = c.getPointAt(t), tan = c.getTangentAt(t), side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(width / 2);
    pos.push(p.x - side.x, p.y, p.z - side.z, p.x + side.x, p.y, p.z + side.z);
    uv.push(t * (repeat || len / width), 0, t * (repeat || len / width), 1);
    if (i < n) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return shadow(new THREE.Mesh(g, mat));
}


var RU = /(^|\/)ru(\/|$)|about-ru/.test(location.pathname);
function L(en, ru) { return RU ? ru : en; }
var HR = ['"Montserrat"', 900], HEAD = '"Montserrat","Arial Black",Arial,sans-serif', BF = ['"Russo One",Arial,sans-serif', 400], SANS = '"Golos Text",Arial,sans-serif';
var BODY = 2.6, INK = '#121212', BLUE = '#1C00FF', YEL = '#FFE500', GREY = '#77756f';
var RW = 'home/w/', PR = 'products/w/', AW = 'about/w/';
var MAGS = {
  outdoor: { title: 'basecamp', font: '"Archivo Black","Arial Black",sans-serif', fill: '#fff', stroke: INK, sw: .55, shadow: BLUE, d: 1.1, tag: 'FOR THE ONES WHO GO FURTHER.', photo: RW + '13-kp11-1600.webp', fy: .5 },
  beyond: { title: 'Coldfront', font: '"Alfa Slab One",Rockwell,Georgia,serif', fill: YEL, stroke: INK, sw: .6, shadow: BLUE, d: 1.3, tag: 'OUTDOOR. STREET. CULTURE.', photo: RW + '13-kp11-1600.webp', fy: .5 },
  platform: { title: 'northbound', font: '"Archivo Black","Arial Black",sans-serif', fill: '#C6FF3A', stroke: INK, sw: .35, shadow: null, d: 0, tag: 'ROUTES, GEAR & PEOPLE.', photo: 'about/w/IMG_4887-1200.webp', fy: .45, grey: true },
  wild: { title: 'SWITCHBACK', font: HEAD, fill: YEL, stroke: INK, sw: .55, shadow: '#d3281d', d: 1.2, tag: 'THE STREET & TRAIL MAGAZINE.', photo: RW + '17-IMG_6694-1600.webp', fy: .5 }
};
var MAG = MAGS[window.MAG_NAME || 'outdoor'] || MAGS.outdoor;
var PW = phone ? 640 : 900, PH = Math.round(PW * H / W), HPW = phone ? 1280 : 1800, HPH = Math.round(HPW * H / W);
var paperNoise = noiseCanvas(512, '#f6f5f1', .015);
var PICS = {}, LOGO = null;
function picSrc(n) { return (window.BOOK_FILES && window.BOOK_FILES[n]) || BASE + (n.indexOf('/') > 0 ? n : AW + n + (phone ? '-800' : '-1200') + '.webp'); }
function loadPic(n) {
  return new Promise(function (res) {
    if (PICS[n]) return res(PICS[n]);
    var i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async';
    i.onload = function () { PICS[n] = i; res(i); }; i.onerror = function () { res(null); }; i.src = picSrc(n);
  });
}


function kit(x, w, h) {
  var u = w / 100, K = { u: u, tall: h / u, x: x };
  function F(s, fam, wt, st) { return (st ? st + ' ' : '') + (wt || (fam === HEAD ? HR[1] : 400)) + ' ' + (s * u).toFixed(2) + 'px ' + fam; }
  K.F = F;
  K.bg = function (c) { if (c) { x.fillStyle = c; x.fillRect(0, 0, w, h); } else x.drawImage(paperNoise, 0, 0, w, h); };
  K.box = function (a, b, c, d, col) { x.fillStyle = col; x.fillRect(a * u, b * u, c * u, d * u); };
  K.pic = function (n, a, b, c, d, fx, fy, contain) {
    var X = a * u, Y = b * u, Wd = c * u, Ht = d * u, im = PICS[n];
    x.save(); x.beginPath(); x.rect(X, Y, Wd, Ht); x.clip();
    if (im) {
      var k = (contain ? Math.min : Math.max)(Wd / im.width, Ht / im.height), iw = im.width * k, ih = im.height * k;
      x.drawImage(im, X + (Wd - iw) * (fx === undefined ? .5 : fx), Y + (Ht - ih) * (fy === undefined ? .5 : fy), iw, ih);
    } else if (!contain) { x.fillStyle = '#d8d5ce'; x.fillRect(X, Y, Wd, Ht); }
    x.restore();
  };
  K.shade = function (a, b, c, d, from, to, vertical) {
    var g = vertical === false ? x.createLinearGradient(a * u, 0, (a + c) * u, 0) : x.createLinearGradient(0, b * u, 0, (b + d) * u);
    g.addColorStop(0, from); g.addColorStop(1, to); x.fillStyle = g; x.fillRect(a * u, b * u, c * u, d * u);
  };
  
  K.line = function (t, a, b, s, fam, col, o) {
    o = o || {};
    x.font = F(s, fam, o.wt, o.st);
    var mw = x.measureText(t).width / u;
    if ((o.max && mw > o.max) || o.fit) { s = s * (o.max || o.fit) / mw; x.font = F(s, fam, o.wt, o.st); }
    x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic';
    if (o.track) x.letterSpacing = (o.track * u).toFixed(2) + 'px';
    if (o.depth) for (var k = o.depth; k > 0; k--) { x.fillStyle = o.depthCol || BLUE; x.fillText(t, (a + k * .22) * u, (b + k * .22) * u); }
    if (o.shadow) { x.fillStyle = o.shadow; x.fillText(t, (a + (o.sx || .5)) * u, (b + (o.sy || .5)) * u); }
    if (o.hollow) {   
      var hc = canvas(x.canvas.width, x.canvas.height, function (y) {
        y.font = x.font; y.textAlign = x.textAlign; y.textBaseline = x.textBaseline; y.letterSpacing = x.letterSpacing; y.lineJoin = 'round';
        y.strokeStyle = o.stroke; y.lineWidth = (o.sw || .6) * 2 * u; y.strokeText(t, a * u, b * u);
        y.globalCompositeOperation = 'destination-out'; y.fillText(t, a * u, b * u);
      });
      x.drawImage(hc, 0, 0); if (o.track) x.letterSpacing = '0px'; return s;
    }
    if (o.stroke) { x.lineJoin = 'round'; x.strokeStyle = o.stroke; x.lineWidth = (o.sw || .6) * u; x.strokeText(t, a * u, b * u); }
    x.fillStyle = col; x.fillText(t, a * u, b * u);
    if (o.track) x.letterSpacing = '0px';
    return s;
  };
  K.kick = function (t, a, b, bgc, fg, s) {
    s = s || 1.55; x.font = F(s, SANS, 700); x.letterSpacing = (s * .08 * u).toFixed(2) + 'px';
    var tw = x.measureText(t).width / u;
    x.fillStyle = bgc; x.fillRect(a * u, (b - s * 1.05) * u, (tw + s * 1.1) * u, s * 1.55 * u);
    x.fillStyle = fg; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(t, (a + s * .5) * u, (b + s * .1) * u);
    x.letterSpacing = '0px';
  };
  
  function run(words, a, b, colW, per, n, gap, s, o, dry) {
    var lh = s * (o.lh || 1.45), fam = o.fam || BF[0], col = 0, y = b + s, i = 0, ln = 0, inCol = 0, dropW = 0, total = 0;
    words = words.slice();
    if (o.drop) {
      var c0 = words[0].charAt(0); words[0] = words[0].slice(1);
      var ds = lh * 2 + s * .78; x.font = F(ds, HEAD); dropW = x.measureText(c0).width / u + s * .45;
      if (!dry) { x.fillStyle = o.dropCol || BLUE; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(c0, a * u, (b + s + lh * 2) * u); }
    }
    x.font = F(s, fam, o.wt || (fam === BF[0] ? BF[1] : 0), o.st); x.fillStyle = o.color || INK; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    var sp = x.measureText(' ').width / u;
    while (i < words.length) {
      var ind = (o.drop && ln < 3) ? dropW : 0, maxW = colW - ind, line = [], lw = 0;
      while (i < words.length) {
        var ww = x.measureText(words[i]).width / u, nw = lw + (line.length ? sp : 0) + ww;
        if (nw > maxW && line.length) break; line.push(words[i]); lw = nw; i++;
      }
      var last = i >= words.length, extra = (!last && line.length > 1 && o.justify !== false) ? (maxW - lw) / (line.length - 1) : 0; if (extra > sp * 1.6) extra = 0; var cx = a + col * (colW + gap) + ind;
      if (!dry) line.forEach(function (wd) { x.fillText(wd, cx * u, y * u); cx += x.measureText(wd).width / u + sp + extra; });
      y += lh; ln++; inCol++; total++;
      if (inCol >= per && !last) { col++; inCol = 0; y = b + s; if (col >= n) break; }
    }
    return { lines: total, y: col ? b + s + per * lh : y, per: per };
  }
  K.flow = function (t, a, b, colW, colH, n, gap, s, o) {
    o = o || {}; var words = t.split(/\s+/), lh = s * (o.lh || 1.45), per;
    if (o.balance || !colH) per = Math.ceil(run(words, a, b, colW, 1e9, 1, gap, s, o, true).lines / n);
    else per = Math.max(1, Math.floor((colH - s) / lh) + 1);
    return run(words, a, b, colW, per, n, gap, s, o, false).y - lh + s * .4;
  };
  K.stack = function (lines, a, top, wd, gap, cols, o) {
    var y = top, fit = lines.map(function (t) { x.font = F(10, HEAD); return 10 * wd / (x.measureText(t).width / u); }), least = Math.min.apply(null, fit);
    lines.forEach(function (t, i) {
      var s = o && o.same ? least : fit[i]; x.font = F(s, HEAD);
      var m = x.measureText('H'), asc = (m.actualBoundingBoxAscent || s * u * .74) / u;
      y += asc; K.line(t, a, y, s, HEAD, cols[i % cols.length], o); y += gap;
    });
    return y;
  };
  K.rule = function (a, b, c, t, col) { x.fillStyle = col || INK; x.fillRect(a * u, b * u, c * u, (t || .25) * u); };
  K.dot = function (num, a, b) {
    x.beginPath(); x.arc(a * u, b * u, 2.1 * u, 0, Math.PI * 2); x.fillStyle = BLUE; x.fill();
    x.lineWidth = .35 * u; x.strokeStyle = '#fff'; x.stroke();
    x.font = F(2.2, HEAD); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(num), a * u, (b + .1) * u); x.textBaseline = 'alphabetic';
  };
  K.logo = function (a, b, wd, col) {
    if (!LOGO) return; var lh = wd * LOGO.height / LOGO.width;
    var c = canvas(Math.ceil(wd * u), Math.ceil(lh * u), function (y, cw, ch) { y.drawImage(LOGO, 0, 0, cw, ch); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, cw, ch); });
    x.drawImage(c, a * u, b * u); return lh;
  };
  K.folio = function (num, left, light) {
    var y = K.tall - 3.6, col = light ? 'rgba(255,255,255,.9)' : INK;
    x.font = F(2.1, HEAD); x.fillStyle = col; x.textAlign = left ? 'left' : 'right'; x.fillText(String(num).padStart(2, '0'), (left ? 5 : 95) * u, y * u);
    x.font = F(1.15, SANS, 600); x.fillStyle = light ? 'rgba(255,255,255,.75)' : GREY;
    x.fillText(MAG.title.toLowerCase() + '  \xb7  ' + L('issue 01', '\u0432\u044b\u043f\u0443\u0441\u043a 01') + '  \xb7  2018\u20142026', (left ? 9.4 : 90.6) * u, (y - .1) * u);
  };
  K.cap = function (t, a, b, wd, light) { return K.flow(t, a, b, wd, 50, 1, 0, 1.3, { fam: SANS, wt: 500, lh: 1.35, color: light ? 'rgba(255,255,255,.88)' : GREY, justify: false }); };
  return K;
}


var TX = {
  origins: L('December 2018. I set up a profile called dictatewrldwide and waited for people to come on their own. Nobody came. A friend ran ads for it, still nobody. Under that name exactly one thing came out: plain regular-fit fleece joggers with cuffs, nothing wide about them. But it was the first thing I ever made, and everything after started right here.',
    '\u0414\u0435\u043a\u0430\u0431\u0440\u044c 2018-\u0433\u043e. \u042f \u0441\u043e\u0437\u0434\u0430\u044e \u043f\u0440\u043e\u0444\u0438\u043b\u044c dictatewrldwide \u0438 \u0436\u0434\u0443, \u0447\u0442\u043e \u043b\u044e\u0434\u0438 \u043f\u0440\u0438\u0434\u0443\u0442 \u0441\u0430\u043c\u0438. \u041d\u0438\u043a\u0442\u043e \u043d\u0435 \u043f\u0440\u0438\u0445\u043e\u0434\u0438\u0442. \u0414\u0440\u0443\u0433 \u0437\u0430\u043f\u0443\u0441\u043a\u0430\u0435\u0442 \u0440\u0435\u043a\u043b\u0430\u043c\u0443, \u0438 \u0432\u0441\u0451 \u0440\u0430\u0432\u043d\u043e \u043d\u0438\u043a\u043e\u0433\u043e. \u041f\u043e\u0434 \u044d\u0442\u0438\u043c \u0438\u043c\u0435\u043d\u0435\u043c \u0432\u044b\u0445\u043e\u0434\u0438\u0442 \u043e\u0434\u043d\u0430 \u0432\u0435\u0449\u044c: \u043e\u0431\u044b\u0447\u043d\u044b\u0435 \u0444\u043b\u0438\u0441\u043e\u0432\u044b\u0435 \u0434\u0436\u043e\u0433\u0433\u0435\u0440\u044b \u0441 \u043c\u0430\u043d\u0436\u0435\u0442\u0430\u043c\u0438, \u0441\u043e\u0432\u0441\u0435\u043c \u043d\u0435 \u0448\u0438\u0440\u043e\u043a\u0438\u0435. \u041d\u043e \u044d\u0442\u043e \u043f\u0435\u0440\u0432\u043e\u0435, \u0447\u0442\u043e \u044f \u0441\u0434\u0435\u043b\u0430\u043b, \u0438 \u0432\u0441\u0451 \u043e\u0441\u0442\u0430\u043b\u044c\u043d\u043e\u0435 \u043d\u0430\u0447\u0430\u043b\u043e\u0441\u044c \u0438\u043c\u0435\u043d\u043d\u043e \u0437\u0434\u0435\u0441\u044c.'),
  names: L('2019. A new name, Flame Souls, and new hope. Not a single piece came out, only the name. Then I started thinking about freedom: of thought, of words, of choice. About limits that, like fears, are mostly an illusion. A word came: exempt. Then shorter, sharper, my own way: exmpt.',
    '2019-\u0439. \u041d\u043e\u0432\u043e\u0435 \u0438\u043c\u044f, Flame Souls, \u0438 \u043d\u043e\u0432\u0430\u044f \u043d\u0430\u0434\u0435\u0436\u0434\u0430. \u041d\u0438 \u043e\u0434\u043d\u043e\u0439 \u0432\u0435\u0449\u0438, \u0442\u043e\u043b\u044c\u043a\u043e \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435. \u041f\u043e\u0442\u043e\u043c \u044f \u043d\u0430\u0447\u0438\u043d\u0430\u044e \u0434\u0443\u043c\u0430\u0442\u044c \u043e \u0441\u0432\u043e\u0431\u043e\u0434\u0435: \u043c\u044b\u0441\u043b\u0438, \u0441\u043b\u043e\u0432\u0430, \u0432\u044b\u0431\u043e\u0440\u0430. \u041e \u0442\u043e\u043c, \u0447\u0442\u043e \u043f\u0440\u0435\u0434\u0435\u043b\u044b, \u043a\u0430\u043a \u0438 \u0441\u0442\u0440\u0430\u0445\u0438, \u0447\u0430\u0449\u0435 \u0432\u0441\u0435\u0433\u043e \u043f\u0440\u043e\u0441\u0442\u043e \u0438\u043b\u043b\u044e\u0437\u0438\u044f. \u041f\u0440\u0438\u0445\u043e\u0434\u0438\u0442 \u0441\u043b\u043e\u0432\u043e: exempt. \u041f\u043e\u0442\u043e\u043c \u043a\u043e\u0440\u043e\u0447\u0435, \u0440\u0435\u0437\u0447\u0435 \u0438 \u043f\u043e-\u0441\u0432\u043e\u0435\u043c\u0443: exmpt.'),
  msk: L('I printed stickers and put them up everywhere. But I never believed in the city tag: it made the idea smaller than it is.',
    '\u042f \u043f\u0435\u0447\u0430\u0442\u0430\u044e \u0441\u0442\u0438\u043a\u0435\u0440\u044b \u0438 \u043a\u043b\u0435\u044e \u0438\u0445 \u0432\u0435\u0437\u0434\u0435. \u041d\u043e \u0432 \u043f\u0440\u0438\u043f\u0438\u0441\u043a\u0443 \u043a \u0433\u043e\u0440\u043e\u0434\u0443 \u044f \u0442\u0430\u043a \u0438 \u043d\u0435 \u043f\u043e\u0432\u0435\u0440\u0438\u043b: \u043e\u043d\u0430 \u0434\u0435\u043b\u0430\u043b\u0430 \u0438\u0434\u0435\u044e \u043c\u0435\u043d\u044c\u0448\u0435, \u0447\u0435\u043c \u043e\u043d\u0430 \u0435\u0441\u0442\u044c.'),
  platform: L('2020. I am waiting for the train after work, and it just comes to me: exmpt your mind. Free your mind. Not a city and not a slogan for one season, but a way of thinking. That is how exmptmind\u2122 appeared, and the name has stayed the same ever since.',
    '2020-\u0439. \u0416\u0434\u0443 \u044d\u043b\u0435\u043a\u0442\u0440\u0438\u0447\u043a\u0443 \u043f\u043e\u0441\u043b\u0435 \u0440\u0430\u0431\u043e\u0442\u044b, \u0438 \u0432\u0434\u0440\u0443\u0433 \u043f\u0440\u0438\u0445\u043e\u0434\u0438\u0442: exmpt your mind. \u041e\u0441\u0432\u043e\u0431\u043e\u0434\u0438 \u0441\u0432\u043e\u0439 \u0440\u0430\u0437\u0443\u043c. \u041d\u0435 \u0433\u043e\u0440\u043e\u0434 \u0438 \u043d\u0435 \u0441\u043b\u043e\u0433\u0430\u043d \u043d\u0430 \u043e\u0434\u0438\u043d \u0441\u0435\u0437\u043e\u043d, \u0430 \u0441\u043f\u043e\u0441\u043e\u0431 \u0434\u0443\u043c\u0430\u0442\u044c. \u0422\u0430\u043a \u043f\u043e\u044f\u0432\u0438\u043b\u0441\u044f exmptmind\u2122, \u0438 \u0441 \u0442\u0435\u0445 \u043f\u043e\u0440 \u0438\u043c\u044f \u043d\u0435 \u043c\u0435\u043d\u044f\u043b\u043e\u0441\u044c.'),
  patch: L('May 2021. The first pants under the new name: tan, with plaid patchwork. The post went up on 11 May, the proof that exmptmind\u2122 could be worn, not only thought up.',
    '\u041c\u0430\u0439 2021-\u0433\u043e. \u041f\u0435\u0440\u0432\u044b\u0435 \u0448\u0442\u0430\u043d\u044b \u043f\u043e\u0434 \u043d\u043e\u0432\u044b\u043c \u0438\u043c\u0435\u043d\u0435\u043c: \u043f\u0435\u0441\u043e\u0447\u043d\u044b\u0435, \u0441 \u043a\u043b\u0435\u0442\u0447\u0430\u0442\u044b\u043c \u043f\u044d\u0447\u0432\u043e\u0440\u043a\u043e\u043c. \u041f\u043e\u0441\u0442 \u043e\u0442 11 \u043c\u0430\u044f \u0441\u0442\u0430\u043b \u0434\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u044c\u0441\u0442\u0432\u043e\u043c, \u0447\u0442\u043e exmptmind\u2122 \u043c\u043e\u0436\u043d\u043e \u043d\u043e\u0441\u0438\u0442\u044c, \u0430 \u043d\u0435 \u0442\u043e\u043b\u044c\u043a\u043e \u043f\u0440\u0438\u0434\u0443\u043c\u044b\u0432\u0430\u0442\u044c.'),
  tags: L('Before the clothes there was handwriting. Dozens of exmpt and mind tags, drawn again and again. Later the tags of the people closest to the brand ended up on the side stripes of the jeans.',
    '\u0414\u043e \u043e\u0434\u0435\u0436\u0434\u044b \u0431\u044b\u043b \u043f\u043e\u0447\u0435\u0440\u043a. \u0414\u0435\u0441\u044f\u0442\u043a\u0438 \u0442\u0435\u0433\u043e\u0432 exmpt \u0438 mind, \u043d\u0430\u0440\u0438\u0441\u043e\u0432\u0430\u043d\u043d\u044b\u0445 \u0441\u043d\u043e\u0432\u0430 \u0438 \u0441\u043d\u043e\u0432\u0430. \u041f\u043e\u0437\u0436\u0435 \u0442\u0435\u0433\u0438 \u0441\u0430\u043c\u044b\u0445 \u0431\u043b\u0438\u0437\u043a\u0438\u0445 \u043b\u044e\u0434\u0435\u0439 \u043b\u0435\u0433\u043b\u0438 \u043d\u0430 \u043b\u0430\u043c\u043f\u0430\u0441\u044b \u0434\u0436\u0438\u043d\u0441\u043e\u0432.'),
  bro: L('14 August 2022. Seven pairs. On the side stripes, the tags of everyone who had a hand in exmpt. Dense organic-cotton denim, YKK, four pleats at the waist and a lifetime guarantee on the material. More than half I gave to my own people. The rest went to the ones who kept asking when the release was.',
    '14 \u0430\u0432\u0433\u0443\u0441\u0442\u0430 2022-\u0433\u043e. \u0421\u0435\u043c\u044c \u043f\u0430\u0440. \u041d\u0430 \u043b\u0430\u043c\u043f\u0430\u0441\u0430\u0445 \u0442\u0435\u0433\u0438 \u0432\u0441\u0435\u0445, \u043a\u0442\u043e \u043f\u0440\u0438\u043b\u043e\u0436\u0438\u043b \u0440\u0443\u043a\u0443 \u043a exmpt. \u041f\u043b\u043e\u0442\u043d\u044b\u0439 \u0434\u0435\u043d\u0438\u043c \u0438\u0437 \u043e\u0440\u0433\u0430\u043d\u0438\u0447\u0435\u0441\u043a\u043e\u0433\u043e \u0445\u043b\u043e\u043f\u043a\u0430, YKK, \u0447\u0435\u0442\u044b\u0440\u0435 \u0437\u0430\u0449\u0438\u043f\u0430 \u043d\u0430 \u043f\u043e\u044f\u0441\u0435 \u0438 \u043f\u043e\u0436\u0438\u0437\u043d\u0435\u043d\u043d\u0430\u044f \u0433\u0430\u0440\u0430\u043d\u0442\u0438\u044f \u043d\u0430 \u043c\u0430\u0442\u0435\u0440\u0438\u0430\u043b. \u0411\u043e\u043b\u044c\u0448\u0435 \u043f\u043e\u043b\u043e\u0432\u0438\u043d\u044b \u044f \u043f\u043e\u0434\u0430\u0440\u0438\u043b \u0441\u0432\u043e\u0438\u043c. \u041e\u0441\u0442\u0430\u043b\u044c\u043d\u044b\u0435 \u0443\u0448\u043b\u0438 \u0442\u0435\u043c, \u043a\u0442\u043e \u0432\u0441\u0451 \u0441\u043f\u0440\u0430\u0448\u0438\u0432\u0430\u043b, \u043a\u043e\u0433\u0434\u0430 \u0440\u0435\u043b\u0438\u0437.'),
  lab: L('After 2022 came the experiments: laser engraving on denim, prints, puff. Samples and tests. I was learning to make things, not just to come up with them.',
    '\u041f\u043e\u0441\u043b\u0435 2022-\u0433\u043e \u043f\u043e\u0448\u043b\u0438 \u044d\u043a\u0441\u043f\u0435\u0440\u0438\u043c\u0435\u043d\u0442\u044b: \u043b\u0430\u0437\u0435\u0440\u043d\u0430\u044f \u0433\u0440\u0430\u0432\u0438\u0440\u043e\u0432\u043a\u0430 \u043d\u0430 \u0434\u0436\u0438\u043d\u0441\u0435, \u043f\u0440\u0438\u043d\u0442\u044b, puff. \u041e\u0431\u0440\u0430\u0437\u0446\u044b \u0438 \u0442\u0435\u0441\u0442\u044b. \u042f \u0443\u0447\u0438\u043b\u0441\u044f \u0434\u0435\u043b\u0430\u0442\u044c \u0432\u0435\u0449\u0438, \u0430 \u043d\u0435 \u0442\u043e\u043b\u044c\u043a\u043e \u043f\u0440\u0438\u0434\u0443\u043c\u044b\u0432\u0430\u0442\u044c \u0438\u0445.')
};

var PAGES = [
  { imgs: [RW + '13-kp11-1200.webp'], draw: function (K, I) {   
    K.bg(); K.line(MAG.title, 6, 9.4, 3.6, '"Inter Tight",Arial,sans-serif', INK, { wt: 800, track: -.15 });
    K.line(L('ISSUE 01 \xb7 NOVEMBER 2026', '\u0412\u042b\u041f\u0423\u0421\u041a 01 \xb7 \u041d\u041e\u042f\u0411\u0420\u042c 2026'), 94, 8.6, 1.4, SANS, GREY, { wt: 600, align: 'right' });
    K.rule(6, 11.5, 88, .3);
    K.stack([L('CONTENTS', '\u0421\u041e\u0414\u0415\u0420\u0416\u0410\u041d\u0418\u0415')], 5.6, 15, 88.4, 0, [INK]);
    var items = [[PG('origins'), L('ORIGINS', '\u041d\u0410\u0427\u0410\u041b\u041e'), 'dictatewrldwide, 2018'], [PG('names'), L('FIVE NAMES', '\u041f\u042f\u0422\u042c \u0418\u041c\u0401\u041d'), 'flame souls, exempt, exmpt msk'], [PG('platform'), L('THE PLATFORM', '\u041f\u041b\u0410\u0422\u0424\u041e\u0420\u041c\u0410'), 'exmpt your mind, 2020'],
      [PG('patch'), L('PATCHWORK', '\u041f\u042d\u0427\u0412\u041e\u0420\u041a'), '11.05.2021'], [PG('hand'), L('HANDSTYLE', '\u041f\u041e\u0427\u0415\u0420\u041a'), L('tags', '\u0442\u0435\u0433\u0438')], [PG('bro'), 'BROTHERHOOD', L('7 pairs, 2022', '7 \u043f\u0430\u0440, 2022')],
      [PG('lab'), L('THE LAB', '\u041b\u0410\u0411\u041e\u0420\u0410\u0422\u041e\u0420\u0418\u042f'), L('laser, prints, puff', '\u043b\u0430\u0437\u0435\u0440, \u043f\u0440\u0438\u043d\u0442\u044b, puff')], [PG('drops'), L('THREE DROPS', '\u0422\u0420\u0418 \u0414\u0420\u041e\u041f\u0410'), '2024\u20142026'], [PG('beyond'), 'BEYOND THE LIMITS', 'only for outdoor use']];
    var y = 40;
    items.forEach(function (it) {
      K.line(String(it[0]).padStart(2, '0'), 6, y + 5, 5.4, HEAD, BLUE);
      K.line(it[1], 17.5, y + 3.2, 3, HEAD, INK, { max: 36 });
      K.line(it[2], 17.5, y + 6.1, 1.4, SANS, GREY, { wt: 500 });
      K.rule(6, y + 8.2, 48, .15, '#cfccc4'); y += 9.5;
    });
    K.pic(I[0], 60, 40, 34, 46, .5, .5);
    K.line(L('ON THE COVER', '\u041d\u0410 \u041e\u0411\u041b\u041e\u0416\u041a\u0415'), 60, 89.6, 1.25, SANS, BLUE, { wt: 700 });
    K.cap(L('on the ridge, above the clouds.', '\u043d\u0430 \u0445\u0440\u0435\u0431\u0442\u0435, \u043d\u0430\u0434 \u043e\u0431\u043b\u0430\u043a\u0430\u043c\u0438.'), 60, 90.6, 34);
    K.box(60, 98, 34, 26.5, BLUE);
    K.line(L('FROM THE FOUNDER', '\u041e\u0422 \u041e\u0421\u041d\u041e\u0412\u0410\u0422\u0415\u041b\u042f'), 62.5, 102.6, 1.25, SANS, '#fff', { wt: 700 });
    K.flow(L('Eight years, five names, three drops. This is the whole story, as it was: no legend, no filter.', '\u0412\u043e\u0441\u0435\u043c\u044c \u043b\u0435\u0442, \u043f\u044f\u0442\u044c \u0438\u043c\u0451\u043d, \u0442\u0440\u0438 \u0434\u0440\u043e\u043f\u0430. \u0412\u043e\u0442 \u0432\u0441\u044f \u0438\u0441\u0442\u043e\u0440\u0438\u044f, \u043a\u0430\u043a \u043e\u043d\u0430 \u0431\u044b\u043b\u0430: \u0431\u0435\u0437 \u043b\u0435\u0433\u0435\u043d\u0434\u044b \u0438 \u0431\u0435\u0437 \u0444\u0438\u043b\u044c\u0442\u0440\u043e\u0432.'),
      62.5, 104.4, 29, 19, 1, 0, 1.85, { color: '#fff', lh: 1.38, justify: false, st: 'italic' });
    K.folio(K.num, false);
  } },
  { id: 'origins', imgs: ['IMG_6833'], draw: function (K, I) {   
    K.pic(I[0], 0, 0, 100, K.tall, .5, .5); K.shade(0, 70, 100, 63.4, 'rgba(0,0,0,0)', 'rgba(0,0,0,.6)');
    K.line('2018', 4, 121.5, 40, HEAD, '#fff', { fit: 62 });
    K.cap(L('The first and only piece: fleece joggers with cuffs.', '\u041f\u0435\u0440\u0432\u0430\u044f \u0438 \u0435\u0434\u0438\u043d\u0441\u0442\u0432\u0435\u043d\u043d\u0430\u044f \u0432\u0435\u0449\u044c: \u0444\u043b\u0438\u0441\u043e\u0432\u044b\u0435 \u0434\u0436\u043e\u0433\u0433\u0435\u0440\u044b \u0441 \u043c\u0430\u043d\u0436\u0435\u0442\u0430\u043c\u0438.'), 74, 112, 21, true);
    K.folio(K.num, true, true);
  } },
  { imgs: ['IMG_9775', 'IMG_6910', 'IMG_8737'], draw: function (K, I) {   
    K.bg(); K.kick(L('ORIGINS', '\u041d\u0410\u0427\u0410\u041b\u041e'), 6, 11, BLUE, '#fff');
    K.stack([L('A DEAD PROFILE', '\u041c\u0401\u0420\u0422\u0412\u042b\u0419 \u041f\u0420\u041e\u0424\u0418\u041b\u042c')], 6, 15, 88, 0, [INK]);
    K.flow(L('One account, one pair of joggers and nobody coming.', '\u041e\u0434\u0438\u043d \u043f\u0440\u043e\u0444\u0438\u043b\u044c, \u043e\u0434\u043d\u0438 \u0434\u0436\u043e\u0433\u0433\u0435\u0440\u044b \u0438 \u043d\u0438 \u043e\u0434\u043d\u043e\u0433\u043e \u0447\u0435\u043b\u043e\u0432\u0435\u043a\u0430.'), 6, 30, 88, 8, 1, 0, 2.5, { st: 'italic', justify: false, color: GREY });
    K.rule(6, 38, 88, .3);
    var y = K.flow(TX.origins, 6, 41, 41, 0, 2, 6, BODY, { drop: true, balance: true }) + 3, ph = 117 - y;
    K.box(6, y, 26, ph, '#fff'); K.pic(I[0], 8, y + 2, 22, ph - 4, .5, .5, true);
    K.pic(I[1], 35, y, 28.5, ph, .5, .6); K.pic(I[2], 65.5, y, 28.5, ph, .5, .6);
    K.cap(L('The first logo and the joggers, 2019.', '\u041f\u0435\u0440\u0432\u044b\u0439 \u043b\u043e\u0433\u043e\u0442\u0438\u043f \u0438 \u0442\u0435 \u0441\u0430\u043c\u044b\u0435 \u0434\u0436\u043e\u0433\u0433\u0435\u0440\u044b, 2019.'), 6, 119.2, 88);
    K.folio(K.num, false);
  } },
  { imgs: ['F1068E04-885'], draw: function (K, I) {   
    K.pic(I[0], 0, 0, 100, K.tall, .5, .5); K.shade(0, 0, 100, 30, 'rgba(0,0,0,.45)', 'rgba(0,0,0,0)');
    K.kick(L('FROM THE ARCHIVE', '\u0418\u0417 \u0410\u0420\u0425\u0418\u0412\u0410'), 5, 10, YEL, INK);
    K.line('2018\u20142019', 5, 18, 4.4, HEAD, '#fff');
    K.cap(L('dictatewrldwide, the joggers on a red court.', 'dictatewrldwide, \u0434\u0436\u043e\u0433\u0433\u0435\u0440\u044b \u043d\u0430 \u043a\u0440\u0430\u0441\u043d\u043e\u043c \u043a\u043e\u0440\u0442\u0435.'), 5, 117, 44, true);
    K.folio(K.num, true, true);
  } },
  { imgs: ['IMG_6919', 'IMG_6789', '7ACCF881-6FC', 'IMG_2697', 'IMG_2830'], draw: function (K, I) {
    K.bg(); K.pic(I[0], 0, 0, 100, 58, .5, .6);
    K.kick(L('EARLY MARKS', '\u0420\u0410\u041d\u041d\u0418\u0415 \u0417\u041d\u0410\u041a\u0418'), 6, 64, INK, '#fff');
    K.kick('EXMPTMIND', 6, 96, BLUE, '#fff');
    var caps = ['exmpt', L('skull mark', '\u0437\u043d\u0430\u043a \u0441 \u0447\u0435\u0440\u0435\u043f\u0430\u043c\u0438'), L('sticker', '\u0441\u0442\u0438\u043a\u0435\u0440'), L('engraving draft for denim', '\u0432\u0430\u0440\u0438\u0430\u043d\u0442 \u0433\u0440\u0430\u0432\u0438\u0440\u043e\u0432\u043a\u0438 \u043d\u0430 \u0434\u0436\u0438\u043d\u0441\u0435')];
    [1, 2, 3, 4].forEach(function (n, i) {
      var a = 6 + (i % 2) * 45, b = i < 2 ? 67.5 : 99.5;
      K.pic(I[n], a, b, 43, 21, .5, .5);
      K.line(caps[i], a, b + 23.6, 1.25, SANS, GREY, { wt: 600 });
    });
    K.folio(K.num, false);
  } },
  { id: 'names', imgs: ['IMG_0235', 'IMG_0283', 'IMG_2696', 'IMG_1719'], draw: function (K, I) {   
    K.bg(); K.kick('2019\u20142020', 6, 11, INK, '#fff');
    var yh = K.stack([L('FIVE NAMES', '\u041f\u042f\u0422\u042c \u0418\u041c\u0401\u041d')], 6, 15, 88, 0, [INK]);
    var y0 = K.flow(TX.names, 6, yh + 6, 41, 0, 2, 6, BODY, { balance: true }) + 4, chh = (124 - y0 - 8) / 2;
    var cells = [[I[0], 'flame souls, 2019'], [I[1], 'exempt moscow'], [I[2], 'exmpt'], [I[3], 'exmpt msk']];
    cells.forEach(function (c, i) {
      var a = 6 + (i % 2) * 45, b = y0 + Math.floor(i / 2) * (chh + 4);
      K.box(a, b, 43, chh, '#fff'); K.pic(c[0], a + 2, b + 1.5, 39, chh - 3, .5, .5, true);
      K.line(c[1], a, b + chh + 2.3, 1.3, SANS, GREY, { wt: 600 }); K.line('0' + (i + 1), a + 43, b + chh + 2.5, 1.7, HEAD, BLUE, { align: 'right' });
    });
    K.folio(K.num, true);
  } },
  { imgs: ['IMG_9111', 'IMG_8346'], draw: function (K, I) {   
    K.bg(); K.pic(I[0], 0, 0, 100, 80, .5, .45);
    var x = K.x, u = K.u; x.save(); x.beginPath(); x.arc(79 * u, 79 * u, 14 * u, 0, 7); x.clip(); K.pic(I[1], 65, 65, 28, 28, .5, .5); x.restore();
    x.beginPath(); x.arc(79 * u, 79 * u, 14 * u, 0, 7); x.lineWidth = 1.1 * u; x.strokeStyle = '#fff'; x.stroke();
    K.kick('EXMPT MSK', 6, 89.5, YEL, INK);
    K.stack([L('THE CITY DIDN\u2019T FIT', '\u0413\u041e\u0420\u041e\u0414 \u041d\u0415 \u041f\u0420\u0418\u0416\u0418\u041b\u0421\u042f')], 6, 92.5, 56, 0, [INK]);
    K.flow(TX.msk, 6, 103.5, 56, 0, 1, 0, 2.4, {});
    K.cap(L('Stickers, 2021. One went as far as a plane window.', '\u0421\u0442\u0438\u043a\u0435\u0440\u044b, 2021. \u041e\u0434\u0438\u043d \u0434\u043e\u0431\u0440\u0430\u043b\u0441\u044f \u0434\u043e \u0438\u043b\u043b\u044e\u043c\u0438\u043d\u0430\u0442\u043e\u0440\u0430 \u0441\u0430\u043c\u043e\u043b\u0451\u0442\u0430.'), 67, 97, 27);
    K.folio(K.num, false);
  } },
  { imgs: ['IMG_9107'], draw: function (K, I) {   
    K.pic(I[0], 0, 0, 100, K.tall, .5, .5);
    K.kick(L('STICKER RUN', '\u0421\u0422\u0418\u041a\u0415\u0420\u042b'), 5, 10, YEL, INK);
    K.folio(K.num, true, true);
  } },
  { imgs: ['IMG_9108', 'IMG_9113'], draw: function (K, I) {
    K.bg(INK); K.pic(I[0], 5, 5, 44.5, 62, .5, .5); K.pic(I[1], 50.5, 5, 44.5, 62, .5, .5);
    K.stack(['EXMPT', 'MSK'], 5, 73, 56, 1.5, [YEL, '#fff']);
    K.cap(L('October 2021. Printed in pink, put up everywhere.', '\u041e\u043a\u0442\u044f\u0431\u0440\u044c 2021-\u0433\u043e. \u0420\u043e\u0437\u043e\u0432\u044b\u0435, \u0438 \u043d\u0430 \u043a\u0430\u0436\u0434\u043e\u0439 \u0441\u0442\u0435\u043d\u0435.'), 66, 76, 29, true);
    K.folio(K.num, false, true);
  } },
  { id: 'platform', imgs: [], draw: function (K) {   
    K.bg(BLUE);
    K.line(L('2020 \xb7 A TRAIN PLATFORM AFTER WORK', '2020 \xb7 \u041f\u041b\u0410\u0422\u0424\u041e\u0420\u041c\u0410 \u041f\u041e\u0421\u041b\u0415 \u0420\u0410\u0411\u041e\u0422\u042b'), 6, 11, 1.5, SANS, '#fff', { wt: 700, track: .2 });
    K.stack(['EXMPT', 'YOUR', 'MIND.'], 5, 20, 90, 3, ['#fff', '#fff', YEL]);
    K.folio(K.num, true, true);
  } },
  { imgs: [], draw: function (K) {   
    K.bg(); K.kick('2020', 6, 11, BLUE, '#fff');
    var y = K.stack([L('ONE LINE ON A PLATFORM', '\u041e\u0414\u041d\u0410 \u0421\u0422\u0420\u041e\u041a\u0410 \u041d\u0410 \u041f\u041b\u0410\u0422\u0424\u041e\u0420\u041c\u0415')], 6, 15, 88, 0, [INK]);
    K.rule(6, y + 2.5, 88, .3);
    y = K.flow(TX.platform, 6, y + 5, 41, 0, 2, 6, BODY, { balance: true });
    K.rule(6, y + 4, 88, .3);
    K.x.font = K.F(15, HEAD); var qm = K.x.measureText('\u201c'), qx = 6 + qm.width / K.u + 2.5;
    K.line('\u201c', 6, y + 8.6 + qm.actualBoundingBoxAscent / K.u, 15, HEAD, BLUE);
    y = K.flow(L('Limits, like fears, are mostly an illusion.', '\u041f\u0440\u0435\u0434\u0435\u043b\u044b, \u043a\u0430\u043a \u0438 \u0441\u0442\u0440\u0430\u0445\u0438, \u0447\u0430\u0449\u0435 \u0432\u0441\u0435\u0433\u043e \u0438\u043b\u043b\u044e\u0437\u0438\u044f.'), qx, y + 8, 94 - qx, 60, 1, 0, 7.6, { fam: HEAD, lh: 1.1, justify: false });
    K.stack(['2020'], 6, y + 5, 48, 0, ['rgba(0,0,0,0)'], { stroke: BLUE, sw: .3, hollow: true });
    K.logo(6, 114, 40, INK);
    K.line(L('EST. 2020', '\u0421 2020'), 94, 117.5, 1.6, SANS, GREY, { wt: 700, align: 'right', track: .2 });
    K.folio(K.num, false);
  } },
  { id: 'patch', imgs: ['IMG_5926'], draw: function (K, I) {   
    K.pic(I[0], 0, 0, 100, K.tall, .5, .5); K.shade(0, 0, 100, 45, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)');
    var y = K.stack(['11.05'], 5, 6, 52, 2, ['#fff']); K.stack(['2021'], 5, y, 30, 0, [YEL]);
    K.folio(K.num, true, true);
  } },
  { imgs: ['IMG_5972_2'], draw: function (K, I) {   
    K.bg(); K.pic(I[0], 44, 0, 56, 100, .5, .5);
    K.kick(L('FIRST UNDER THE NEW NAME', '\u041f\u0415\u0420\u0412\u042b\u0415 \u041f\u041e\u0414 \u041d\u041e\u0412\u042b\u041c \u0418\u041c\u0415\u041d\u0415\u041c'), 6, 11, YEL, INK, 1.3);
    var y = K.stack(['PATCH', 'WORK'], 6, 15, 33, 1.2, [INK, BLUE]);
    K.flow(TX.patch, 6, y + 4, 34, 0, 1, 0, 2.45, { drop: true, justify: false });
    var rows = [[L('ITEM', '\u0412\u0415\u0429\u042c'), L('pants', '\u0448\u0442\u0430\u043d\u044b')], [L('COLOUR', '\u0426\u0412\u0415\u0422'), L('tan', '\u043f\u0435\u0441\u043e\u0447\u043d\u044b\u0439')], [L('DETAIL', '\u0414\u0415\u0422\u0410\u041b\u042c'), L('plaid patchwork', '\u043a\u043b\u0435\u0442\u0447\u0430\u0442\u044b\u0439 \u043f\u044d\u0447\u0432\u043e\u0440\u043a')], [L('POSTED', '\u041f\u041e\u0421\u0422'), '11.05.2021']];
    K.rule(6, 104, 88, .5);
    rows.forEach(function (r, i) {
      var b = 109 + i * 4.4; K.line(r[0], 6, b, 1.3, SANS, GREY, { wt: 700, track: .15 }); K.line(r[1], 30, b, 1.9, SANS, INK, { wt: 600 }); K.rule(6, b + 1.6, 88, .12, '#d0cdc6');
    });
    K.folio(K.num, false);
  } },
  { id: 'hand', imgs: ['IMG_2831'], draw: function (K, I) {   
    K.bg('#fff'); K.pic(I[0], 6, 5, 88, 98, .5, .5, true);
    K.stack([L('HANDSTYLE', '\u041f\u041e\u0427\u0415\u0420\u041a')], 6, 104, 88, 0, [BLUE]);
    K.folio(K.num, true);
  } },
  { imgs: ['B3BA4459-4BE', 'IMG_2850'], draw: function (K, I) {   
    K.bg(); K.pic(I[0], 0, 0, 46, K.tall, .5, .5);
    K.kick(L('TAGS', '\u0422\u0415\u0413\u0418'), 52, 11, INK, '#fff');
    var y = K.stack([L('MY OWN', '\u0421\u0412\u041e\u0419'), L('HAND', '\u041f\u041e\u0427\u0415\u0420\u041a')], 52, 15, 42, 1.2, [INK, BLUE]);
    y = K.flow(TX.tags, 52, y + 4, 42, 0, 1, 0, BODY, { drop: true }) + 4;
    K.box(52, y, 42, 115 - y, '#fff'); K.pic(I[1], 54, y + 1, 38, 113 - y, .5, .5, true);
    K.cap(L('Skull mark, drawn by hand.', '\u0417\u043d\u0430\u043a \u0441 \u0447\u0435\u0440\u0435\u043f\u0430\u043c\u0438, \u043d\u0430\u0440\u0438\u0441\u043e\u0432\u0430\u043d\u043d\u044b\u0439 \u043e\u0442 \u0440\u0443\u043a\u0438.'), 52, 117.5, 42);
    K.folio(K.num, false);
  } },
  { id: 'bro', imgs: ['IMG_4887'], draw: function (K, I) {   
    K.pic(I[0], 0, 0, 100, K.tall, .5, .5); K.shade(0, 78, 100, 55.4, 'rgba(0,0,0,0)', 'rgba(0,0,0,.7)');
    K.kick('14.08.2022', 5, 97, YEL, INK, 1.8);
    var y = K.stack(['BROTHERHOOD'], 5, 100, 90, 0, ['#fff']);
    K.line(L('7 PAIRS. NO RESTOCK.', '7 \u041f\u0410\u0420. \u0411\u0415\u0417 \u0414\u041e\u041f\u041e\u0428\u0418\u0412\u0410.'), 5, y + 5.6, 4, HEAD, YEL);
    K.folio(K.num, true, true);
  } },
  { imgs: ['IMG_4890'], draw: function (K, I) {   
    K.bg('#fff'); K.kick(L('THE SPEC', '\u0421\u041f\u0415\u0426\u0418\u0424\u0418\u041a\u0410\u0426\u0418\u042f'), 6, 11, BLUE, '#fff');
    K.stack([L('BROTHERHOOD JEANS', '\u0414\u0416\u0418\u041d\u0421\u042b BROTHERHOOD')], 6, 15, 88, 0, [INK]);
    K.pic(I[0], 6, 29, 50, 68, .5, .35);
    var spec = [
      [L('ORGANIC DENIM', '\u041e\u0420\u0413\u0410\u041d\u0418\u0427\u0415\u0421\u041a\u0418\u0419 \u0414\u0415\u041d\u0418\u041c'), L('dense organic-cotton denim', '\u043f\u043b\u043e\u0442\u043d\u044b\u0439 \u0434\u0435\u043d\u0438\u043c \u0438\u0437 \u043e\u0440\u0433\u0430\u043d\u0438\u0447\u0435\u0441\u043a\u043e\u0433\u043e \u0445\u043b\u043e\u043f\u043a\u0430'), 16, 80],
      ['YKK', L('hardware', '\u0444\u0443\u0440\u043d\u0438\u0442\u0443\u0440\u0430'), 31, 33],
      [L('SIDE STRIPES', '\u041b\u0410\u041c\u041f\u0410\u0421\u042b'), L('screen-printed tags of everyone close to the brand', '\u0448\u0435\u043b\u043a\u043e\u0433\u0440\u0430\u0444\u0438\u044f: \u0442\u0435\u0433\u0438 \u0432\u0441\u0435\u0445, \u043a\u0442\u043e \u0431\u043b\u0438\u0437\u043e\u043a \u0431\u0440\u0435\u043d\u0434\u0443'), 51, 70],
      [L('LOGO', '\u041b\u041e\u0413\u041e\u0422\u0418\u041f'), L('heat transfer', '\u0442\u0435\u0440\u043c\u043e\u043f\u0435\u0440\u0435\u043d\u043e\u0441'), 36, 44],
      [L('FOUR PLEATS', '\u0427\u0415\u0422\u042b\u0420\u0415 \u0417\u0410\u0429\u0418\u041f\u0410'), L('at the waist', '\u043d\u0430 \u043f\u043e\u044f\u0441\u0435'), 20, 33],
      [L('LIFETIME', '\u041f\u041e\u0416\u0418\u0417\u041d\u0415\u041d\u041d\u041e'), L('guarantee on the material', '\u0433\u0430\u0440\u0430\u043d\u0442\u0438\u044f \u043d\u0430 \u043c\u0430\u0442\u0435\u0440\u0438\u0430\u043b'), 0, 0]];
    var y = 33;
    spec.forEach(function (s, i) {
      if (s[2]) K.dot(i + 1, s[2], s[3]);
      K.dot(i + 1, 62, y - .9); K.line(s[0], 66, y, 2.3, HEAD, INK, { max: 28 });
      y = K.flow(s[1], 66, y + .6, 28, 0, 1, 0, 1.35, { fam: SANS, wt: 500, lh: 1.3, color: GREY, justify: false }) + 4.2;
    });
    K.rule(6, 102, 88, .5);
    K.flow(L('\u201cI give a lifetime guarantee on the material.\u201d', '\xab\u0414\u0430\u044e \u043f\u043e\u0436\u0438\u0437\u043d\u0435\u043d\u043d\u0443\u044e \u0433\u0430\u0440\u0430\u043d\u0442\u0438\u044e \u043d\u0430 \u043c\u0430\u0442\u0435\u0440\u0438\u0430\u043b\xbb'), 6, 104.5, 88, 20, 1, 0, 5, { fam: HEAD, lh: 1.08, justify: false, color: BLUE });
    K.line(L('from the release post, 2022', '\u0438\u0437 \u043f\u043e\u0441\u0442\u0430 \u043e \u0440\u0435\u043b\u0438\u0437\u0435, 2022'), 6, 124.5, 1.35, SANS, GREY, { wt: 600 });
    K.folio(K.num, false);
  } },
  { imgs: ['IMG_4884', 'IMG_4893', 'IMG_4901', 'IMG_4913_2', 'IMG_4950', 'IMG_4951'], draw: function (K, I) {   
    K.bg(INK);
    K.line('BROTHERHOOD', 5, 10, 3, HEAD, '#fff'); K.line('14\u201415.08.2022', 95, 10, 1.4, SANS, 'rgba(255,255,255,.7)', { wt: 600, align: 'right' });
    I.forEach(function (n, i) {
      var a = 5 + (i % 2) * 45.5, b = 13 + Math.floor(i / 2) * 37.5; K.pic(n, a, b, 44.5, 36.5, .5, .5);
      K.line(String(i + 1).padStart(2, '0'), a + 1.4, b + 3.4, 1.6, HEAD, '#fff');
    });
    K.folio(K.num, true, true);
  } },
  { imgs: ['IMG_4906'], draw: function (K, I) {   
    K.bg(); K.kick('BROTHERHOOD', 6, 11, INK, '#fff');
    var y = K.stack([L('FOR THE ONES', '\u0414\u041b\u042f \u0422\u0415\u0425,'), L('WHO WERE THERE', '\u041a\u0422\u041e \u0411\u042b\u041b \u0420\u042f\u0414\u041e\u041c')], 6, 15, 88, 3, [INK, BLUE]);
    y = K.flow(TX.bro, 6, y + 4, 41, 0, 2, 6, BODY, { drop: true, balance: true });
    K.pic(I[0], 6, y + 3, 88, 124.5 - y - 3, .5, .62);
    K.folio(K.num, false);
  } },
  { id: 'lab', imgs: ['IMG_1277'], draw: function (K, I) {   
    K.pic(I[0], 0, 0, 100, K.tall, .5, .5); K.shade(0, 0, 100, 48, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)');
    K.kick('2023', 5, 10, YEL, INK);
    K.stack([L('THE LAB', '\u041b\u0410\u0411\u041e\u0420\u0410\u0422\u041e\u0420\u0418\u042f')], 5, 14, 90, 0, ['#fff']);
    K.folio(K.num, true, true);
  } },
  { imgs: ['e7b06674-458'], draw: function (K, I) {   
    K.bg(); K.pic(I[0], 0, 0, 100, 80, .5, .5);
    K.kick(L('EXPERIMENTS', '\u042d\u041a\u0421\u041f\u0415\u0420\u0418\u041c\u0415\u041d\u0422\u042b'), 6, 88.5, BLUE, '#fff');
    var y = K.stack([L('LASER. PRINT. PUFF.', '\u041b\u0410\u0417\u0415\u0420. \u041f\u0420\u0418\u041d\u0422. PUFF.')], 6, 91.5, 88, 0, [INK]);
    K.flow(TX.lab, 6, y + 3.5, 41, 0, 2, 6, BODY, { drop: true, balance: true });
    K.cap(L('Laser on denim, 2023.', '\u041b\u0430\u0437\u0435\u0440 \u043d\u0430 \u0434\u0436\u0438\u043d\u0441\u0435, 2023.'), 6, 81.4, 60);
    K.folio(K.num, false);
  } },
  { imgs: [RW + '08m-IMG_0665-1600.webp'], draw: function (K, I) {   
    K.pic(I[0], 0, 0, 100, K.tall, .5, .5); K.shade(0, 0, 100, 40, 'rgba(0,0,0,.45)', 'rgba(0,0,0,0)');
    K.kick('2024\u20142026', 5, 10, YEL, INK);
    K.stack([L('ON THE ROAD', '\u0412 \u0414\u041e\u0420\u041e\u0413\u0415')], 5, 14, 70, 0, ['#fff']);
    K.folio(K.num, true, true);
  } },
  { imgs: [RW + '01-DSC05201-1200.webp', RW + '01m-DSC03813-1200.webp', RW + '01m-DSC04364-1200.webp'], draw: function (K, I) {
    K.bg(); K.pic(I[0], 6, 6, 88, 44, .5, .5);
    K.pic(I[1], 6, 52, 43, 62, .5, .5); K.pic(I[2], 51, 52, 43, 62, .5, .45);
    K.cap(L('Mountains, rivers, bridges and long walks: where every piece gets tested.', '\u0413\u043e\u0440\u044b, \u0440\u0435\u043a\u0438, \u043c\u043e\u0441\u0442\u044b \u0438 \u0434\u043e\u043b\u0433\u0438\u0435 \u043f\u0435\u0440\u0435\u0445\u043e\u0434\u044b: \u0437\u0434\u0435\u0441\u044c \u043f\u0440\u043e\u0432\u0435\u0440\u044f\u0435\u0442\u0441\u044f \u043a\u0430\u0436\u0434\u0430\u044f \u0432\u0435\u0449\u044c.'), 6, 117, 88);
    K.folio(K.num, false);
  } },
  { id: 'drops', imgs: [PR + 'crop-jersey-tee-white-05-IMG_6607-800.webp', PR + 'og-cargo-pants-utility-black-02-10-800.webp', PR + 'realtree-balloons-03-9-800.webp'], draw: function (K, I) {   
    K.bg(); K.kick('2024\u20142026', 6, 11, INK, '#fff');
    K.stack([L('THREE DROPS', '\u0422\u0420\u0418 \u0414\u0420\u041e\u041f\u0410')], 6, 15, 60, 0, [INK]);
    var rows = [['10.09.2024', 'crop jersey tee', L('black and white, the 91 tee', '\u0447\u0451\u0440\u043d\u0430\u044f \u0438 \u0431\u0435\u043b\u0430\u044f, \u0442\u0430 \u0441\u0430\u043c\u0430\u044f 91')],
      ['25.07.2025', 'og cargo pants', 'designed for the city, ready for the wild'],
      ['25.09.2026', 'realtree balloons', 'beyond the limits']];
    rows.forEach(function (r, i) {
      var b = 33 + i * 31; K.pic(I[i], 6, b, 40, 29, .5, .4);
      K.line('0' + (i + 1), 50, b + 5, 4.6, HEAD, BLUE);
      K.line(r[0], 50, b + 13, 6.2, HEAD, INK, { max: 44 });
      K.line(r[1], 50, b + 18.5, 3.4, HEAD, INK, { max: 44 });
      K.flow(r[2], 50, b + 20.2, 42, 0, 1, 0, 1.4, { fam: SANS, wt: 500, color: GREY, justify: false });
      K.rule(50, b + 28.8, 44, .15, '#cfccc4');
    });
    K.folio(K.num, true);
  } },
  { id: 'beyond', imgs: [RW + '14-kp5-1600.webp'], draw: function (K, I) {   
    K.pic(I[0], 0, 0, 100, K.tall, .5, .5);
    K.stack(['BEYOND', 'THE LIMITS'], 6, 7, 88, 1.5, [INK, INK]);
    K.line('ONLY FOR OUTDOOR USE', 94, 121, 1.5, SANS, '#fff', { wt: 700, align: 'right', track: .25 });
    K.folio(K.num, false, true);
  } },
  { imgs: [], draw: function (K) {   
    K.bg(INK);
    var y = K.stack([L('TO BE', '\u041f\u0420\u041e\u0414\u041e\u041b\u0416\u0415\u041d\u0418\u0415')], 6, 10, L(60, 88), 4, ['#fff']);
    K.stack([L('CONTINUED.', '\u0421\u041b\u0415\u0414\u0423\u0415\u0422.')], 6, y + 1, 88, 0, [YEL]);
    K.logo(6, 116, 34, '#fff');
    K.line(L('ISSUE 02 \xb7 SOON', '\u0412\u042b\u041f\u0423\u0421\u041a 02 \xb7 \u0421\u041a\u041e\u0420\u041e'), 94, 119.4, 1.4, SANS, '#fff', { wt: 700, align: 'right', track: .2 });
    K.folio(K.num, true, true);
  } }
];
function PG(id) { for (var i = 0; i < PAGES.length; i++) if (PAGES[i].id === id) return i + 3; return 0; }
LEAVES = PAGES.length / 2; T = .0045 * LEAVES; LS = T + COV;
var IFC = { imgs: [PR + 'realtree-balloons-06-37-1600.webp'], draw: function (K, I) {   
  K.pic(I[0], 0, 0, 100, K.tall, .5, .3); K.shade(0, 80, 100, 53.4, 'rgba(0,0,0,0)', 'rgba(0,0,0,.65)');
  var y = K.stack(['realtree', 'balloons'], 6, 96, 50, 1, ['#fff']);
  K.line(L('OUT 25.09.2026', '\u0412\u042b\u0425\u041e\u0414 25.09.2026'), 94, y - 6.2, 1.9, SANS, YEL, { wt: 700, align: 'right', track: .15 });
  K.logo(66, y - 3.6, 28, '#fff');
} };
var IBC = { imgs: [RW + '21-IMG_6600-1600.webp'], draw: function (K, I) {   
  K.pic(I[0], 0, 0, 100, K.tall, .5, .5); K.shade(0, 0, 100, 40, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)');
  var y = K.stack(['crop jersey tee'], 6, 7, 88, 0, ['#fff']);
  K.line(L('NOW AT EXMPTMIND.COM', '\u0423\u0416\u0415 \u041d\u0410 EXMPTMIND.COM'), 6, y + 4, 1.7, SANS, YEL, { wt: 700, track: .2 });
  K.logo(6, 123, 24, '#fff');
} };


function mastheadType(x, K, c, top) {
  var u = K.u, s = 10, W0 = 92, X = 4;
  x.font = K.F(s, c.font); s = s * W0 / (x.measureText(c.title).width / u); x.font = K.F(s, c.font);
  var m = x.measureText(c.title), asc = (m.actualBoundingBoxAscent || s * u * .72) / u, desc = (m.actualBoundingBoxDescent || 0) / u, base = top + asc;
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  if (c.shadow) {
    if (c.stroke) { x.lineWidth = c.sw * 2 * u; x.strokeStyle = c.stroke; x.strokeText(c.title, (X + c.d) * u, (base + c.d) * u); }
    x.fillStyle = c.shadow; x.fillText(c.title, (X + c.d) * u, (base + c.d) * u);
  }
  if (c.stroke) { x.lineWidth = c.sw * 2 * u; x.strokeStyle = c.stroke; x.strokeText(c.title, X * u, base * u); }
  x.fillStyle = c.fill; x.fillText(c.title, X * u, base * u);
  return asc + desc + (c.shadow ? c.d : 0);
}
function masthead(x, K, a, b, wd) {
  if (!LOGO) return 0; var u = K.u, lw = Math.ceil(wd * u), lh = Math.ceil(lw * LOGO.height / LOGO.width);
  function tint(col) { return canvas(lw, lh, function (y, w, h) { y.drawImage(LOGO, 0, 0, w, h); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, w, h); }); }
  var black = tint(INK), white = tint('#fff'), blue = tint(BLUE), X = a * u, Y = b * u, r = .6 * u, d = 1.15 * u, k, t;
  for (k = 0; k < 20; k++) { t = k / 20 * Math.PI * 2; x.drawImage(black, X + d + Math.cos(t) * r, Y + d + Math.sin(t) * r); }
  x.drawImage(blue, X + d, Y + d);
  for (k = 0; k < 20; k++) { t = k / 20 * Math.PI * 2; x.drawImage(black, X + Math.cos(t) * r, Y + Math.sin(t) * r); }
  x.drawImage(white, X, Y);
  return lh / u;
}
function barcode(x, K, a, b, wd, ht) {
  var u = K.u, d = '201820260001', s = 0, i;
  for (i = 0; i < 12; i++) s += +d[i] * (i % 2 ? 3 : 1); d += (10 - s % 10) % 10;
  var Lc = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  var Gc = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  var Rc = Lc.map(function (c) { return c.replace(/./g, function (v) { return v === '1' ? '0' : '1'; }); });
  var P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][+d[0]];
  var bits = '101'; for (i = 1; i < 7; i++) bits += (P[i - 1] === 'L' ? Lc : Gc)[+d[i]];
  bits += '01010'; for (i = 7; i < 13; i++) bits += Rc[+d[i]]; bits += '101';
  var mw = wd * u / 104, X0 = a * u + mw * 7;
  x.fillStyle = '#000';
  for (var k = 0; k < 95; k++) if (bits[k] === '1') {
    var g = k < 3 || (k >= 45 && k < 50) || k >= 92; x.fillRect(X0 + k * mw, b * u, mw + .4, (ht + (g ? 1.3 : 0)) * u);
  }
  x.font = '600 ' + (mw * 8.6).toFixed(1) + 'px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  var ty = (b + ht + 1.9) * u;
  x.fillText(d[0], a * u + mw * 3.5, ty);
  x.letterSpacing = (mw * 1.5).toFixed(1) + 'px'; x.fillText(d.slice(1, 7), X0 + mw * 24.5, ty); x.fillText(d.slice(7), X0 + mw * 71.5, ty); x.letterSpacing = '0px';
}
function drawCover(x, cw, ch, photo, c) {
  c = c || MAG; var K = kit(x, cw, ch), u = K.u, GR = '"Inter Tight","Helvetica Neue",Arial,sans-serif', SER = '"Instrument Serif",Georgia,serif';
  x.fillStyle = '#6f97cf'; x.fillRect(0, 0, cw, ch);
  if (photo) { PICS.__cover = photo; K.pic('__cover', 0, 0, 100, K.tall, .5, c.fy); }
  K.shade(0, 88, 100, 45.4, 'rgba(0,0,0,0)', 'rgba(0,0,0,.5)');
  var sm = { wt: 600, track: .12 };
  K.line('ISSUE 01', 5, 5.6, 1.35, GR, INK, sm);
  K.line('WINTER 2026', 50, 5.6, 1.35, GR, INK, Object.assign({ align: 'center' }, sm));
  K.line('THE ARCHIVE ISSUE', 95, 5.6, 1.35, GR, INK, Object.assign({ align: 'right' }, sm));
  x.font = K.F(10, GR, 800); x.letterSpacing = (-.5 * u).toFixed(2) + 'px';
  var s = 10 * 90 / (x.measureText(c.title).width / u); x.letterSpacing = '0px';
  K.line(c.title, 4.3, 8 + s * .73, s, GR, INK, { wt: 800, track: -s * .05 });
  K.line(L('Beyond', 'Beyond'), 5, 103, 8, SER, '#fff', { st: 'italic' });
  K.line(L('the limits', 'the limits'), 5, 110, 8, SER, '#fff', { st: 'italic' });
  var lines = [['01', 'Brotherhood: seven pairs, no restock'], ['02', 'Eight years, five names, three drops'], ['03', 'Handstyle, laser and puff in the lab']];
  lines.forEach(function (l, i) { var y = 117 + i * 3; K.line(l[0], 5, y, 1.45, GR, YEL, { wt: 700 }); K.line(l[1], 9, y, 1.45, GR, '#fff', { wt: 600 }); });
  K.box(74, 113, 21, 15.5, '#fff');
  K.line('ISSUE 01', 75.2, 115, .9, GR, INK, { wt: 700, track: .05 });
  K.line('US $18', 93.8, 115, .9, GR, INK, { wt: 700, align: 'right' });
  barcode(x, K, 74.6, 116, 19.8, 9);
  x.globalAlpha = .05; x.drawImage(noiseCanvas(512, 'rgba(0,0,0,0)', .9), 0, 0, cw, ch); x.globalAlpha = 1;
  drawWear(x, cw, ch, 2, 1);
}
function drawBack(x, cw, ch, photo) {
  var K = kit(x, cw, ch);
  x.fillStyle = '#9aa59a'; x.fillRect(0, 0, cw, ch);
  if (photo) { PICS.__back = photo; K.pic('__back', 0, 0, 100, K.tall, .5, .5); }
  K.shade(0, 95, 100, 38.4, 'rgba(0,0,0,0)', 'rgba(0,0,0,.55)');
  K.line('beyond the limits.', 50, 121, 2.8, SANS, '#fff', { wt: 600, align: 'center' });
  K.line('EXMPTMIND.COM', 50, 125.4, 1.3, SANS, '#fff', { wt: 700, align: 'center', track: .25 });
  x.globalAlpha = .06; x.drawImage(noiseCanvas(512, 'rgba(0,0,0,0)', .9), 0, 0, cw, ch); x.globalAlpha = 1;
}


function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var PATTERNS = 6;
function creaseLines(pat) {
  var R = rng(pat * 977 + 13), out = [], n = 1 + Math.floor(R() * 2), i;
  for (i = 0; i < n; i++) {   
    var a = R() * Math.PI, cx = .15 + R() * .7, cy = .15 + R() * .7, len = .35 + R() * .8;
    out.push({ x1: cx - Math.cos(a) * len / 2, y1: cy - Math.sin(a) * len / 2, x2: cx + Math.cos(a) * len / 2, y2: cy + Math.sin(a) * len / 2, k: .5 + R() * .5, soft: 0 });
  }
  var c = Math.floor(R() * 4), d = .06 + R() * .09, fx = c % 2 ? 1 : 0, fy = c > 1 ? 1 : 0;   
  out.push({ x1: Math.abs(fx - d * 1.6), y1: fy, x2: fx, y2: Math.abs(fy - d * 1.6 * W / H), k: .9, soft: 0 });
  out.push({ x1: R() * .3, y1: R(), x2: .7 + R() * .3, y2: R(), k: 1, soft: 1 });   
  return out;
}
function drawWear(x, w, h, pat, amt, bump) {
  var lines = creaseLines(pat), s = w / 900;
  x.save(); x.lineCap = 'round';
  lines.forEach(function (l) {
    var X1 = l.x1 * w, Y1 = l.y1 * h, X2 = l.x2 * w, Y2 = l.y2 * h, nx = -(Y2 - Y1), ny = X2 - X1, nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    if (l.soft) {
      var g = x.createLinearGradient((X1 + X2) / 2 - nx * 70 * s, (Y1 + Y2) / 2 - ny * 70 * s, (X1 + X2) / 2 + nx * 70 * s, (Y1 + Y2) / 2 + ny * 70 * s);
      var lo = bump ? 'rgba(0,0,0,.22)' : 'rgba(0,0,0,' + .05 * amt + ')', hi = bump ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,' + .07 * amt + ')';
      g.addColorStop(0, 'rgba(128,128,128,0)'); g.addColorStop(.45, lo); g.addColorStop(.55, hi); g.addColorStop(1, 'rgba(128,128,128,0)');
      x.globalCompositeOperation = bump ? 'source-over' : 'soft-light'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
      return;
    }
    [[14, .03], [6, .06], [2.4, .12]].forEach(function (p) {
      x.lineWidth = p[0] * s;
      x.strokeStyle = bump ? 'rgba(255,255,255,' + p[1] * 1.6 * l.k + ')' : 'rgba(255,255,255,' + p[1] * .8 * amt * l.k + ')';
      x.beginPath(); x.moveTo(X1 - nx * s, Y1 - ny * s); x.lineTo(X2 - nx * s, Y2 - ny * s); x.stroke();
      x.strokeStyle = bump ? 'rgba(0,0,0,' + p[1] * 1.6 * l.k + ')' : 'rgba(0,0,0,' + p[1] * .45 * amt * l.k + ')';
      x.beginPath(); x.moveTo(X1 + nx * 1.6 * s, Y1 + ny * 1.6 * s); x.lineTo(X2 + nx * 1.6 * s, Y2 + ny * 1.6 * s); x.stroke();
    });
  });
  x.restore();
}
var BUMPS = [];
for (var bi = 0; bi < PATTERNS; bi++) BUMPS.push(ctex(canvas(450, 600, function (x, w, h) { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); drawWear(x, w, h, bi, 1, true); }), false));


var pages = [], insideFront, insideBack, insideBackM, lastFlip;
function drawPage(d) { var c = d.cv, w = c.width, h = c.height, x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); var K = kit(x, w, h); K.num = d.num; d.draw(K, d.imgs); ink(x, w, h); drawWear(x, w, h, d.pat, .5); }

function setRes(d, hi) {
  if (!!d.hi === hi) return; d.hi = hi; d.cv.width = hi ? HPW : PW; d.cv.height = hi ? HPH : PH; drawPage(d); d.tex.dispose(); d.tex.needsUpdate = true;
  if (d === PAGES[PAGES.length - 1]) mirrorTo(lastFlip, d.cv);
  dirty = true;
}
function sharpen(s) {
  if (!PAGES[0].tex) return false;
  var u = clamp((s - .15) / (PAGES_END - .15)) * LEAVES, w = Math.min(LEAVES - 1, Math.floor(u)), want = {};
  [w * 2 - 1, w * 2, w * 2 + 1, w * 2 + 2].forEach(function (i) { if (i >= 0 && i < PAGES.length) want[i] = 1; });
  for (var i = 0; i < PAGES.length; i++) if (PAGES[i].hi && !want[i]) { setRes(PAGES[i], false); return true; }
  for (var j in want) if (!PAGES[j].hi) { setRes(PAGES[j], true); return true; }
  return false;
}

var INKLUT = (function () { var t = new Uint8ClampedArray(256); for (var i = 0; i < 256; i++) { var v = i / 255; v = v < .5 ? .5 * Math.pow(2 * v, 1.18) : 1 - .5 * Math.pow(2 - 2 * v, 1.18); t[i] = v * 255; } return t; })();
function ink(x, w, h) {
  var im = x.getImageData(0, 0, w, h), d = im.data;
  for (var i = 0; i < d.length; i += 4) {
    var r = INKLUT[d[i]], g = INKLUT[d[i + 1]], b = INKLUT[d[i + 2]], l = .3 * r + .59 * g + .11 * b;
    d[i] = l + (r - l) * 1.12; d[i + 1] = l + (g - l) * 1.12; d[i + 2] = l + (b - l) * 1.12;
  }
  x.putImageData(im, 0, 0);
}
function mirrorTo(tex, src) { var c = tex.image, x = c.getContext('2d'); x.setTransform(-1, 0, 0, 1, c.width, 0); x.drawImage(src, 0, 0, c.width, c.height); x.setTransform(1, 0, 0, 1, 0, 0); tex.needsUpdate = true; }
function blank() { return ctex(canvas(PW, PH, function () {})); }
function makePages() {
  var all = PAGES.concat([IFC, IBC]);
  PAGES.forEach(function (d, i) { d.num = i + 3; });
  all.forEach(function (d, i) { d.pat = (i * 5 + 1) % PATTERNS; d.cv = canvas(PW, PH, function () {}); drawPage(d); d.tex = ctex(d.cv); d.tex.userData.bump = BUMPS[d.pat]; });
  pages = PAGES.map(function (d) { return d.tex; }); insideFront = IFC.tex; insideBack = IBC.tex;
  lastFlip = blank(); mirrorTo(lastFlip, PAGES[PAGES.length - 1].cv);
  insideBackM = blank(); mirrorTo(insideBackM, IBC.cv);
  
  all.forEach(function (d) {
    if (!d.imgs.length) return;
    Promise.all(d.imgs.map(loadPic)).then(function () {
      drawPage(d); d.tex.needsUpdate = true;
      if (d === PAGES[PAGES.length - 1]) mirrorTo(lastFlip, d.cv);
      if (d === IBC) mirrorTo(insideBackM, d.cv);
      dirty = true;
    });
  });
}


var book = new THREE.Group(), inner = new THREE.Group(); book.add(inner); scene.add(book);
var front = new THREE.Group(), spine = new THREE.Group();
var stackR, stackL, flying = [], bookmark, underside, lid, lidFront, lidBack, insideMesh, lidGeo, LNS = 36, LNZ = 8, MIR = false;
function pageEdgeMaterial() {
  var c = canvas(32, 256, function (x, w, h) {
    x.fillStyle = '#9a968e'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,35,28,.18)';
    for (var y = 0; y < h; y += 2 + Math.random() * 2) x.fillRect(0, y, w, 1);
  });
  return M({ map: ctex(c), roughness: 1 });
}
function shade(s, o) { return lerp(1, lerp(.5, 1, ss(0, .26, s)), o); }
function profile(s, th, o) { var q = clamp(s / W); return th * (1 - o * Math.exp(-s / .12)) + o * (.014 * Math.sin(Math.PI * q) + .007 * Math.pow(q, 7)); }

function Stack(side, edgeMat) {
  var n = 28, m = 8, g = new THREE.PlaneGeometry(1, 1, n, m), top = new THREE.Mesh(g, M({ roughness: .5, clearcoat: .55, clearcoatRoughness: .07, specularIntensity: .4, envMapIntensity: .18, vertexColors: true, bumpScale: 1.2 }, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  if (side < 0) { var gi = g.index.array; for (var f = 0; f < gi.length; f += 3) { var sw = gi[f]; gi[f] = gi[f + 1]; gi[f + 1] = sw; } }   
  var wallPos = new Float32Array((n + 1) * 2 * 2 * 3 + 4 * 3), wall = new THREE.BufferGeometry(), idx = [], wuv = new Float32Array(wallPos.length / 3 * 2);
  for (var w = 0; w < 2; w++) for (var i = 0; i < n; i++) { var a = w * (n + 1) * 2 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  var q = (n + 1) * 2 * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
  wall.setAttribute('position', new THREE.BufferAttribute(wallPos, 3)); wall.setAttribute('uv', new THREE.BufferAttribute(wuv, 2)); wall.setIndex(idx);
  var edge = new THREE.Mesh(wall, edgeMat.clone()); edge.material.side = THREE.DoubleSide;
  shadow(top); shadow(edge); top.frustumCulled = edge.frustumCulled = false; edge.visible = false;
  inner.add(top, edge);
  var last = '';
  return {
    top: top, edge: edge,
    update: function (ox, th, o, tex) {
      if (top.material.map !== tex) { top.material.map = tex; top.material.bumpMap = tex.userData.bump || null; top.material.needsUpdate = true; }
      var key = ox.toFixed(4) + th.toFixed(4) + o.toFixed(4); if (key === last) return; last = key;
      var p = g.attributes.position, c = g.attributes.color, k = 0;
      for (var j = 0; j <= m; j++) for (var i2 = 0; i2 <= n; i2++) {
        var s = W * i2 / n, sn = i2 / n, zz = -H / 2 + H * j / m;
        p.setXYZ(k, ox + side * s, COV + profile(s, th, o) + o * .0016 * Math.sin(s * 7.3 + zz * 3.1) * Math.sin(Math.PI * sn), zz);
        var v = shade(s, o); c.setXYZ(k, v, v, v); k++;
      }
      p.needsUpdate = c.needsUpdate = true; g.computeVertexNormals();
      k = 0; var wp = wall.attributes.position, wu = wall.attributes.uv;
      [-1, 1].forEach(function (zs) {
        for (var i3 = 0; i3 <= n; i3++) {
          var ss3 = W * i3 / n, xx = ox + side * ss3, yy = COV + profile(ss3, th, o);
          wp.setXYZ(k, xx, COV, zs * H / 2); wu.setXY(k++, i3, 0); wp.setXYZ(k, xx, yy, zs * H / 2); wu.setXY(k++, i3, th * 5);
        }
      });
      var ex = ox + side * W, ey = COV + profile(W, th, o);
      [[COV, -1, 0], [ey, -1, th * 5], [COV, 1, 0], [ey, 1, th * 5]].forEach(function (a) { wp.setXYZ(k, ex, a[0], a[1] * H / 2); wu.setXY(k++, a[1] * 4, a[2]); });
      wp.needsUpdate = wu.needsUpdate = true; wall.computeVertexNormals();
      edge.material.map.wrapS = edge.material.map.wrapT = THREE.RepeatWrapping;
    }
  };
}
function fixUV(stack, side) {   
  var g = stack.top.geometry, uv = g.attributes.uv, n = 28, m = 8, k = 0;
  for (var j = 0; j <= m; j++) for (var i = 0; i <= n; i++) { uv.setXY(k++, side > 0 ? i / n : 1 - i / n, 1 - j / m); }
}

function Leaf(i, paperProto) {
  var NS = 40, NZ = 10, g = new THREE.PlaneGeometry(1, 1, NS, NZ), count = g.attributes.position.count, uvF = g.attributes.uv, uvB = uvF.clone(), col = new Float32Array(count * 3), k = 0;
  for (var j = 0; j <= NZ; j++) for (var a = 0; a <= NS; a++) {
    var sn = a / NS, v = shade(sn * W, 1); uvF.setXY(k, sn, 1 - j / NZ); uvB.setXY(k, 1 - sn, 1 - j / NZ); col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = v; k++;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  var gb = new THREE.BufferGeometry(); gb.setAttribute('position', g.attributes.position); gb.setAttribute('normal', g.attributes.normal); gb.setAttribute('uv', uvB); gb.setAttribute('color', g.attributes.color); gb.setIndex(g.index);
  var mf = M({ map: pages[i * 2], bumpMap: pages[i * 2].userData.bump, bumpScale: 1.2, roughness: .5, clearcoat: .55, clearcoatRoughness: .07, specularIntensity: .4, vertexColors: true, side: THREE.FrontSide, envMapIntensity: .18, shadowSide: THREE.DoubleSide }, true);
  var mb = M({ map: pages[i * 2 + 1], bumpMap: pages[i * 2 + 1].userData.bump, bumpScale: 1.2, roughness: .5, clearcoat: .55, clearcoatRoughness: .07, specularIntensity: .4, vertexColors: true, side: THREE.BackSide, envMapIntensity: .18, shadowSide: THREE.DoubleSide }, true);
  var a1 = shadow(new THREE.Mesh(g, mf)), b1 = shadow(new THREE.Mesh(gb, mb)); a1.frustumCulled = b1.frustumCulled = false; a1.visible = b1.visible = false;
  a1.castShadow = b1.castShadow = false;   
  inner.add(a1, b1);
  return {
    update: function (p, ox, thR, thL) {
      var on = p > 0 && p < 1; a1.visible = b1.visible = on; if (!on) return;
      var pos = g.attributes.position, c = 0, y0 = COV + (thR + thL) * .14 + .012, L = .85;
      for (var row = 0; row <= NZ; row++) {
        var zn = row / NZ, x = ox, y = y0, zz = -H / 2 + H * zn;
        for (var col2 = 0; col2 <= NS; col2++) {
          var s = W * col2 / NS, sn2 = col2 / NS;
          var q = clamp(p * (1 + L) - L * Math.pow(sn2, 1.15) - .2 * (1 - zn) * sn2 * Math.sin(Math.PI * p)), e = q * q * q * (q * (q * 6 - 15) + 10), th = Math.PI * e + .1 * Math.sin(Math.PI * p) * Math.sin(Math.PI * sn2) * (zn - .5);
          if (col2) { var ds = W / NS; x += Math.cos(th) * ds; y += Math.sin(th) * ds; }
          var rx = ox + s, ry = COV + profile(s, thR, 1) + .004, lx = ox - s, ly = COV + profile(s, thL, 1) + .004;
          var fx = lerp(rx, x, ss(0, .14, p)), fy = lerp(ry, y, ss(0, .14, p));
          fx = lerp(fx, lx, ss(.86, 1, p)); fy = lerp(fy, ly, ss(.86, 1, p));
          var dist = Math.abs(fx - ox), floor = COV + (fx > ox ? profile(dist, thR, 1) : profile(dist, thL, 1)) + .004;
          pos.setXYZ(c++, fx, Math.max(fy, floor), zz);
        }
      }
      pos.needsUpdate = true; g.computeVertexNormals();
    }
  };
}

function trimAlpha(i) {   
  if (!i) return i;
  var s = Math.min(1, 1200 / Math.max(i.width, i.height)), w = Math.round(i.width * s), h = Math.round(i.height * s);
  var c = canvas(w, h, function (x) { x.drawImage(i, 0, 0, w, h); }), d = c.getContext('2d').getImageData(0, 0, w, h).data;
  var x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return i;
  return canvas(x1 - x0 + 1, y1 - y0 + 1, function (x) { x.drawImage(c, -x0, -y0); });
}
function buildBook(coverPhoto, backPhoto) {
  
  var cw = 1024, ch = Math.round(cw * H / W);
  var cover = M({ map: ctex(canvas(cw, ch, function (x) { drawCover(x, cw, ch, coverPhoto); })), roughness: .45, clearcoat: 1, clearcoatRoughness: .05, specularIntensity: .4, envMapIntensity: .25 }, true);
  
  var back = canvas(cw, ch, function (x) { drawBack(x, cw, ch, backPhoto); });
  var backCov = M({ map: ctex(canvas(cw, ch, function (x) { x.translate(cw, 0); x.scale(-1, 1); x.drawImage(back, 0, 0); })), roughness: .45, clearcoat: 1, clearcoatRoughness: .05, specularIntensity: .4, envMapIntensity: .25 }, true);
  var plain = M({ color: '#1d1d1d', roughness: .5, envMapIntensity: .3 });
  var cg = rbox(W, H, COV, .006, .0015); cg.translate(W / 2, 0, 0);
  underside = shadow(new THREE.Mesh(cg, [plain, plain]));
  inner.add(underside);
  
  lidGeo = new THREE.PlaneGeometry(1, 1, LNS, LNZ);
  var luv = lidGeo.attributes.uv, luvB = luv.clone(), k = 0;
  for (var j = 0; j <= LNZ; j++) for (var a = 0; a <= LNS; a++) { luv.setXY(k, a / LNS, 1 - j / LNZ); luvB.setXY(k, 1 - a / LNS, 1 - j / LNZ); k++; }
  var lgb = new THREE.BufferGeometry(); lgb.setAttribute('position', lidGeo.attributes.position); lgb.setAttribute('normal', lidGeo.attributes.normal); lgb.setAttribute('uv', luvB); lgb.setIndex(lidGeo.index);
  [cover, backCov].forEach(function (m) { m.side = THREE.FrontSide; m.shadowSide = THREE.DoubleSide; m.bumpMap = BUMPS[2]; m.bumpScale = .8; });
  lidFront = cover; lidBack = backCov;
  lid = shadow(new THREE.Mesh(lidGeo, cover));
  insideMesh = shadow(new THREE.Mesh(lgb, M({ map: insideFront, bumpMap: insideFront.userData.bump, bumpScale: 1.2, roughness: .5, clearcoat: .55, clearcoatRoughness: .07, specularIntensity: .4, envMapIntensity: .18, side: THREE.BackSide, shadowSide: THREE.DoubleSide }, true)));
  lid.frustumCulled = insideMesh.frustumCulled = false;
  front.add(lid, insideMesh); inner.add(front); bendLid(0);
  var sg = new THREE.BoxGeometry(COV, LS, H); sg.translate(-COV / 2, LS / 2, 0);
  inner.add(spine);   
  var edge = pageEdgeMaterial();
  stackR = Stack(1, edge); stackL = Stack(-1, edge); fixUV(stackR, 1); fixUV(stackL, -1);
  for (var i = 0; i < LEAVES; i++) flying.push(Leaf(i));
  bookmark = new THREE.Group(); inner.add(bookmark);   
}
function ribbonMaterial() {
  var c = canvas(1024, 96, function (x, w, h) {
    x.fillStyle = '#d3281d'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4c542'; x.fillRect(0, 7, w, 3); x.fillRect(0, h - 10, w, 3);
    x.font = '700 42px "Golos Text",Arial,sans-serif'; x.textBaseline = 'middle'; x.fillText('exmptmind\u2122   ', 40, h / 2 + 2);
    x.fillText('\u2022', 480, h / 2); x.fillText('beyond the limits', 540, h / 2 + 2);
  });
  var t = ctex(c); t.wrapS = THREE.RepeatWrapping;
  return M({ map: t, roughness: .32, side: THREE.DoubleSide, envMapIntensity: 1 });
}


var PLATE_W = 9.5, PLATE_H = PLATE_W * 1536 / 2752, plate, catcher, portrait = null;
var ZOOM_FAR_PHONE = 1, ZOOM_FAR_DESK = 1;   
var PLATE_K = 1, BOOK_Z = 0, headerPx = 84;   
var SUN = new THREE.Vector3(-7.5, 15, -6.5);
async function buildScene() {
  var names = await Promise.all([img('logo.png'), loadPic(MAG.photo), loadPic('about/w/back-82-1200.webp')]);
  if (document.fonts && document.fonts.load) {
    var smp = RU ? 'Aa\u042f\u044f' : 'Aa';
    try { await Promise.all(['500 20px "Golos Text"', '600 20px "Golos Text"', '700 20px "Golos Text"', '800 20px "Inter Tight"', '600 20px "Inter Tight"', '700 20px "Inter Tight"', 'italic 400 20px "Instrument Serif"', '400 20px "Archivo Black"', '400 20px "Alfa Slab One"', '400 20px "Russo One"', HR[1] + ' 20px ' + HR[0]].map(function (f) { return document.fonts.load(f, smp); })); } catch (e) {}
  }
  LOGO = trimAlpha(names[0]);
  makePages();
  buildBook(names[1], names[2]);
  var photo = await new Promise(function (res) { loader.setCrossOrigin('anonymous'); loader.load((window.BOOK_FILES && window.BOOK_FILES['desk.jpg']) || DESK, res, undefined, function () { res(null); }); });
  if (photo) { photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = ANISO; }
  plate = new THREE.Mesh(new THREE.PlaneGeometry(PLATE_W, PLATE_H), new THREE.MeshBasicMaterial({ map: photo, toneMapped: false }));
  plate.rotation.x = -Math.PI / 2; scene.add(plate);
  catcher = new THREE.Mesh(new THREE.PlaneGeometry(PLATE_W * 2, PLATE_W * 2), new THREE.ShadowMaterial({ color: '#1c0f04', opacity: .62 }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.y = .001; catcher.receiveShadow = true; scene.add(catcher);
  
  var blur = canvas(256, 256, function (x, w, h) {
    var img = x.createImageData(w, h), d = img.data, a0 = 38 - 32, a1 = 38 + 32, b0 = w - 38 - 32, b1 = w - 38 + 32;
    function edge(v) { return ss(a0, a1, v) * (1 - ss(b0, b1, v)); }
    for (var yy = 0; yy < h; yy++) { var ey = edge(yy + .5); for (var xx = 0; xx < w; xx++) { var k = (yy * w + xx) * 4; d[k] = d[k + 1] = d[k + 2] = 0; d[k + 3] = Math.round(255 * ey * edge(xx + .5)); } }
    x.putImageData(img, 0, 0);
  });
  pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ctex(blur), color: '#1c0f04', transparent: true, opacity: .5, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = .002; scene.add(pool);
  layoutDesk();
}
var pool, loader = new THREE.TextureLoader();

function layoutDesk() {
  if (!plate) return;
  var now = camera.aspect < 1; if (now === portrait) return; portrait = now;
  plate.rotation.z = now ? -Math.PI / 2 : 0;
  PLATE_K = now ? 1.12 : 1; BOOK_Z = now ? -.6 : 0; plate.scale.set(PLATE_K, PLATE_K, 1);
  var a = now ? Math.PI / 2 : 0;
  sun.position.set(SUN.x * Math.cos(a) + SUN.z * Math.sin(a), SUN.y, -SUN.x * Math.sin(a) + SUN.z * Math.cos(a));
  dirty = true;
}

var dust, dustV = [], dustN = phone ? 90 : 220;
function buildDust() {
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dustN * 3), 3));
  var spr = ctex(canvas(64, 64, function (x) { var r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,245,225,.8)'); r.addColorStop(1, 'rgba(255,245,225,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }));
  dust = new THREE.Points(g, new THREE.PointsMaterial({ map: spr, size: .13, transparent: true, depthWrite: false, opacity: 0, color: '#fff3dc' })); dust.frustumCulled = false; scene.add(dust);
  for (var i = 0; i < dustN; i++) dustV.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
}
function kickDust() {
  dustV.forEach(function (d) {
    var side = Math.floor(Math.random() * 4), t = Math.random() * 2 - 1, hw = W / 2 + .02, hh = H / 2 + .05;
    d.x = side === 0 ? -hw : side === 1 ? hw : t * hw; d.z = side === 2 ? -hh : side === 3 ? hh : t * hh; d.y = .03; d.z += BOOK_Z;
    var sp = .8 + Math.random() * 2.6, l = Math.hypot(d.x, d.z) || 1; d.vx = d.x / l * sp; d.vz = d.z / l * sp; d.vy = .15 + Math.random() * .9;
  });
}


var scrollT = 0, smooth = 0, dropDone = false, dropStart = -1, impactT = -1, mouseX = 0, mouseY = 0, mx = 0, my = 0, dirty = true, DROP = 1.55;
var IMP = .56;
function readScroll() {
  var r = wrap.getBoundingClientRect(), span = wrap.offsetHeight - (stage.clientHeight || innerHeight);
  scrollT = span > 0 ? clamp(-r.top / span) : 0;
}
addEventListener('scroll', function () { readScroll(); dirty = true; }, { passive: true });
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', function (e) { mouseX = e.clientX / innerWidth - .5; mouseY = e.clientY / innerHeight - .5; dirty = true; }, { passive: true });
var lastW = 0, lastH = 0, lastPR = 0, barPx = 0;
function size() {
  var w = stage.clientWidth, h = stage.clientHeight, pr = renderer.getPixelRatio();
  if (w === lastW && h === lastH && pr === lastPR) return;
  lastW = w; lastH = h; lastPR = pr;
  phone = Math.min(innerWidth, innerHeight) < 700;
  var pr2 = document.createElement('div'); pr2.style.cssText = 'position:fixed;top:0;height:100vh;height:100svh;width:1px;visibility:hidden;pointer-events:none';
  document.body.appendChild(pr2); barPx = Math.max(0, Math.min(160, h - pr2.offsetHeight)); pr2.remove();
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); layoutDesk();
  var hd = document.querySelector('.pd-header'); if (hd) headerPx = hd.offsetTop + hd.offsetHeight; dirty = true;
}
addEventListener('resize', size);

var tan = Math.tan(THREE.MathUtils.degToRad(14)); 
function fit(w, h) { return Math.max(h / 2 / tan, w / 2 / (camera.aspect * tan)); }

function poseBook(time, s) {
  
  var y = 0, rx = 0, rz = 0, ry = .24, d = dropDone ? DROP : clamp(time, 0, DROP);
  if (!dropDone) {
    if (d < IMP) {
      var f = d / IMP; y = lerp(16, 0, f * f);
      rx = lerp(-1.15, -.05, f * f); rz = lerp(.75, .06, f * f); ry = lerp(1.5, .24, Math.sqrt(f));
    } else {
      var b1 = .36, b2 = .92;
      var q = d - IMP;
      if (q < .34) { var u = q / .34; y = 4 * u * (1 - u) * b1 * .62; rx = .1 * Math.sin(u * Math.PI); rz = -.055 * Math.sin(u * Math.PI); }
      else if (q < .54) { var u2 = (q - .34) / .2; y = 4 * u2 * (1 - u2) * .055; rx = -.02 * Math.sin(u2 * Math.PI); }
      ry = .24 + .03 * Math.exp(-q * 5) * Math.cos(q * 18);
    }
  }
  var c = ss(.015, .15, s) * (1 - ss(OUT_A, 1, s));
  ry = lerp(ry, 0, c);
  book.position.set(0, y + .03, BOOK_Z + lerp(0, .02, c));
  book.rotation.set(rx, ry, rz);
  if (pool) {   
    var e2 = openness(s), w2 = lerp(W + OVER, 2 * W + LS, e2) * 1.46, h2 = (H + 2 * OVER) * 1.46, lift = 1 + y * .16, sx = -sun.position.x, sz = -sun.position.z, sl = Math.hypot(sx, sz), off = .09 + y * .34;
    pool.scale.set(w2 * lift, h2 * lift, 1); pool.rotation.z = ry;
    pool.position.x = sx / sl * off; pool.position.z = BOOK_Z + sz / sl * off;
    pool.material.opacity = .62 * Math.exp(-y * .38);
  }
}

function setMirror(on) {
  if (on === MIR || !lid) return; MIR = on;
  inner.scale.x = on ? -1 : 1; lid.material = on ? lidBack : lidFront; insideMesh.material.map = on ? insideBackM : insideFront; bookmark.scale.x = on ? -1 : 1;
}
function poseOpen(o) {
  var e = o * o * (3 - 2 * o), alpha = e * Math.PI / 2, S = { x: -LS * Math.sin(alpha), y: COV * Math.sin(alpha) + LS * Math.cos(alpha) };
  inner.position.x = (lerp(-W / 2, 0, e) + LS / 2 * e) * (MIR ? -1 : 1);
  spine.position.set(0, COV * Math.sin(alpha), 0); spine.rotation.z = alpha;
  front.position.set(S.x, S.y, 0); front.rotation.z = e * Math.PI;
  bendLid(e);
  return e;
}

var lidKey = -1;
function bendLid(e) {
  if (!lidGeo || Math.abs(e - lidKey) < 1e-5) return; lidKey = e;
  var p = lidGeo.attributes.position, k = 0, ds = W / LNS, base = e * Math.PI, lag = 1.35 * Math.sin(Math.PI * e);
  for (var j = 0; j <= LNZ; j++) {
    var zn = j / LNZ, zz = -H / 2 + H * zn, tw = 1.25 - .5 * zn, x = -LS / 2 * e, y = lerp(.0072, .003, e);   
    p.setXYZ(k++, x, y, zz);
    for (var a = 1; a <= LNS; a++) {
      var sn = (a - .5) / LNS, th = clamp(base - lag * tw * Math.pow(sn, 1.3), 0, Math.PI) - base;
      x += Math.cos(th) * ds; y += Math.sin(th) * ds; p.setXYZ(k++, x, y, zz);
    }
  }
  p.needsUpdate = true; lidGeo.computeVertexNormals();
}
function setPages(s, o) {
  if (underside) underside.visible = o < .02;   
  if (MIR) {
    var mo = -LS / 2 * o;
    stackR.update(mo, .004 + T, o, lastFlip);
    var flatM = o > .985; lid.visible = insideMesh.visible = !flatM; stackL.top.visible = flatM;
    stackL.update(mo, .003, o, insideBackM);
    flying.forEach(function (l) { l.update(1, mo, .008, .004 + T); });
    bookmark.position.x = lerp(-.6 * LS, 1.3, 1 - o) + mo * .4;
    return;
  }
  var u = clamp((s - .15) / (PAGES_END - .15)) * LEAVES, whole = Math.floor(u), part = u - whole;
  
  var turning = ss(.0, .62, part), ps = [], sumR = 0, sumL = 0, first = LEAVES, last = -1;
  for (var i = 0; i < LEAVES; i++) { var p = i < whole ? 1 : i === whole ? turning : 0; ps.push(p); sumR += clamp(p * 4); sumL += ss(.7, 1, p); if (p > 0 && first === LEAVES) first = i; if (p >= 1) last = i; }
  var nextRight = 0; for (var k = 0; k < LEAVES; k++) if (ps[k] === 0) { nextRight = k; break; } else nextRight = k + 1;
  var ox = -LS / 2 * o, thR = Math.max(.003, T * (1 - sumR / LEAVES)), thL = .004 + T * sumL / LEAVES;
  stackR.update(ox, thR, o, nextRight < LEAVES ? pages[nextRight * 2] : insideBack);
  var flat = o > .985; lid.visible = insideMesh.visible = !flat; stackL.top.visible = flat;
  stackL.update(ox, thL, o, last >= 0 ? pages[last * 2 + 1] : insideFront);
  flying.forEach(function (l, i) { l.update(ps[i], ox, thR, thL); });
  bookmark.position.x = ox * .4;
  return { thR: thR, thL: thL };
}
function poseCamera(s, time) {
  var c = closeness(s), pw = (portrait ? PLATE_H : PLATE_W) * PLATE_K, ph = (portrait ? PLATE_W : PLATE_H) * PLATE_K, h = stage.clientHeight || 1;
  var far = Math.min(pw * .94 / (2 * tan * camera.aspect), (ph * .97 - 2 * Math.abs(BOOK_Z)) / (2 * tan)) * (portrait ? ZOOM_FAR_PHONE : ZOOM_FAR_DESK);
  
  var topInset = headerPx + (portrait ? 16 : 10), botInset = (portrait ? 16 : 52) + barPx;   
  var free = Math.max(.4, (h - topInset - botInset) / h);
  var closeD = Math.min(far, Math.max((portrait ? W * 2 + .06 : W * 2 + LS + .1) / 2 / (camera.aspect * tan), (H + 2 * OVER + .04) / 2 / tan / free));
  var d = lerp(far, closeD, c), tilt = lerp(.03, .015, c);
  var cz = BOOK_Z - c * (topInset - botInset) / 2 / h * 2 * d * tan;   
  var shakeAmp = 0; if (impactT >= 0) { var t2 = time - impactT; if (t2 < .8) shakeAmp = .07 * Math.exp(-t2 * 7) * Math.cos(t2 * 62); }
  camera.position.set(mx * .12 * d / 10, Math.cos(tilt) * d + shakeAmp, cz + Math.sin(tilt) * d + my * .09 * d / 10);
  camera.lookAt(shakeAmp * .15, 0, cz);
}
function poseDust(time, dt) {
  if (impactT < 0 || !dust) return; var t = time - impactT; if (t > 1.5) { dust.visible = false; return; }
  dust.visible = true; dust.material.opacity = .55 * Math.exp(-t * 2.6);
  var p = dust.geometry.attributes.position;
  dustV.forEach(function (d, i) { var k = Math.exp(-dt * 3.4); d.vx *= k; d.vz *= k; d.vy = d.vy * k - dt * .25; d.x += d.vx * dt; d.y = Math.max(.01, d.y + d.vy * dt); d.z += d.vz * dt; p.setXYZ(i, d.x, d.y, d.z); });
  p.needsUpdate = true;
}


var clock = new THREE.Clock(), last = 0;
async function start() {
  size(); readScroll();
  await buildScene(); buildDust();
  if (STILL || scrollT > .002) dropDone = true;
  smooth = scrollT;
  document.querySelector('.bk').classList.add('is-ready');
  
  setMirror(smooth > PAGES_END); poseBook(0, smooth); setPages(smooth, poseOpen(openness(smooth))); renderer.compile(scene, camera);
  clock.start(); dropStart = 0; requestAnimationFrame(frame);
}
function frame() {
  requestAnimationFrame(frame);
  var time = clock.getElapsedTime(), dt = Math.min(.05, time - last); last = time;
  var target = scrollT, before = smooth;
  smooth += (target - smooth) * (1 - Math.exp(-dt * 7)); if (Math.abs(target - smooth) < .00004) smooth = target;
  mx += (mouseX - mx) * (1 - Math.exp(-dt * 3)); my += (mouseY - my) * (1 - Math.exp(-dt * 3));
  var dropping = !dropDone;
  if (dropping && time >= IMP && impactT < 0) { impactT = time; kickDust(); }
  if (dropping && time >= DROP) { dropDone = true; }
  var animating = dropping || (impactT >= 0 && time - impactT < 1.6);
  var moving = Math.abs(smooth - before) > .00002 || Math.abs(mouseX - mx) > .0008 || Math.abs(mouseY - my) > .0008;
  if (!animating && !moving && !dirty) { if (dropDone) sharpen(smooth); return; }
  dirty = false;
  var o = openness(smooth); setMirror(smooth > PAGES_END);
  poseBook(time, smooth); var e = poseOpen(o); setPages(smooth, e); poseCamera(smooth, time); poseDust(time, dt);
  if (hint) hint.classList.toggle('is-on', dropDone && smooth < .01);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  adapt(dt);
}

var slowFrames = 0, ratioSteps = [2, 1.5, 1.25, 1];
function adapt(dt) {
  if (!dropDone || dt <= 0 || dt >= .05 && document.hidden) return;
  slowFrames = dt > .03 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
  if (slowFrames > 24) {
    var cur = renderer.getPixelRatio(), next = ratioSteps.filter(function (r) { return r < cur - .01; })[0];
    if (next) { renderer.setPixelRatio(next); size(); }
    slowFrames = 0;
  }
}
start();
