// DC-SAM project site. Every accuracy comes from runs.js, which
// scripts/build_site_data.py writes from the committed logs.
import { parade } from "./parade.js?v=24";

const R = window.DCSAM_RUNS, $ = (id) => document.getElementById(id), root = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)");
const ALGS = ["ERM", "SAM", "CORAL", "DCSAM"], NAME = { ERM: "ERM", SAM: "SAM", CORAL: "CORAL", DCSAM: "DC-SAM" };

/* ---------- numbers ---------- */
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sd = (a) => Math.sqrt(a.reduce((s, v) => s + (v - mean(a)) ** 2, 0) / (a.length - 1));
// te < 0 is the average over the four hidden styles, taken within each seed first
const tries = (set, alg, te) => R.seeds.map((s) => (te < 0 ? mean(R.datasets[set].map((_, d) => R.runs[`${set}/${alg}_te${d}_trial${s}`].acc)) : R.runs[`${set}/${alg}_te${te}_trial${s}`].acc));
const pct = (v) => v.toFixed(1);

/* ---------- the parade ---------- */
let P = null, art = null, tiny = null;
try { P = parade($("parade")); art = P.stickers(); tiny = P.stickers(84, 0.62, 0.075); } catch (e) { root.classList.add("no-3d"); console.error(e); }

const seams = [0.25, 0.5, 0.75], names = document.querySelectorAll(".names li");
function place() {
  const c = $("parade"), W = c.clientWidth, H = c.clientHeight, { slant, strip } = P.edge(), y = H * strip;
  [...$("seams").children].forEach((b, i) => { b.style.left = `${seams[i] * W + y * 0.5 * slant}px`; b.style.bottom = `${y * 0.5}px`; b.setAttribute("aria-valuenow", Math.round(seams[i] * 100)); });
  names.forEach((li, i) => { const a = i ? seams[i - 1] : 0, b = i < 3 ? seams[i] : 1; li.style.left = `${((a + b) / 2) * 100}%`; li.hidden = b - a < (W < 900 ? 0.17 : 0.09); });
  P.seams(seams);
}
const move = (i, v) => { const lo = (i ? seams[i - 1] : 0) + 0.04, hi = (i < 2 ? seams[i + 1] : 1) - 0.04; seams[i] = Math.min(hi, Math.max(lo, v)); place(); };
if (P) {
  seams.forEach((_, i) => {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "slider"); b.setAttribute("aria-label", `Edge between ${names[i].textContent} and ${names[i + 1].textContent}`); b.setAttribute("aria-valuemin", 0); b.setAttribute("aria-valuemax", 100);
    b.addEventListener("pointerdown", (e) => { b.setPointerCapture(e.pointerId); b.dataset.drag = 1; });
    b.addEventListener("pointermove", (e) => { if (b.dataset.drag) { const c = $("parade"), { slant, strip } = P.edge(); move(i, (e.clientX - c.getBoundingClientRect().left - c.clientHeight * strip * 0.5 * slant) / c.clientWidth); } });
    for (const ev of ["pointerup", "pointercancel"]) b.addEventListener(ev, () => delete b.dataset.drag);
    b.addEventListener("keydown", (e) => { const d = { ArrowLeft: -0.02, ArrowRight: 0.02 }[e.key]; if (d) { e.preventDefault(); move(i, seams[i] + d); } });
    $("seams").append(b);
  });
  $("parade").addEventListener("click", (e) => P.hop(e)); addEventListener("resize", place);
}

/* ---------- day and night ---------- */
function backdrops() { if (P) { P.backdrop($("swirl"), 1, -1); P.backdrop($("pencil"), 3, 0.1); P.backdrop($("meadow"), 0, 0.5); } }
function theme(t, save) {
  root.dataset.theme = t; const dark = t === "dark"; if (save) try { localStorage.setItem("dcsam-theme", t); } catch (e) { /* private mode */ }
  $("theme").setAttribute("aria-label", dark ? "Switch to day" : "Switch to night"); document.querySelector('meta[name="theme-color"]').content = dark ? "#33062a" : "#d4146f";
  if (P) { P.night(dark); art = P.stickers(); tiny = P.stickers(84, 0.62, 0.075); backdrops(); } all();
}
$("theme").addEventListener("click", () => theme(root.dataset.theme === "dark" ? "light" : "dark", true));

