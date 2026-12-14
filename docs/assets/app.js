/* DC-SAM project site: the four-style gallery, the SAM and CORAL toys, the run ledger.
   No dependencies. Run data comes from assets/runs.js (scripts/build_site_data.py). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NS = "http://www.w3.org/2000/svg";
  var root = document.documentElement;
  var minus = function (v, d) { var s = v.toFixed(d); return s.charAt(0) === "-" ? "−" + s.slice(1) : s; };

  /* ---------------- theme ---------------- */
  var themeBtn = $("#theme");
  function isDark() {
    var t = root.getAttribute("data-theme");
    return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function syncThemeLabel() { themeBtn.setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme"); }
  themeBtn.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("dcsam-theme", next);
    syncThemeLabel(); drawAll();
  });
  syncThemeLabel();

  function css(v) { return getComputedStyle(root).getPropertyValue(v).trim(); }
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls || "", "text-anchor": anchor || "start" }, parent);
    t.textContent = str; return t;
  }

  /* ---------------- the gallery: one scene, four styles ---------------- */
  // House, tree and sun in a 200 x 160 box. PACS has a "house" class.
  var G = {
    sun: '<circle cx="38" cy="34" r="13"/>',
    ground: '<path d="M0 118 Q60 108 120 115 T200 111 V160 H0 Z"/>',
    chimney: '<rect x="122" y="40" width="11" height="24"/>',
    roof: '<polygon points="52,74 100,36 148,74"/>',
    wall: '<rect x="60" y="72" width="80" height="52"/>',
    door: '<rect x="92" y="96" width="17" height="28"/>',
    wins: '<rect x="69" y="84" width="15" height="15"/><rect x="116" y="84" width="15" height="15"/>',
    trunk: '<rect x="164" y="96" width="6" height="26"/>',
    crown: '<circle cx="167" cy="84" r="17"/>'
  };
  function grp(attrs, inner) { return "<g " + attrs + ">" + inner + "</g>"; }
  var SCENES = {
    photo: function () {
      return '<defs>' +
        '<linearGradient id="ph-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb4e2"/><stop offset="1" stop-color="#e6f0f8"/></linearGradient>' +
        '<linearGradient id="ph-gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7aa653"/><stop offset="1" stop-color="#3b6329"/></linearGradient>' +
        '<linearGradient id="ph-wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e8d8bd"/><stop offset="1" stop-color="#b79c78"/></linearGradient>' +
        '<linearGradient id="ph-roof" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#93493a"/><stop offset="1" stop-color="#55261d"/></linearGradient>' +
        '<linearGradient id="ph-win" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9c4dc"/><stop offset=".5" stop-color="#4a6782"/><stop offset="1" stop-color="#2b3d50"/></linearGradient>' +
        '<radialGradient id="ph-sun"><stop offset="0" stop-color="#fffbe8"/><stop offset=".55" stop-color="#ffe9a3"/><stop offset="1" stop-color="#ffe9a3" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="ph-crown" cx=".35" cy=".3"><stop offset="0" stop-color="#7cb257"/><stop offset="1" stop-color="#2f5522"/></radialGradient>' +
        '</defs>' +
        '<rect width="200" height="160" fill="url(#ph-sky)"/>' +
        '<circle cx="38" cy="34" r="26" fill="url(#ph-sun)"/>' +
        grp('fill="url(#ph-gr)"', G.ground) +
        '<ellipse cx="104" cy="125" rx="52" ry="4" fill="#1d2a14" opacity=".35"/>' +
        grp('fill="#6d3a2e"', G.chimney) + grp('fill="url(#ph-wall)"', G.wall) + grp('fill="url(#ph-roof)"', G.roof) +
        '<rect x="60" y="72" width="80" height="5" fill="#000" opacity=".18"/>' +
        grp('fill="#4b2c20"', G.door) + '<circle cx="105" cy="111" r="1.2" fill="#d8b26a"/>' +
        grp('fill="url(#ph-win)" stroke="#f3ece0" stroke-width="1.6"', G.wins) +
        grp('fill="#4a3424"', G.trunk) + grp('fill="url(#ph-crown)"', G.crown);
    },
    art: function () {
      return '<defs>' +
        '<filter id="ar-paint" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>' +
        '<filter id="ar-grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .16  0 0 0 0 .08  0 0 0 .55 0"/></filter>' +
        '</defs>' +
        '<g filter="url(#ar-paint)">' +
        '<rect width="200" height="160" fill="#e2ac58"/>' +
        '<g fill="none" stroke-linecap="round" stroke-width="5"><path d="M-4 22 Q40 8 80 22 T170 18" stroke="#f0cf86"/><path d="M10 56 Q60 42 110 56 T210 50" stroke="#cf8a45"/><path d="M60 10 Q110 0 150 14 T214 30" stroke="#f3d996" stroke-width="4"/></g>' +
        grp('fill="#f6d260" stroke="#e59a37" stroke-width="3"', G.sun) +
        grp('fill="#68763a"', G.ground) + '<path d="M0 132 Q70 124 200 130" fill="none" stroke="#8a9a4c" stroke-width="5"/>' +
        grp('fill="#7e3d2b"', G.chimney) + grp('fill="#d79b5c"', G.wall) + grp('fill="#9b3527"', G.roof) +
        '<path d="M58 72 L100 40 L142 72" fill="none" stroke="#c9563c" stroke-width="3"/>' +
        grp('fill="#4c2416"', G.door) + grp('fill="#2c3b5e"', G.wins) +
        grp('fill="#4b2d1c"', G.trunk) + grp('fill="#3d5a28"', G.crown) +
        '<path d="M156 80 q8 -8 18 -2 M158 92 q9 -6 18 0" fill="none" stroke="#6d8a3c" stroke-width="3" stroke-linecap="round"/>' +
        '</g>' +
        '<rect width="200" height="160" filter="url(#ar-grain)" opacity=".55"/>';
    },
    cartoon: function () {
      var k = 'stroke="#1e1a22" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
      return '<rect width="200" height="160" fill="#8ed8ff"/>' +
        '<g stroke="#1e1a22" stroke-width="3" stroke-linecap="round"><path d="M38 12v-6M38 62v-6M12 34H6M70 34h-6M20 16l-4-4M56 16l4-4M20 52l-4 4M56 52l4 4"/></g>' +
        grp('fill="#ffd23f" ' + k, G.sun) +
        '<path d="M120 30 q4 -10 14 -6 q6 -8 14 0 q10 0 8 9 H118 q-6 -2 2 -3z" fill="#fff" ' + k + '/>' +
        grp('fill="#6fd356" ' + k, G.ground) +
        grp('fill="#ff8a3d" ' + k, G.chimney) + grp('fill="#ffd862" ' + k, G.wall) + grp('fill="#ff5a4f" ' + k, G.roof) +
        grp('fill="#7c55f0" ' + k, G.door) + grp('fill="#c8f0ff" ' + k, G.wins) +
        '<path d="M76.5 84v15M69 91.5h15M123.5 84v15M116 91.5h15" stroke="#1e1a22" stroke-width="2"/>' +
        grp('fill="#9a5b2c" ' + k, G.trunk) + grp('fill="#33c26a" ' + k, G.crown) +
        '<path d="M160 80 q4 -4 8 0" fill="none" stroke="#1e1a22" stroke-width="2" stroke-linecap="round"/>';
    },
    sketch: function () {
      var lines = '<g fill="none" stroke="#3b3838" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">' +
        G.sun + '<path d="M38 14v-6M38 54v6M18 34h-6M58 34h6M24 20l-4-4M52 20l4-4"/>' +
        '<path d="M2 117 Q60 108 120 115 T198 111"/><path d="M8 132 q10 -2 20 0 M40 140 q12 -3 22 0 M150 136 q10 -2 18 0"/>' +
        G.chimney + G.roof + G.wall + G.door + G.wins + G.trunk +
        '<path d="M151 90 q-5 -12 7 -17 q5 -11 17 -5 q11 1 8 13 q5 10 -7 13 q-8 6 -17 1 q-10 1 -8 -5z"/><path d="M60 124 H140"/></g>';
      return '<defs>' +
        '<filter id="sk-rough"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6"/></filter>' +
        '<pattern id="sk-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="5" stroke="#4a4646" stroke-width=".7"/></pattern>' +
        '<pattern id="sk-hatch2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="4" stroke="#4a4646" stroke-width=".6"/></pattern>' +
        '</defs>' +
        '<rect width="200" height="160" fill="#fbfaf5"/>' +
        '<g filter="url(#sk-rough)">' +
        grp('fill="url(#sk-hatch)" opacity=".75"', G.roof) +
        grp('fill="url(#sk-hatch2)" opacity=".6"', G.door + G.wins) +
        '<path d="M160 96 q8 4 18 -3 q6 -6 3 -12 q-6 6 -12 6z" fill="url(#sk-hatch2)" opacity=".6"/>' +
        lines +
        '<g transform="translate(.8 .6)" opacity=".45">' + lines + '</g>' +
        '</g>';
    }
  };
  var ENVS = [["art", "Art painting", "art paintings"], ["cartoon", "Cartoon", "cartoons"],
              ["photo", "Photo", "photos"], ["sketch", "Sketch", "sketches"]];
  $$(".frame .canvas").forEach(function (c) {
    var s = c.getAttribute("data-style");
    c.innerHTML = '<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + SCENES[s]() + "</svg>";
  });

  var frames = $$(".frame");
  function holdOut(env, push) {
    frames.forEach(function (f) {
      var on = +f.getAttribute("data-env") === env;
      f.setAttribute("aria-pressed", String(on));
      $(".role", f).textContent = on ? "held out" : "train";
    });
    var train = ENVS.filter(function (_, i) { return i !== env; }).map(function (e) { return e[2]; });
    $("#heldtext").textContent = "Training sees " + train[0] + ", " + train[1] + " and " + train[2] + ". " +
      ENVS[env][2].charAt(0).toUpperCase() + ENVS[env][2].slice(1) + " are held out until the test.";
    $("#envnum").textContent = env;
    if (push) {
      var p = new URLSearchParams(location.search);
      if (env === 3) p.delete("test"); else p.set("test", ENVS[env][0]);
      var q = p.toString();
      history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    }
  }
  frames.forEach(function (f) {
    f.addEventListener("click", function () { holdOut(+f.getAttribute("data-env"), true); });
  });
  var startEnv = ENVS.map(function (e) { return e[0]; }).indexOf(new URLSearchParams(location.search).get("test"));
  holdOut(startEnv >= 0 ? startEnv : 3, false);

  /* ---------------- SAM toy ---------------- */
  // A narrow deep valley at w = -1 and a wide shallow one near w = 1.1, on a gentle bowl.
  function f(w) { return -1.0 * Math.exp(-Math.pow((w + 1.0) / 0.12, 2)) - 0.75 * Math.exp(-Math.pow((w - 1.1) / 0.75, 2)) + 0.06 * (w - 0.5) * (w - 0.5); }
  function grad(w) { var h = 1e-4; return (f(w + h) - f(w - h)) / (2 * h); }
  function worst(w, rho) { var m = -Infinity; for (var i = 0; i <= 40; i++) m = Math.max(m, f(w - rho + 2 * rho * i / 40)); return m; }
  function argmin(a, b) { var best = a, bv = Infinity; for (var w = a; w <= b; w += 0.001) { var v = f(w); if (v < bv) { bv = v; best = w; } } return best; }
  var NARROW = argmin(-1.3, -0.7), WIDE = argmin(0.4, 1.8);
  var rhoIn = $("#rho"), wIn = $("#wpos"), sam = { rho: +rhoIn.value, w: +wIn.value };

  function drawSam() {
    var host = $("#samplot"); host.innerHTML = "";
    var W = Math.max(300, host.clientWidth), H = Math.round(Math.min(340, Math.max(250, W * 0.58)));
    var L = 40, R = 12, T = 12, B = 28, X0 = -2, X1 = 2.6, Y0 = -1.05, Y1 = 0.45;
    var x = function (v) { return L + (W - L - R) * (v - X0) / (X1 - X0); };
    var y = function (v) { return T + (H - T - B) * (Y1 - v) / (Y1 - Y0); };
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img",
      "aria-label": "Toy loss curve with a narrow valley and a wide valley, and SAM's worst-loss-within-rho curve. The readout below gives the values." }, host);
    var g = el("g", { "class": "grid" }, svg);
    [-1, -0.5, 0].forEach(function (v) { el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v) }, g); text(svg, L - 8, y(v) + 4, minus(v, 1), "tick", "end"); });
    [-2, -1, 0, 1, 2].forEach(function (v) { text(svg, x(v), H - 8, minus(v, 0), "tick", "middle"); });
    text(svg, W - R, H - 8, "w", "tick", "end");
    var ptsF = [], ptsW = [];
    for (var i = 0; i <= 300; i++) {
      var v = X0 + (X1 - X0) * i / 300;
      ptsF.push(x(v) + "," + y(f(v)));
      ptsW.push(x(v) + "," + y(Math.min(Y1 + 0.2, worst(v, sam.rho))));
    }
    var violet = css("--violet"), ink = css("--ink"), panel = css("--panel");
    if (sam.rho > 0) {
      el("polygon", { points: ptsW.concat(ptsF.slice().reverse()).join(" "), fill: violet, opacity: 0.13 }, svg);
      el("polyline", { points: ptsW.join(" "), fill: "none", stroke: violet, "stroke-width": 2, "stroke-linejoin": "round" }, svg);
    }
    el("polyline", { points: ptsF.join(" "), fill: "none", stroke: ink, "stroke-width": 2, "stroke-linejoin": "round" }, svg);
    text(svg, x(NARROW), y(f(NARROW)) + 18, "narrow valley", "lab-2", "middle");
    text(svg, x(WIDE), y(f(WIDE)) + 18, "wide valley", "lab-2", "middle");

    // the two-step inspector at w
    var w = sam.w, g0 = grad(w), e = sam.rho * (g0 >= 0 ? 1 : -1), g1 = grad(w + e);
    var px = x(w), py = y(f(w)), qx = x(w + e), qy = y(f(w + e));
    if (sam.rho > 0) el("line", { x1: px, y1: py, x2: qx, y2: qy, stroke: violet, "stroke-width": 1.5, "stroke-dasharray": "4 3" }, svg);
    function arrow(dir, mag, yy, color) {
      if (Math.abs(mag) < 0.02) return;                       // no step: the readout says so
      var len = Math.max(18, Math.min(70, Math.abs(mag) * 45));
      var x2 = Math.max(L + 30, Math.min(W - R - 30, px + dir * len));
      el("line", { x1: px, y1: yy, x2: x2, y2: yy, stroke: color, "stroke-width": 2 }, svg);
      el("path", { d: "M" + x2 + "," + yy + "l" + (-dir * 7) + ",-4.5v9z", fill: color }, svg);

    }
    arrow(-Math.sign(g0), g0, py - 34, css("--ink-2"));
    if (sam.rho > 0) arrow(-Math.sign(g1), g1, py - 20, violet);
    if (sam.rho > 0) el("circle", { cx: qx, cy: qy, r: 5.5, fill: panel, stroke: violet, "stroke-width": 2.2 }, svg);
    el("circle", { cx: px, cy: py, r: 6, fill: ink, stroke: panel, "stroke-width": 2 }, svg);

    // drag to move w
    var hit = el("rect", { x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent", style: "cursor: ew-resize" }, svg);
    function setFrom(ev) {
      var r = svg.getBoundingClientRect(), mx = (ev.clientX - r.left) * W / r.width;
      var v = X0 + (mx - L) / (W - L - R) * (X1 - X0);
      v = Math.max(+wIn.min, Math.min(+wIn.max, Math.round(v / 0.05) * 0.05));
      wIn.value = v; sam.w = v; updateSam();
    }
    hit.addEventListener("pointerdown", function (ev) { hit.setPointerCapture(ev.pointerId); setFrom(ev); });
    hit.addEventListener("pointermove", function (ev) { if (hit.hasPointerCapture(ev.pointerId)) setFrom(ev); });
  }

  function word(v) { return Math.abs(v) < 0.02 ? "stay put" : v < 0 ? "push right" : "push left"; }
  function updateSam() {
    $("#rhoout").textContent = sam.rho.toFixed(2);
    $("#wout").textContent = minus(sam.w, 2);
    $("#s-narrow").textContent = minus(f(NARROW), 2);
    $("#s-wide").textContent = minus(f(WIDE), 2);
    var wn = worst(NARROW, sam.rho), ww = worst(WIDE, sam.rho);
    $("#s-narrow-s").textContent = "worst within ρ: " + minus(wn, 2);
    $("#s-wide-s").textContent = "worst within ρ: " + minus(ww, 2);
    var g0 = grad(sam.w), e = sam.rho * (g0 >= 0 ? 1 : -1), g1 = grad(sam.w + e);
    var s = "Plain gradient descent would " + word(g0) + ". ";
    if (sam.rho === 0) s += "With ρ = 0, SAM is the same as plain descent.";
    else {
      s += "SAM looks at w + e = " + minus(sam.w + e, 2) + " and would " + word(g1) + ".";
      if (word(g0) !== word(g1)) s += " They disagree: within ρ there is a steep wall.";
    }
    s += " By loss alone the narrow valley wins; by the worst loss within ρ, the " + (wn <= ww ? "narrow" : "wide") + " valley wins.";
    $("#s-step").textContent = s;
    drawSam();
  }
  rhoIn.addEventListener("input", function () { sam.rho = +rhoIn.value; updateSam(); });
  wIn.addEventListener("input", function () { sam.w = +wIn.value; updateSam(); });

  /* ---------------- CORAL toy ---------------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rand = rng(20240527);
  function normal() { var u = 1 - rand(), v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  var DOM = [
    { name: "Art painting", color: "--art", shape: "circle", mu: [-1.3, 0.9], A: [[0.85, 0.35], [0.0, 0.38]] },
    { name: "Cartoon", color: "--cartoon", shape: "square", mu: [1.3, 1.0], A: [[0.35, 0.0], [0.25, 0.9]] },
    { name: "Photo", color: "--photo", shape: "triangle", mu: [0.2, -1.2], A: [[0.6, -0.3], [0.0, 0.55]] }
  ];
  var SHARED = { mu: [0.07, 0.23], A: [[0.6, 0.02], [0.08, 0.6]] };
  DOM.forEach(function (d) { d.z = []; for (var i = 0; i < 40; i++) d.z.push([normal(), normal()]); });
  var alignIn = $("#align");

  function featurize(d, t) {
    var mu = [d.mu[0] + t * (SHARED.mu[0] - d.mu[0]), d.mu[1] + t * (SHARED.mu[1] - d.mu[1])];
    var A = [[0, 0], [0, 0]];
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) A[i][j] = d.A[i][j] + t * (SHARED.A[i][j] - d.A[i][j]);
    return d.z.map(function (z) { return [mu[0] + A[0][0] * z[0] + A[0][1] * z[1], mu[1] + A[1][0] * z[0] + A[1][1] * z[1]]; });
  }
  function stats(P) {                     // mean and sample covariance (n - 1), as in AbstractMMD.mmd
    var n = P.length, m = [0, 0];
    P.forEach(function (p) { m[0] += p[0] / n; m[1] += p[1] / n; });
    var c = [[0, 0], [0, 0]];
    P.forEach(function (p) { var a = p[0] - m[0], b = p[1] - m[1]; c[0][0] += a * a; c[0][1] += a * b; c[1][1] += b * b; });
    c[0][0] /= n - 1; c[0][1] /= n - 1; c[1][1] /= n - 1; c[1][0] = c[0][1];
    return { m: m, c: c };
  }
  function coral(s, u) {                  // mean((mean_x - mean_y)^2) + mean((cov_x - cov_y)^2)
    var md = (Math.pow(s.m[0] - u.m[0], 2) + Math.pow(s.m[1] - u.m[1], 2)) / 2, cd = 0;
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) cd += Math.pow(s.c[i][j] - u.c[i][j], 2) / 4;
    return md + cd;
  }
  function penalty(t) {
    var S = DOM.map(function (d) { return stats(featurize(d, t)); });
    return (coral(S[0], S[1]) + coral(S[0], S[2]) + coral(S[1], S[2])) / 3;
  }
  var P0 = penalty(0);

  function drawCoral() {
    var host = $("#coralplot"); host.innerHTML = "";
    var t = +alignIn.value / 100;
    var W = Math.max(280, host.clientWidth), X0 = -3.4, X1 = 3.2, Y0 = -2.6, Y1 = 2.8;
    var H = Math.round(Math.min(420, W * (Y1 - Y0) / (X1 - X0)));
    var pad = 8, sx = (W - 2 * pad) / (X1 - X0), sy = (H - 2 * pad) / (Y1 - Y0);
    var x = function (v) { return pad + (v - X0) * sx; }, y = function (v) { return pad + (Y1 - v) * sy; };
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img",
      "aria-label": "Three clouds of toy features, one per training domain, with covariance ellipses. The CORAL penalty readout gives how far apart they are." }, host);
    var g = el("g", { "class": "grid" }, svg);
    [-2, -1, 0, 1, 2].forEach(function (v) { el("line", { x1: x(v), x2: x(v), y1: pad, y2: H - pad }, g); el("line", { x1: pad, x2: W - pad, y1: y(v), y2: y(v) }, g); });
    var panel = css("--panel");
    DOM.forEach(function (d) {
      var P = featurize(d, t), s = stats(P), col = css(d.color);
      var a = s.c[0][0], b = s.c[0][1], c = s.c[1][1], h = Math.sqrt(Math.pow((a - c) / 2, 2) + b * b);
      var l1 = (a + c) / 2 + h, l2 = (a + c) / 2 - h, th = 0.5 * Math.atan2(2 * b, a - c), ring = [];
      for (var k = 0; k <= 64; k++) {
        var u = 2 * Math.PI * k / 64, ex = 2 * Math.sqrt(l1) * Math.cos(u), ey = 2 * Math.sqrt(Math.max(l2, 0)) * Math.sin(u);
        ring.push(x(s.m[0] + ex * Math.cos(th) - ey * Math.sin(th)) + "," + y(s.m[1] + ex * Math.sin(th) + ey * Math.cos(th)));
      }
      el("polygon", { points: ring.join(" "), fill: col, "fill-opacity": 0.08, stroke: col, "stroke-width": 2 }, svg);
      P.forEach(function (p) {
        var cx = x(p[0]), cy = y(p[1]), attrs = { fill: col, stroke: panel, "stroke-width": 1 };
        if (d.shape === "circle") { attrs.cx = cx; attrs.cy = cy; attrs.r = 4; el("circle", attrs, svg); }
        else if (d.shape === "square") { attrs.x = cx - 3.6; attrs.y = cy - 3.6; attrs.width = 7.2; attrs.height = 7.2; el("rect", attrs, svg); }
        else { attrs.points = cx + "," + (cy - 5) + " " + (cx + 4.6) + "," + (cy + 3.6) + " " + (cx - 4.6) + "," + (cy + 3.6); el("polygon", attrs, svg); }
      });
    });
  }
  function updateCoral() {
    var t = +alignIn.value / 100, p = penalty(t);
    $("#alignout").textContent = alignIn.value + "%";
    $("#c-pen").textContent = p.toFixed(3);
    $("#c-pen-s").textContent = t === 0 ? "mean over the 3 pairs of domains" : "mean over the 3 pairs; " + P0.toFixed(3) + " before any pull";
    drawCoral();
  }
  alignIn.addEventListener("input", updateCoral);

  /* ---------------- run ledger ---------------- */
  var R = window.DCSAM_RUNS, LABEL = { DCSAM: "DC-SAM" };
  function meanStd(v) {
    var n = v.length, m = v.reduce(function (a, b) { return a + b; }, 0) / n;
    if (n < 2) return m.toFixed(1);
    var sd = Math.sqrt(v.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / (n - 1));
    return m.toFixed(1) + " ± " + sd.toFixed(1);
  }
  function drawLedger() {
    var host = $("#ledger"), done = 0, total = 0, html = "";
    Object.keys(R.datasets).forEach(function (ds) {
      var envs = R.datasets[ds];
      html += '<div class="lg"><h3>' + ds + '</h3><table><caption class="sr">' + ds + ": one cell per run, by method, held-out domain and seed</caption><thead><tr><th class=\"alg\" scope=\"col\"><span class=\"sr\">Method</span></th>";
      envs.forEach(function (e) { html += '<th class="env" scope="colgroup" colspan="' + R.seeds.length + '"><span class="full">' + e + '</span><abbr class="short" title="' + e + '">' + e.charAt(0) + "</abbr></th>"; });
      html += '<th class="avg" scope="col">Avg</th></tr><tr class="seeds"><th class="sub" scope="row">seed</th>';
      envs.forEach(function () { R.seeds.forEach(function (s) { html += "<th scope=\"col\">" + s + "</th>"; }); });
      html += "<td></td></tr></thead><tbody>";
      R.algorithms.forEach(function (a) {
        var name = LABEL[a] || a, perSeed = {};
        html += "<tr" + (a === "DCSAM" ? ' class="dc"' : "") + '><th class="alg" scope="row" translate="no">' + name + "</th>";
        envs.forEach(function (e, ei) {
          R.seeds.forEach(function (s) {
            total++;
            var run = R.runs[ds + "/" + a + "_te" + ei + "_trial" + s], what = ds + ", " + name + ", " + e + " held out, seed " + s;
            if (run) {
              done++; (perSeed[s] = perSeed[s] || []).push(run.acc);
              html += '<td class="done" title="' + what + ": " + run.acc.toFixed(1) + '% at the selected checkpoint">' + run.acc.toFixed(1) + "</td>";
            } else {
              html += '<td class="pending" title="' + what + ': not run yet"><span class="sr">not run yet</span></td>';
            }
          });
        });
        var full = Object.keys(perSeed).filter(function (s) { return perSeed[s].length === envs.length; })
          .map(function (s) { return perSeed[s].reduce(function (x, y) { return x + y; }, 0) / envs.length; });
        html += '<td class="mean">' + (full.length ? meanStd(full) : "–") + "</td></tr>";
      });
      html += "</tbody></table></div>";
    });
    host.innerHTML = html;
    $("#runstatus").innerHTML = "<b>" + done + " of " + total + "</b> runs have committed logs." +
      (done === 0 ? " The scripts and tests are in place; the sweep itself hasn’t run." : " Numbers are test-domain accuracy (%).");
  }

  /* ---------------- copy buttons ---------------- */
  $$(".copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var code = b.parentNode.querySelector("pre").innerText;
      navigator.clipboard.writeText(code).then(function () {
        b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500);
      }, function () { b.textContent = "Select and copy"; });
    });
  });

  function drawAll() { updateSam(); updateCoral(); }
  var rz, lastW = window.innerWidth;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth; clearTimeout(rz); rz = setTimeout(drawAll, 120);
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { syncThemeLabel(); drawAll(); });
  drawLedger(); drawAll();
})();
