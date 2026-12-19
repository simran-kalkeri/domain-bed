/* The parade: a horse, an elephant, a giraffe and a dog walk through four worlds
   (photo, art painting, cartoon, sketch) and are redrawn in each one.
   The animals are smooth blends of simple shapes, turned into meshes on load;
   the four styles are four branches of one shader, chosen by where a pixel is. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";

const { sin, cos, abs, min, max, sqrt, floor, PI } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);
const clamp = (v, a, b) => min(b, max(a, v));
const still = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- animals out of blended shapes ---------- */
const cap = (a, b, r1, r2, o = {}) => ({ a, b, r1, r2, slot: 0, k: 0.13, ...o });
const egg = (c, r, o = {}) => ({ c, r, slot: 0, k: 0.13, ...o });
const both = (f) => [f(1), f(-1)];
const PHASE = { "1,1": 0.25, "-1,-1": 0.5, "1,-1": 0.75, "-1,1": 0 }; // a four-beat walk
const leg = (x, z, hip, knee, foot, r, side) => {
  const o = { leg: [x, PHASE[`${x > 0 ? 1 : -1},${side}`]] };
  return [cap([x, hip, z], [knee[0], knee[1], z], r[0], r[1], o), cap([knee[0], knee[1], z], [foot, r[2] + 0.05, z], r[1], r[2], o), egg([foot + 0.03, r[2] * 0.75, z], [r[2] * 1.3, r[2] * 0.85, r[2] * 1.2], { ...o, slot: 1, k: 0.03 })];
};
const ANIMALS = {
  horse: {
    hip: 1.15, eye: [1.4, 2.22, 0.155, 0.045], box: [-1.65, 0, -0.62, 2.0, 2.75, 0.62],
    photo: ["#7d4524", "#24140d", "#e9d9c4"], art: ["#2b2f7c", "#c8622a", "#f6c650"], toon: ["#ff7a2f", "#7a1f4d", "#fff3d6"],
    parts: [cap([-0.72, 1.4, 0], [0.6, 1.38, 0], 0.43, 0.41), cap([0.7, 1.55, 0], [1.2, 2.2, 0], 0.32, 0.2), cap([1.18, 2.28, 0], [1.7, 1.93, 0], 0.2, 0.13, { k: 0.1 }), egg([1.72, 1.9, 0], [0.13, 0.12, 0.12], { slot: 1, k: 0.08 }),
      ...both((s) => cap([1.14, 2.42, 0.1 * s], [1.12, 2.62, 0.12 * s], 0.06, 0.02, { k: 0.04 })), cap([0.5, 1.82, 0], [1.02, 2.46, 0], 0.1, 0.1, { slot: 1, k: 0.03 }), cap([1.02, 2.46, 0], [1.3, 2.5, 0], 0.1, 0.05, { slot: 1, k: 0.03 }),
      cap([-1.1, 1.62, 0], [-1.36, 1.3, 0], 0.07, 0.11, { slot: 1, k: 0.04 }), cap([-1.36, 1.3, 0], [-1.42, 0.7, 0], 0.11, 0.03, { slot: 1, k: 0.04 }),
      ...both((s) => leg(0.58, 0.21 * s, 1.15, [0.6, 0.62], 0.6, [0.18, 0.1, 0.08], s)).flat(), ...both((s) => leg(-0.72, 0.22 * s, 1.22, [-0.62, 0.68], -0.72, [0.25, 0.11, 0.08], s)).flat()],
  },
  elephant: {
    grain: 0.055,    hip: 1.05, eye: [1.5, 1.98, 0.36, 0.045], box: [-1.5, 0, -0.95, 2.3, 2.6, 0.95],
    photo: ["#85807e", "#5a5352", "#f1e8d6"], art: ["#263a86", "#5f7fb8", "#f3d27a"], toon: ["#35c9c0", "#0d7f8c", "#fff8e0"],
    parts: [egg([-0.02, 1.5, 0], [1.08, 0.76, 0.66]), egg([1.12, 1.88, 0], [0.5, 0.54, 0.46], { k: 0.2 }), cap([1.5, 1.75, 0], [1.8, 1.15, 0], 0.24, 0.17), cap([1.8, 1.15, 0], [1.82, 0.62, 0], 0.17, 0.12), cap([1.82, 0.62, 0], [2.06, 0.4, 0], 0.12, 0.09),
      ...both((s) => egg([0.86, 1.82, 0.6 * s], [0.44, 0.56, 0.1], { k: 0.05, tilt: 0.5 * s })), ...both((s) => cap([1.42, 1.5, 0.24 * s], [1.86, 1.36, 0.3 * s], 0.08, 0.03, { slot: 2, k: 0.02 })), cap([-1.0, 1.75, 0], [-1.22, 1.05, 0], 0.05, 0.04, { k: 0.04 }), egg([-1.23, 0.98, 0], [0.06, 0.12, 0.06], { slot: 1, k: 0.02 }),
      ...both((s) => leg(0.62, 0.34 * s, 1.1, [0.64, 0.6], 0.64, [0.3, 0.24, 0.22], s)).flat(), ...both((s) => leg(-0.66, 0.34 * s, 1.1, [-0.66, 0.6], -0.68, [0.32, 0.24, 0.22], s)).flat()],
  },
  giraffe: {
    hip: 1.75, spots: 1, eye: [1.2, 4.02, 0.13, 0.04], box: [-1.2, 0, -0.6, 1.75, 4.6, 0.6],
    photo: ["#e3bd7d", "#6b3a17", "#f3e3c2"], art: ["#7a3a1c", "#e59a2c", "#ffe08a"], toon: ["#ffd21f", "#e5432d", "#fff3c9"],
    parts: [cap([-0.52, 1.92, 0], [0.45, 2.08, 0], 0.42, 0.42), cap([0.5, 2.3, 0], [1.0, 3.85, 0], 0.3, 0.15), cap([0.98, 3.98, 0], [1.46, 3.74, 0], 0.17, 0.1, { k: 0.1 }), egg([1.5, 3.72, 0], [0.1, 0.09, 0.09], { slot: 1, k: 0.05 }),
      ...both((s) => cap([0.94, 4.1, 0.08 * s], [0.92, 4.34, 0.09 * s], 0.035, 0.03, { k: 0.03 })), ...both((s) => egg([0.92, 4.38, 0.09 * s], [0.055, 0.055, 0.055], { slot: 1, k: 0.02 })), ...both((s) => cap([0.9, 4.02, 0.14 * s], [0.74, 4.08, 0.28 * s], 0.07, 0.03, { k: 0.03 })), cap([0.3, 2.55, 0], [0.84, 4.0, 0], 0.07, 0.05, { slot: 1, k: 0.02 }),
      cap([-0.88, 2.1, 0], [-1.05, 1.35, 0], 0.05, 0.03, { k: 0.04 }), egg([-1.06, 1.22, 0], [0.06, 0.16, 0.06], { slot: 1, k: 0.02 }),
      ...both((s) => leg(0.5, 0.2 * s, 1.8, [0.52, 0.95], 0.52, [0.18, 0.1, 0.08], s)).flat(), ...both((s) => leg(-0.55, 0.21 * s, 1.75, [-0.5, 0.95], -0.58, [0.22, 0.1, 0.08], s)).flat()],
  },
  dog: {
    hip: 0.72, eye: [0.94, 1.56, 0.15, 0.04], box: [-1.25, 0, -0.5, 1.45, 1.95, 0.5],
    photo: ["#c98d4b", "#33221a", "#f4e6cf"], art: ["#8a2b3b", "#e58a2b", "#ffe7a0"], toon: ["#ff5fa8", "#5a1d8f", "#fff3d6"],
    parts: [cap([-0.5, 0.88, 0], [0.4, 0.93, 0], 0.26, 0.3), cap([0.42, 1.05, 0], [0.7, 1.4, 0], 0.22, 0.18), egg([0.78, 1.5, 0], [0.25, 0.24, 0.22], { k: 0.08 }), cap([0.9, 1.44, 0], [1.18, 1.38, 0], 0.13, 0.1, { slot: 2, k: 0.06 }), egg([1.28, 1.43, 0], [0.06, 0.05, 0.07], { slot: 1, k: 0.01 }),
      ...both((s) => cap([0.7, 1.66, 0.18 * s], [0.6, 1.32, 0.27 * s], 0.07, 0.1, { slot: 1, k: 0.02 })), cap([-0.7, 1.02, 0], [-0.98, 1.3, 0], 0.07, 0.055, { k: 0.05 }), cap([-0.98, 1.3, 0], [-1.0, 1.58, 0], 0.055, 0.03, { k: 0.03 }),
      ...both((s) => leg(0.38, 0.17 * s, 0.75, [0.4, 0.42], 0.4, [0.13, 0.08, 0.075], s)).flat(), ...both((s) => leg(-0.52, 0.17 * s, 0.75, [-0.46, 0.42], -0.54, [0.17, 0.085, 0.075], s)).flat()],
  },
};
function dist(q, x, y, z) {
  if (q.c) {
    let X = x - q.c[0], Z = z - q.c[2]; const Y = y - q.c[1]; if (q.tilt) { const c = cos(q.tilt), s = sin(q.tilt); [X, Z] = [X * c - Z * s, X * s + Z * c]; }
    const [a, b, d] = q.r, k0 = hypot(X / a, Y / b, Z / d), k1 = hypot(X / (a * a), Y / (b * b), Z / (d * d)); return k1 < 1e-6 ? -min(a, b, d) : (k0 * (k0 - 1)) / k1;
  }
  const { a, b } = q, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return hypot(px - bx * t, py - by * t, pz - bz * t) - (q.r1 + (q.r2 - q.r1) * t);
}
const field = (parts, x, y, z) => { let d = 9; for (const q of parts) { const e = dist(q, x, y, z), h = max(q.k - abs(d - e), 0) / q.k; d = min(d, e) - h * h * q.k * 0.25; } return d; };
/* surface nets: one vertex per cell the surface passes through */
function carve(A, h = 0.042) {
  const [x0, y0, z0, x1, y1, z1] = A.box, o = [x0 - h * 2, y0 - h * 2, z0 - h * 2], n = [x1 - x0, y1 - y0, z1 - z0].map((v) => Math.ceil(v / h) + 5), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  const near = new Map(), key = (i, j, k) => floor(i / S) + 64 * (floor(j / S) + 64 * floor(k / S)), S = 6, reach = h * S * 0.95; // blocks whose centre is far from the surface are filled in without a closer look
  for (let K = 0; K < nz; K += S) for (let J = 0; J < ny; J += S) for (let I = 0; I < nx; I += S) {
    const far = field(A.parts, o[0] + (I + S / 2) * h, o[1] + (J + S / 2) * h, o[2] + (K + S / 2) * h), skip = abs(far) > reach + 0.06, cx = o[0] + (I + S / 2) * h, cy = o[1] + (J + S / 2) * h, cz = o[2] + (K + S / 2) * h;
    const some = skip ? null : A.parts.filter((q) => dist(q, cx, cy, cz) < reach * 2 + 0.2); if (some) near.set(key(I, J, K), some); // only the shapes that matter here
    for (let k = K; k < min(nz, K + S); k++) for (let j = J; j < min(ny, J + S); j++) for (let i = I; i < min(nx, I + S); i++) F[at(i, j, k)] = skip ? far : field(some, o[0] + i * h, o[1] + j * h, o[2] + k * h);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], mine = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0; const v = []; for (let q = 0; q < 8; q++) v.push(F[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { const b = a | bit; if (b === a || v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + (bit === 1 ? t : 0); sy += ((a >> 1) & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); c++; }
    if (c) { id[at(i, j, k)] = pos.length / 3; mine.push(near.get(key(i, j, k)) || A.parts); pos.push(o[0] + (i + sx / c) * h, o[1] + (j + sy / c) * h, o[2] + (k + sz / c) * h); }
  }
  const quad = (a, b, c, d, flip) => (flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d));
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), mixes = new Float32Array(N * 3), legs = new Float32Array(N * 3), e = 0.01;
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], Q = mine[i], d0 = field(Q, x, y, z), g = [field(Q, x + e, y, z) - d0, field(Q, x, y + e, z) - d0, field(Q, x, y, z + e) - d0], l = hypot(...g) || 1;
    nor.set(g.map((v) => v / l), i * 3); let best = Q[0], bd = 9; for (const q of Q) { const d = dist(q, x, y, z); if (d < bd) { bd = d; best = q; } }
    mixes[i * 3 + best.slot] = 1; if (best.leg) legs.set([best.leg[0], best.leg[1] * PI * 2, 1], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx); for (const [name, arr] of [["position", new Float32Array(pos)], ["normal", nor], ["aMix", mixes], ["aLeg", legs]]) geo.setAttribute(name, new THREE.BufferAttribute(arr, 3)); return geo;
}