/* ---------- sticker sheets ---------- */
function choices(box, labels, pick) {
  box.replaceChildren(); const choose = (i) => { [...box.children].forEach((b, j) => { b.setAttribute("aria-checked", String(i === j)); b.tabIndex = i === j ? 0 : -1; }); pick(i); };
  labels.forEach((text, i) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.setAttribute("role", "radio"); b.addEventListener("click", () => choose(i));
    b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = (i + d + labels.length) % labels.length; choose(n); box.children[n].focus(); } }); box.append(b);
  }); return choose;
}
const KINDS = ["horse", "elephant", "giraffe", "dog"], rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const turn = [...Array(100).keys()].sort((a, b) => rnd(a) - rnd(b)), rank = []; turn.forEach((cell, i) => (rank[cell] = i)); // which stickers light up first
let set = "PACS", te = 3; const lit = {}, sheets = {};
for (const a of ALGS) {
  const el = document.createElement("article"); el.innerHTML = `<canvas width="640" height="640" aria-hidden="true"></canvas><h3>${NAME[a]}</h3><p class="big"><b></b>%</p><p class="runs"></p>`; $("sheets").append(el); sheets[a] = el; lit[a] = 0;
}
const styleOf = (cell) => (set === "VLCS" ? 0 : te < 0 ? [1, 2, 0, 3][cell % 4] : [1, 2, 0, 3][te]); // PACS order: art, cartoon, photo, sketch
function sheet(a) {
  const c = sheets[a].querySelector("canvas"), g = c.getContext("2d"), s = c.width / 10, dark = root.dataset.theme === "dark"; g.clearRect(0, 0, c.width, c.height);
  for (let i = 0; i < 100; i++) {
    const on = rank[i] < lit[a], x = (i % 10) * s, y = Math.floor(i / 10) * s, pop = Math.min(1, Math.max(0, lit[a] - rank[i])); g.save(); g.translate(x + s / 2, y + s / 2);
    if (on) { g.rotate((rnd(i + 200) - 0.5) * 0.3); g.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop); g.fillStyle = (dark ? ["#3c5a78", "#f0c244", "#5fe6d4", "#1b2622"] : ["#9fd3f2", "#ffd35c", "#8ff0e2", "#fff"])[styleOf(i)]; g.beginPath(); g.arc(0, 0, s * 0.47, 0, 7); g.fill(); if (styleOf(i) === 3) { g.lineWidth = 2; g.strokeStyle = dark ? "#f0f4ea88" : "#170a1c66"; g.stroke(); } if (tiny) g.drawImage(tiny[set === "VLCS" ? "dog" : KINDS[Math.floor(rnd(i + 50) * 4)]][styleOf(i)], -s * 0.49, -s * 0.49, s * 0.98, s * 0.98); }
    else { g.fillStyle = dark ? "#ffffff1c" : "#170a1c1c"; g.beginPath(); g.arc(0, 0, s * 0.34, 0, 7); g.fill(); }
    g.restore();
  }
}
let job = 0;
function results() {
  const goal = {}, label = te < 0 ? "average" : R.datasets[set][te]; let top = ALGS[0];
  for (const a of ALGS) { const v = tries(set, a, te), el = sheets[a]; goal[a] = mean(v); if (goal[a] > goal[top]) top = a; el.querySelector("b").textContent = pct(mean(v)); el.querySelector(".runs").textContent = `Three tries: ${v.map(pct).join(", ")}`; }
  for (const a of ALGS) sheets[a].classList.toggle("top", a === top);
  $("note").textContent = te < 0 ? `${NAME[top]} has the best average on ${set}. With three tries each, its lead over DC-SAM is about the size of the spread between tries.` : set === "PACS" ? `${NAME[top]} did best when the ${["paintings", "cartoons", "photos", "sketches"][te]} were hidden.` : `${NAME[top]} did best when the ${label} photos were hidden.`;
  cancelAnimationFrame(job); const from = { ...lit }, t0 = performance.now(); const run = (now) => { const t = still.matches ? 1 : Math.min(1, (now - t0) / 900), k = 1 - (1 - t) ** 3; for (const a of ALGS) { lit[a] = from[a] + (Math.round(goal[a]) - from[a]) * k; sheet(a); } if (t < 1) job = requestAnimationFrame(run); }; job = requestAnimationFrame(run);
}
function hides(start) { choices($("hides"), [...R.datasets[set], "Average of all four"], (i) => { te = i < 4 ? i : -1; results(); })(start); }

/* ---------- SAM: two valleys ---------- */
const fitCanvas = (c) => { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; };
const A = 0.25, B = 0.69, land = (x) => 1 - 0.92 * Math.exp(-(((x - A) / 0.058) ** 2)) - 0.92 * Math.exp(-(((x - B) / 0.17) ** 2)) + 0.05 * Math.sin(x * 9);
let clock = 0;
function valley() {
  const [g, w, h] = fitCanvas($("valley")), dark = root.dataset.theme === "dark", Y = (v) => h * (0.9 - v * 0.6), rho = (Number($("nudge").value) / 100) * 0.085, ink = "#170a1c";
  g.fillStyle = dark ? "#2a1140" : "#ffd9a0"; g.fillRect(0, 0, w, h); g.fillStyle = dark ? "#ffe9b3" : "#ff8a3c"; g.beginPath(); g.arc(w * 0.46, h * 0.24, h * 0.12, 0, 7); g.fill();
  g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= 1.001; x += 0.005) g.lineTo(x * w, Y(land(x))); g.lineTo(w, h); g.closePath(); g.fillStyle = dark ? "#0f6b5c" : "#13a07f"; g.fill(); g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = ink; g.stroke();
  const s = still.matches ? 1 : Math.sin(clock * 3.2), r = h * 0.062;
  for (const [c, fill] of [[A, "#ff3d7f"], [B, "#ffd21f"]]) {
    const low = land(c), hi = Math.max(land(c - rho), land(c + rho)), x = c + rho * s, dx = 0.002, m = ((Y(land(x + dx)) - Y(land(x - dx))) / (2 * dx * w)), n = Math.hypot(m, 1), px = x * w + (m / n) * r, py = Y(land(x)) - (1 / n) * r;
    g.setLineDash([7, 7]); g.lineWidth = 3; g.beginPath(); g.moveTo(c * w - w * 0.1, Y(hi)); g.lineTo(c * w + w * 0.1, Y(hi)); g.stroke(); g.setLineDash([]); g.save(); g.translate(px, py); g.rotate((x * w) / r); g.fillStyle = fill; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, r, -0.5, 0.5); g.lineTo(0, 0); g.fill(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.restore();
    g.fillStyle = dark ? "#fff3d6" : ink; g.font = `700 ${Math.max(16, h * 0.07)}px "Albert Sans"`; g.textAlign = "center"; g.fillText(`climbs ${Math.round((hi - low) * 100)}`, c * w, h * 0.2);
  }
}

/* ---------- CORAL: three herds ---------- */
const HERDS = [{ c: [0.2, 0.34], s: [0.1, 0.19], r: 0.5, k: 0 }, { c: [0.52, 0.72], s: [0.2, 0.08], r: -0.1, k: 1 }, { c: [0.82, 0.32], s: [0.07, 0.17], r: -0.7, k: 2 }], N = 11;
const spot = HERDS.map((_, h) => { const p = [...Array(N)].map((_, i) => { const a = i * 2.4 + h, q = Math.sqrt((i + 0.5) / N) * 1.45; return [Math.cos(a) * q, Math.sin(a) * q]; }); return p; });
function herds() {
  const [g, w, h] = fitCanvas($("herds")), t = Number($("pull").value) / 100, dark = root.dataset.theme === "dark", goal = { c: [0.5, 0.5], s: [0.17, 0.2], r: 0 }, size = h * 0.2, list = [];
  g.fillStyle = dark ? "#123a3a" : "#c9f2dc"; g.fillRect(0, 0, w, h);
  HERDS.forEach((H, hi) => {
    const m = (a, b) => a + (b - a) * t, cx = m(H.c[0], goal.c[0]) * w, cy = m(H.c[1], goal.c[1]) * h, sx = m(H.s[0], goal.s[0]) * w, sy = m(H.s[1], goal.s[1]) * h, r = m(H.r, 0);
    g.save(); g.translate(cx, cy); g.rotate(r); g.beginPath(); g.ellipse(0, 0, sx * 1.6, sy * 1.6, 0, 0, 7); g.fillStyle = ["#ffb34a", "#2d6be0", "#ff5fa8"][hi] + (dark ? "66" : "55"); g.fill(); g.lineWidth = 4; g.strokeStyle = "#170a1c"; g.stroke(); g.restore();
    spot[hi].forEach(([a, b], i) => { const x = a * sx, y = b * sy, j = still.matches ? 0 : Math.sin(clock * 2 + i + hi * 2) * 2; list.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r) + j, H.k, KINDS[(i + hi) % 4]]); });
  });
  list.sort((a, b) => a[1] - b[1]); if (art) for (const [x, y, k, n] of list) g.drawImage(art[n][k], x - size / 2, y - size * 0.6, size, size);
}