/* ---------- the four styles ---------- */
const COMMON = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform vec3 uSeam; uniform float uSlant, uTop, uTime, uNight, uPx, uForce, uHor;
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p)*.55 + vn(p*2.1+7.)*.28 + vn(p*4.3+3.)*.17; }
float zone(out float edge){
  if (uForce > -.5) { edge = 999.; return uForce; }
  float x = gl_FragCoord.x - gl_FragCoord.y * uSlant; vec3 d = x - uSeam; edge = min(abs(d.x), min(abs(d.y), abs(d.z)));
  return step(0., d.x) + step(0., d.y) + step(0., d.z);
}
/* paint dragged along a direction */
float stroke(vec2 p, vec2 d){ float s = 0.; for (int i = -4; i <= 4; i++) s += vn((p + d * float(i) * 3.4) * .34); return clamp((s / 9. - .5) * 2.6 + .5, 0., 1.); }
float line(float v, float w){ float f = abs(fract(v) - .5); float a = fwidth(v); return 1. - smoothstep(w - a, w + a, f); }
float hatch(vec2 p, float dark){
  p += (vec2(vn(p*.05), vn(p*.05+9.)) - .5) * 7.; float g = .55 + .6 * vn(p * vec2(.35,.05)); float k = 0.;
  k = max(k, smoothstep(.22,.42,dark) * line((p.x+p.y)/8.5, .13)); k = max(k, smoothstep(.5,.7,dark) * line((p.x-p.y)/8.5, .13)); k = max(k, smoothstep(.74,.95,dark) * line(p.y/5., .16));
  return k * g;
}
vec3 paper(vec2 p){ float g = vn(p*.9)*.5 + vn(p*.23)*.5; return mix(vec3(.965,.94,.885) - g*.05, vec3(.105,.15,.135) + g*.035, uNight); }
vec3 lead(){ return mix(vec3(.15,.14,.16), vec3(.93,.95,.9), uNight); }
`;
const SKIN_VERT = /* glsl */ `
attribute vec3 aMix, aLeg; varying vec3 vN, vP, vMix; uniform float uWalk, uHip, uFat;
void main(){
  vec3 p = position, n = normal; float w = aLeg.z * smoothstep(0., uHip * .45, uHip - p.y), a = sin(uWalk + aLeg.y) * .42 * w, c = cos(a), s = sin(a);
  vec2 q = vec2(p.x - aLeg.x, p.y - uHip); if (aLeg.z > .5) { p.xy = vec2(q.x*c - q.y*s + aLeg.x, q.x*s + q.y*c + uHip); n.xy = vec2(n.x*c - n.y*s, n.x*s + n.y*c); p.y += max(0., cos(uWalk + aLeg.y)) * .13 * w; }
  vMix = aMix; vP = position; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + normal * uFat, 1.);
}`;
const SKIN_FRAG = COMMON + /* glsl */ `
varying vec3 vN, vP, vMix; uniform vec3 uPhoto[3], uArt[3], uToon[3]; uniform float uSpots, uLine;
float spots(vec3 p){ if (uSpots < .5) return 0.; vec2 q = vec2(p.x + p.z*.55, p.y) * 3.3, i = floor(q); float a = 9., b = 9.; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = i + vec2(x,y); float d = length(g + .15 + .7*vec2(h2(g), h2(g+5.)) - q); if (d < a) { b = a; a = d; } else b = min(b, d); } return smoothstep(.1, .16, b - a) * smoothstep(.45, .75, p.y); }
void main(){
  float e, z = zone(e); vec2 px = gl_FragCoord.xy / uPx; vec3 n = normalize(vN), m = vMix / max(.001, vMix.x + vMix.y + vMix.z); float sp = spots(vP) * m.x;
  vec3 L = normalize(vec3(-.45, .85, .65)); float d = dot(n, L), lum = clamp(d * .5 + .5, 0., 1.);
  if (uLine > .5) { // the outline, only where things are drawn with one
    if (z < 1.5) discard; if (z < 2.5) { gl_FragColor = vec4(.09,.05,.12,1.); } else { if (vn(px * .16) < .2) discard; gl_FragColor = vec4(mix(paper(px), lead(), .5 + .5 * vn(px*.5)), 1.); }
    return; }
  vec3 col;
  if (z < .5) {
    vec3 b = uPhoto[0]*m.x + uPhoto[1]*m.y + uPhoto[2]*m.z; b = mix(b, uPhoto[1], sp*.92); float f = fbm(vP.xy*vec2(26.,60.) + vP.z*30.); b *= .78 + .44*f;
    float w = clamp((d + .25) / 1.25, 0., 1.), sky = n.y*.5 + .5, rim = pow(1. - clamp(n.z, 0., 1.), 3.); vec3 sun = mix(vec3(1.5,1.3,1.02), vec3(.42,.5,.72), uNight), amb = mix(vec3(.5,.52,.56), vec3(.09,.1,.17), uNight);
    col = b * (sun * w * w + amb * mix(.45, 1., sky)) + sun * rim * .16 + sun * pow(max(0., dot(n, normalize(L + vec3(0,0,1)))), 26.) * .12; col *= .62 + .38 * smoothstep(0., .9, vP.y);
  } else if (z < 1.5) {
    vec2 t = normalize(vec2(-n.y, n.x) + vec2(.12, .04)); float s = stroke(px, t), v = clamp(lum * 1.15 - .12 + (s - .5) * .75 - sp * .42 - m.y * .4 + m.z * .3, 0., 1.);
    col = v < .5 ? mix(uArt[0], uArt[1], v * 2.) : mix(uArt[1], uArt[2], v * 2. - 1.); col = mix(col, vec3(.16,.42,.5), .3 * step(.62, vn(px * .06 + 3.))); col *= .9 + .22 * s; col *= mix(1., .72, uNight);
  } else if (z < 2.5) {
    vec3 b = uToon[0]*m.x + uToon[1]*m.y + uToon[2]*m.z; b = mix(b, uToon[1], sp); vec2 g = mat2(.8,-.6,.6,.8) * px / 5.5; float dot_ = length(fract(g) - .5), shade = smoothstep(.62, .2, lum); float tone = step(dot_, shade * .62);
    col = mix(b, b * vec3(.62,.45,.7), tone); col = mix(col, vec3(1.), step(.965, dot(n, normalize(vec3(-.45,.75,.6)))) * .9);
  } else {
    float dark = clamp(.98 - lum * 1.05 + m.y * .55 + sp * .6 - m.z * .3, 0., 1.); if (uNight > .5) dark = clamp(lum * .85 - m.y * .4 - sp * .3, 0., 1.); col = mix(paper(px), lead(), hatch(px, dark) * .88);
  }
  if (e < 3. * uPx && gl_FragCoord.y < uTop) col = mix(vec3(1.), vec3(.12,.02,.08), uNight);
  gl_FragColor = vec4(col, 1.);
}`;
const WORLD_FRAG = COMMON + /* glsl */ `
vec2 whirl(vec2 p, vec2 c, float r){ vec2 d = p - c; float l = length(d); return vec2(-d.y, d.x) / (l + .001) * exp(-l*l/(r*r)); }
vec2 flow(vec2 p, float a){ vec2 f = vec2(1., .22*sin(p.x*5.)); f += 3.2*whirl(p, vec2(a*.3,.72), .2) - 3.*whirl(p, vec2(a*.72,.6), .17) + 2.4*whirl(p, vec2(a*.52,.95), .13) + 2.4*whirl(p, vec2(a*.06,.5), .12) - 2.*whirl(p, vec2(a*.95,.88), .12); return normalize(f); }
void main(){
  if (gl_FragCoord.y > uTop) discard; float e, z = zone(e); vec2 px = gl_FragCoord.xy / uPx, uv = vec2(gl_FragCoord.x / uTop, gl_FragCoord.y / uTop); float asp = uRes.x / uTop, hor = uHor; vec3 col;
  float lo = 0., hi = asp; if (uForce < -.5) { lo = z < .5 ? 0. : (z < 1.5 ? uSeam.x : (z < 2.5 ? uSeam.y : uSeam.z)) / uTop; hi = z < .5 ? uSeam.x / uTop : z < 1.5 ? uSeam.y / uTop : z < 2.5 ? uSeam.z / uTop : asp; } float mid = (lo + hi) * .5 + uv.y * uSlant;
  if (z < .5) { // a photo: late sun, hills out of focus, grass
    float y = (uv.y - hor) / (1. - hor); vec3 day = mix(vec3(1.,.82,.58), vec3(.5,.74,.9), smoothstep(0., .95, y)), nig = mix(vec3(.16,.2,.36), vec3(.02,.03,.09), smoothstep(0., .9, y)); col = mix(day, nig, uNight);
    float s = length(uv - vec2(mid - .1, hor + .42)); col += mix(vec3(1.,.8,.45), vec3(.55,.62,.8), uNight) * (exp(-s*s*22.)*.55 + mix(0., smoothstep(.07,.06,s), uNight)); float cl = smoothstep(.5, .8, fbm(uv*vec2(2.4,6.)+vec2(uTime*.008,0.))); col = mix(col, mix(vec3(1.,.95,.88), vec3(.14,.17,.28), uNight), cl*.55*smoothstep(.1,.5,y));
    float h1 = hor + .1 + .07*sin(uv.x*4.+1.) + .03*sin(uv.x*9.), h3 = hor + .035 + .035*sin(uv.x*6.+3.); col = mix(col, mix(vec3(.4,.55,.5), vec3(.05,.08,.14), uNight), smoothstep(.02,-.02,uv.y-h1)); col = mix(col, mix(vec3(.27,.43,.22), vec3(.03,.07,.08), uNight), smoothstep(.012,-.012,uv.y-h3));
    if (uv.y < hor) { float t = uv.y / hor, g = fbm(vec2(px.x*.09/(1.3-t), px.y*.03/(1.3-t))), b = vn(vec2(px.x*.42, px.y*.1)); col = mix(vec3(.2,.34,.08), vec3(.6,.64,.2), g*.75 + b*.35 - .18) * mix(.75, 1.12, t); col = mix(col, vec3(.03,.07,.06) + g*.04, uNight); }
  } else if (z < 1.5) { // a painting: the sky goes round and round
    vec2 p = uv; float s = 0., w = 0.; bool gr = uv.y < hor + .03*sin(uv.x*9.); for (int i = 0; i < 12; i++) { s += vn((p * uTop / uPx + uTime * 2.) * .3); vec2 f = gr ? normalize(vec2(1., .5*sin(p.x*14.))) : flow(vec2(p.x - (uForce < -.5 ? lo : 0.), p.y), uForce < -.5 ? hi - lo + .12 : asp); p += f * 3.4 * uPx / uTop; w += 1.; } s = clamp((s / w - .5) * 3. + .5, 0., 1.);
    float a = uForce < -.5 ? hi - lo + .12 : asp; vec2 q = vec2(uv.x - (uForce < -.5 ? lo : 0.), uv.y); float star = 0.; star += exp(-pow(length(q - vec2(a*.3,.72))/.09, 2.)) + .8*exp(-pow(length(q - vec2(a*.72,.6))/.06, 2.)) + .7*exp(-pow(length(q - vec2(a*.52,.95))/.05, 2.)) + .6*exp(-pow(length(q - vec2(a*.06,.5))/.05, 2.)) + .6*exp(-pow(length(q - vec2(a*.95,.88))/.05, 2.));
    float v = clamp(s * .8 + star * .95, 0., 1.4); col = v < .45 ? mix(vec3(.07,.12,.4), vec3(.13,.36,.66), v/.45) : v < .8 ? mix(vec3(.13,.36,.66), vec3(.52,.76,.74), (v-.45)/.35) : mix(vec3(.52,.76,.74), vec3(1.,.84,.3), min(1., (v-.8)/.3));
    if (gr) { float t = uv.y / hor; col = s < .5 ? mix(vec3(.1,.22,.12), vec3(.35,.48,.13), s*2.) : mix(vec3(.35,.48,.13), vec3(.95,.74,.22), s*2.-1.); } col *= mix(1., .55, uNight);
  } else if (z < 2.5) { // a cartoon: flat colour, sun rays, dots
    vec2 c = vec2(mid, hor + .3); vec2 d = uv - c; float ray = step(.5, fract(atan(d.y, d.x) * 14. / 6.28318 + uTime * .02)), r = length(d); vec3 A = mix(vec3(.45,.9,.83), vec3(.24,.08,.42), uNight), B = mix(vec3(.62,.96,.88), vec3(.32,.11,.52), uNight); col = mix(A, B, ray);
    vec2 g = mat2(.8,-.6,.6,.8) * px / 9.; float dots = length(fract(g) - .5); col = mix(col, mix(vec3(.12,.72,.72), vec3(.15,.03,.3), uNight), step(dots, (uv.y - .62) * 1.05)); col = mix(col, vec3(.09,.05,.12), step(r, .218)); col = mix(col, mix(vec3(1.,.84,.12), vec3(1.,.93,.7), uNight), step(r, .205));
    for (int i = 0; i < 2; i++) { vec2 k = vec2(mid + (i == 0 ? -.23 : .2) + .03*sin(uTime*.2 + float(i)*2.), i == 0 ? .8 : .66); float q = min(length(uv-k)-.055, min(length(uv-k-vec2(.07,-.012))-.042, length(uv-k+vec2(.07,.014))-.04)); q = max(q, k.y - .045 - uv.y); col = mix(col, vec3(.09,.05,.12), step(q, .0055)); col = mix(col, mix(vec3(1.), vec3(.75,.66,.95), uNight), step(q, -.0015)); }
    float gl = hor + .015*sin(uv.x*11.); if (uv.y < gl) { col = mix(vec3(1.,.45,.3), vec3(.75,.16,.4), uNight); col = mix(col, col*vec3(.82,.6,.7), step(dots, (.16 - uv.y) * 2.6)); } if (abs(uv.y - gl) < .0045) col = vec3(.09,.05,.12);
  } else { // a sketch: pencil on paper, chalk on a blackboard at night
    float k = 0.; vec2 w = uv + (vec2(vn(px*.03), vn(px*.03+7.)) - .5) * .008; float h1 = hor + .12 + .06*sin(w.x*5.+2.), h3 = hor; k = max(k, smoothstep(.0035,.0008,abs(w.y-h1)) * step(h3, w.y)); if (w.y < h1 && w.y > h3) k = max(k, .6 * line((px.x*.8 + px.y)/11., .07)); k = max(k, smoothstep(.005,.0015,abs(w.y-h3)));
    if (w.y < h3) k = max(k, .75 * hatch(px * vec2(.35,1.), .45 + .3*vn(px*.02))); vec2 c = vec2(mid + .06, hor + .43); float r = length(w - c), a = atan(w.y-c.y, w.x-c.x); if (uForce < -.5) { k = max(k, smoothstep(.005,.001,abs(r - .085 - .004*sin(a*3.+r*90.)))); k = max(k, step(.11, r) * step(r, .16) * line(a*11./6.28318, .06)); }
    col = mix(paper(px), lead(), k * (.45 + .5*vn(px*.6)));
  }
  if (e < 3. * uPx) col = mix(vec3(1.), vec3(.12,.02,.08), uNight);
  gl_FragColor = vec4(col, 1.);
}`;
const SHADE_FRAG = COMMON + /* glsl */ `
varying vec2 vUv2; void main(){ float e, z = zone(e); if (gl_FragCoord.y > uTop || e < 3.*uPx) discard; vec2 px = gl_FragCoord.xy / uPx; float r = length(vUv2 - .5) * 2.; if (z < .5) gl_FragColor = vec4(.02,.05,.01, .62 * smoothstep(1., .1, r)); else if (z < 1.5) { float s = stroke(px, vec2(1.,.1)); if (r + (s-.5)*.5 > .85) discard; gl_FragColor = vec4(.05,.1,.22,.62); } else if (z < 2.5) { if (r > .85) discard; gl_FragColor = vec4(.35,.03,.2,.75); } else { if (r > .9) discard; gl_FragColor = vec4(lead(), hatch(px, .8) * .8); } }`;

/* ---------- the show ---------- */
export function parade(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); gl.autoClear = false;
  const U = { uRes: { value: new THREE.Vector2() }, uSeam: { value: new THREE.Vector3() }, uSlant: { value: 0.12 }, uTop: { value: 1 }, uTime: { value: 3 }, uNight: { value: 0 }, uPx: { value: 1 }, uForce: { value: -1 }, uHor: { value: 0.27 } };
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60), world = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: WORLD_FRAG, vertexShader: "void main(){ gl_Position = vec4(position.xy, .999, 1.); }", depthWrite: false, depthTest: false })); world.frustumCulled = false; world.renderOrder = -2; scene.add(world);
  const col = (list) => list.map((c) => { const k = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); return new THREE.Vector3(k.r, k.g, k.b); }), raw = col;
  const shade = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fragmentShader: SHADE_FRAG, vertexShader: "varying vec2 vUv2; void main(){ vUv2 = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }" }), ball = new THREE.SphereGeometry(1, 16, 12); { const n = ball.attributes.position.count; ball.setAttribute("aMix", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => +(i % 3 === 1)), 3)); ball.setAttribute("aLeg", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); }
  const make = (name) => {
    const A = ANIMALS[name], g = new THREE.Group(), turn = new THREE.Group(), geo = carve(A, A.grain), fat = { value: 0.034 }, own = { uWalk: { value: 0 }, uHip: { value: A.hip }, uFat: { value: 0 }, uLine: { value: 0 }, uSpots: { value: A.spots || 0 }, uPhoto: { value: col(A.photo) }, uArt: { value: raw(A.art) }, uToon: { value: raw(A.toon) } };
    const skin = new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, vertexShader: SKIN_VERT, fragmentShader: SKIN_FRAG }), rim = new THREE.ShaderMaterial({ uniforms: { ...U, ...own, uFat: fat, uLine: { value: 1 } }, vertexShader: SKIN_VERT, fragmentShader: SKIN_FRAG, side: THREE.BackSide });
    turn.add(new THREE.Mesh(geo, rim), new THREE.Mesh(geo, skin)); const [ex, ey, ez, er] = A.eye; for (const s of [1, -1]) { const m = new THREE.Mesh(ball, skin.clone()); Object.assign(m.material.uniforms, { ...U, ...own, uPhoto: { value: col(["#000", "#0a0605", "#fff"]) }, uArt: { value: raw(["#0b0d2b", "#0b0d2b", "#1b1d4b"]) }, uToon: { value: raw(["#000", "#170a1c", "#fff"]) }, uSpots: { value: 0 } }); m.position.set(ex, ey, ez * s); m.scale.setScalar(er); turn.add(m); }
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shade); sh.rotation.x = -PI / 2; sh.position.y = 0.02; sh.scale.set((A.box[3] - A.box[0]) * 1.02, 2.6, 1); sh.renderOrder = -1; sh.position.x = (A.box[0] + A.box[3]) / 2; turn.rotation.y = -0.42; turn.add(sh); g.add(turn); g.userData = { name, turn, sh, walk: own.uWalk, fat, hop: 9, size: 1 }; return g;
  };
  const herd = {}; for (const n of Object.keys(ANIMALS)) herd[n] = make(n);
  const walkers = [], aim = (w, h, left, right, bottom, top) => { Object.assign(cam, { left, right, bottom, top }); cam.position.set(0, 3.1, 20); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); U.uRes.value.set(w, h); };

  /* stickers: each animal in each style, for the rest of the page */
  function stickers(size = 220, px = 1.35, fat = 0.034) {
    const out = {}, cast = walkers.map((g) => [g, g.position.clone(), g.userData.size]); walkers.forEach((g) => scene.remove(g)); gl.setPixelRatio(1); gl.setSize(size, size, false); gl.setClearColor(0, 0); world.visible = false; U.uPx.value = px; U.uTop.value = 0;
    for (const [n, g] of Object.entries(herd)) {
      const [x0, , , x1, y1] = ANIMALS[n].box, s = max(x1 - x0, y1) * 0.56; g.position.set(0, 0, 0); g.scale.setScalar(1); g.userData.sh.visible = false; g.userData.walk.value = 0.9; g.userData.fat.value = fat; scene.add(g); aim(size, size, (x0 + x1) / 2 * 0.91 - s, (x0 + x1) / 2 * 0.91 + s, y1 / 2 - s, y1 / 2 + s);
      out[n] = [0, 1, 2, 3].map((k) => { U.uForce.value = k; gl.clear(); gl.render(scene, cam); const c = document.createElement("canvas"); c.width = c.height = size; c.getContext("2d").drawImage(canvas, 0, 0); return c; }); scene.remove(g); g.userData.sh.visible = true; g.userData.fat.value = 0.034;
    }
    for (const [g, at, s] of cast) { g.position.copy(at); g.scale.setScalar(s); scene.add(g); }
    world.visible = true; U.uForce.value = -1; return out;
  }
  /* one of the worlds on its own, as a backdrop */
  function backdrop(target, kind, hor = -1) {
    const w = target.width, h = target.height, keep = U.uHor.value; gl.setPixelRatio(1); gl.setSize(w, h, false); Object.assign(U.uPx, { value: 1.6 }); U.uForce.value = kind; U.uTop.value = h + 2; U.uHor.value = hor; U.uRes.value.set(w, h); walkers.forEach((g) => (g.visible = false)); gl.clear(); gl.render(scene, cam); target.getContext("2d").drawImage(canvas, 0, 0); walkers.forEach((g) => (g.visible = true)); U.uForce.value = -1; U.uHor.value = keep; fit();
  }

  let W = 1, H = 1, unit = 1, seams = [0.25, 0.5, 0.75], half = 1, seen = true, last = 0, raf = 0;
  const ORDER = [["horse", 1], ["giraffe", 0.98], ["elephant", 1.04], ["dog", 1.12]], GAP = 3.75;
  const march = () => { ORDER.forEach(([n, s], i) => { const g = herd[n]; g.scale.setScalar(s); g.userData.size = s; g.position.set((1.5 - i) * GAP, 0, 0); scene.add(g); walkers.push(g); }); };
  const strip = () => (W < 900 ? 0.46 : 0.6);
  function seam() { const x = seams.map((s) => s * W * U.uPx.value); U.uSeam.value.set(...x); }
  function fit() {
    W = canvas.clientWidth; H = canvas.clientHeight; const dpr = min(devicePixelRatio || 1, W * H > 1.6e6 ? 1.25 : 1.75); gl.setPixelRatio(dpr); gl.setSize(W, H, false); U.uPx.value = dpr; U.uTop.value = H * strip() * dpr; U.uSlant.value = W < 900 ? 0.05 : 0.12; U.uHor.value = 0.27;
    unit = (H * strip()) / 4.05; const up = H / unit, foot = 0.62; half = W / unit / 2; aim(W * dpr, H * dpr, -half, half, -foot, up - foot); seam(); draw();
  }
  const draw = () => { gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); };
  function step(dt) {
    U.uTime.value += dt; const span = max(GAP * ORDER.length, half * 2 + 5.5), v = 0.62;
    walkers.forEach((g) => { const u = g.userData; g.position.x += v * dt; if (g.position.x > span / 2 + 0.2) g.position.x -= span; u.walk.value += (dt * v * 4.4) / (u.size * ANIMALS[u.name].hip); u.hop += dt; const j = u.hop < 0.7 ? sin((u.hop / 0.7) * PI) : 0; u.turn.position.y = j * 0.8 + abs(sin(u.walk.value)) * 0.035; u.turn.rotation.z = j * 0.1; u.sh.position.y = 0.02 - u.turn.position.y; });
  }
  function loop(now) { raf = 0; if (!seen || document.hidden) return; const dt = min(0.05, (now - last) / 1000); last = now; step(dt); draw(); raf = requestAnimationFrame(loop); }
  const wake = () => { if (!raf && !still.matches) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const go = () => { march(); new ResizeObserver(fit).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(canvas); document.addEventListener("visibilitychange", wake); still.addEventListener("change", wake); fit(); wake(); };
  const ray = new THREE.Raycaster();
  return {
    stickers, backdrop, go, draw,
    night(on) { U.uNight.value = +on; },
    seams(list) { seams = list; seam(); if (!raf) draw(); },
    edge: () => ({ slant: U.uSlant.value, strip: strip() }),
    hop(e) { const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 }, cam); const h = ray.intersectObjects(walkers, true).find((q) => q.object.geometry.type !== "PlaneGeometry"); if (!h) return; let o = h.object; while (o.parent !== scene) o = o.parent; o.userData.hop = 0; },
  };
}