/* ---------- the two switches ---------- */
const AVG = Object.fromEntries(["PACS", "VLCS"].map((s) => [s, Object.fromEntries(ALGS.map((a) => [a, mean(tries(s, a, -1))]))]));
const WORDS = ["first", "second", "third", "last"], SAY = { ERM: "Neither is plain training, called ERM.", SAM: "SAM on its own.", CORAL: "CORAL on its own.", DCSAM: "Both together is DC-SAM, the method I built." };
for (const s of ["PACS", "VLCS"]) { const d = document.createElement("div"); d.innerHTML = `<h3>${s} average <small>(bars start at 70%)</small></h3>` + ALGS.map((a) => `<p data-a="${a}"><span>${NAME[a]}</span><i style="--v:${((AVG[s][a] - 70) / 15) * 100}%"></i><b>${pct(AVG[s][a])}%</b></p>`).join(""); $("bars").append(d); }
function mix() {
  const s = $("sw-sam").getAttribute("aria-pressed") === "true", c = $("sw-coral").getAttribute("aria-pressed") === "true", a = s ? (c ? "DCSAM" : "SAM") : c ? "CORAL" : "ERM", place = (d) => WORDS[ALGS.filter((b) => AVG[d][b] > AVG[d][a]).length], x = place("PACS"), y = place("VLCS");
  $("mixed").textContent = `${SAY[a]} It came ${x === y ? `${x} on both sets` : `${x} on PACS and ${y} on VLCS`}.`; document.querySelectorAll("#bars p").forEach((p) => p.classList.toggle("on", p.dataset.a === a));
}
for (const id of ["sw-sam", "sw-coral"]) $(id).addEventListener("click", (e) => { const b = e.currentTarget; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); mix(); });

$("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("cmd").textContent); $("copy").textContent = "Copied"; setTimeout(() => ($("copy").textContent = "Copy"), 1600); } catch (e) { getSelection().selectAllChildren($("cmd")); } });

/* ---------- start ---------- */
function all() { ALGS.forEach(sheet); valley(); herds(); }
choices($("sets"), ["PACS: four picture styles", "VLCS: four photo collections"], (i) => { set = ["PACS", "VLCS"][i]; hides(i ? 2 : 3); })(0);
mix(); if (P) { P.night(root.dataset.theme === "dark"); P.go(); place(); } theme(root.dataset.theme); document.fonts.ready.then(all); new ResizeObserver(all).observe($("valley"));
for (const [id, f] of [["nudge", valley], ["pull", herds]]) $(id).addEventListener("input", f);
let near = false, prev = 0; const beat = (now) => { if (!near || document.hidden || still.matches) return; clock += Math.min(0.05, (now - prev) / 1000); prev = now; valley(); herds(); requestAnimationFrame(beat); };
const start = () => { prev = performance.now(); requestAnimationFrame(beat); }; new IntersectionObserver(([e]) => { const was = near; near = e.isIntersecting; if (near && !was) start(); }).observe(document.querySelector(".frames")); document.addEventListener("visibilitychange", () => near && !document.hidden && start());
