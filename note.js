// Draws the banknote: the fine line pattern behind the title, and the engraved globe you can spin.
{
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const fit = (c) => { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; c.width = w * d; c.height = h * d; const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h]; };

  // ---- line pattern ----
  const lines = document.getElementById("lines"), oval = document.getElementById("globe");
  const rosette = (g, x, y, r, turns, petals, depth) => {
    for (let k = 0; k < turns; k++) {
      const p = k / turns; g.beginPath();
      for (let i = 0; i <= 720; i++) { const a = i / 720 * TAU, q = r * (1 + depth * Math.cos(petals * a + p * TAU) + depth * .45 * Math.cos(petals * 2 * a - p * TAU)); i ? g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) : g.moveTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
      g.stroke();
    }
  };
  const pattern = () => {
    const [g, w, h] = fit(lines), b = oval.getBoundingClientRect(), n = lines.getBoundingClientRect(), x = b.left - n.left + b.width / 2, y = b.top - n.top + b.height / 2, r = b.height / 2;
    const glow = g.createRadialGradient(x, y, r * .4, x, y, r * 2.4); glow.addColorStop(0, "#ffe3e9"); glow.addColorStop(1, "#ffb9c8"); g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.lineWidth = .8; g.strokeStyle = "rgba(226,61,107,.34)";
    rosette(g, x, y, r * 1.22, 16, 18, .09); rosette(g, x, y, r * 1.62, 14, 24, .07); g.strokeStyle = "rgba(226,61,107,.2)"; rosette(g, x, y, r * 2.15, 16, 30, .08); rosette(g, x, y, r * 2.95, 14, 36, .07);
    // woven border along the bottom edge
    g.strokeStyle = "rgba(226,61,107,.5)";
    for (let k = 0; k < 14; k++) { g.beginPath(); for (let i = 0; i <= w; i += 4) { const v = h - 26 + 17 * Math.sin(i / 46 + k * TAU / 14) * Math.cos(i / 190 + k * .22); i ? g.lineTo(i, v) : g.moveTo(i, v); } g.stroke(); }
  };

  // ---- globe ----
  const onLand = (lon, lat) => { let inside = false; for (const s of LAND) for (let i = 0, j = s.length - 2; i < s.length; j = i, i += 2) { const yi = s[i + 1], yj = s[j + 1]; if (yi > lat !== yj > lat && lon < (s[j] - s[i]) * (lat - yi) / (yj - yi) + s[i]) inside = !inside; } return inside; };
  const dots = []; for (let i = 0, n = 11000; i < n; i++) { const y = 1 - 2 * (i + .5) / n, lon = ((i * 137.50776405) % 360) - 180; if (onLand(lon, Math.asin(y) / RAD)) dots.push([lon * RAD, y, Math.sqrt(1 - y * y)]); }
  // The places Hotdrop times.
  const towns = [[32.8, -96.8], [41.6, -93.6], [20.6, -100.4], [39, -77.5], [40, -83], [45.8, -119.7], [51.5, -.1], [48.9, 2.4], [50.1, 8.7], [-23.5, -46.6], [35.7, 139.7], [-33.9, 151.2], [26.1, 50.5]].map(([a, o]) => [o * RAD, Math.sin(a * RAD), Math.cos(a * RAD)]);
  let g, w, h, base, spin = 62 * RAD, tilt = 16 * RAD, drag = null, push = 0, seen = true;
  const engrave = () => {
    [g, w, h] = fit(oval); base = document.createElement("canvas"); base.width = oval.width; base.height = oval.height; const c = base.getContext("2d"), d = oval.width / w; c.setTransform(d, 0, 0, d, 0, 0);
    const R = w * .56, x = w / 2, y = h / 2;
    c.save(); c.beginPath(); c.ellipse(x, y, w / 2 - 7, h / 2 - 7, 0, 0, TAU); c.fillStyle = "#fff0f2"; c.fill(); c.clip();
    c.strokeStyle = "#35063e"; c.lineWidth = .55; c.globalAlpha = .5; for (let a = 0; a < 180; a++) { const t = a / 180 * TAU; c.beginPath(); c.moveTo(x + R * 1.03 * Math.cos(t), y + R * 1.03 * Math.sin(t)); c.lineTo(x + w * Math.cos(t), y + w * Math.sin(t)); c.stroke(); }
    c.globalAlpha = 1; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = "#ffdbe2"; c.fill();
    // Shading like a real engraving: curved lines that get thicker towards the dark side.
    c.fillStyle = "#35063e"; const step = Math.max(3.6, w / 100);
    for (let v = -R; v < R; v += step) for (let u = -R; u < R; u += 3) { const q = u * u + v * v; if (q >= R * R) continue; const z = Math.sqrt(R * R - q) / R, lit = (-.55 * u / R - .5 * v / R + .67 * z), dark = Math.min(1, Math.max(0, .78 - lit)); if (dark > .03) c.fillRect(x + u, y + v + 7 * z * (v / R) - dark * step * .36, 3.3, dark * step * .72); }
    c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.restore();
    c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, w / 2 - 7, h / 2 - 7, 0, 0, TAU); c.stroke(); c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, w / 2 - 2, h / 2 - 2, 0, 0, TAU); c.stroke();
  };
  const draw = (now) => {
    const R = w * .56, x = w / 2, y = h / 2, st = Math.sin(tilt), ct = Math.cos(tilt), at = ([lon, sy, cy]) => { const a = lon + spin, px = cy * Math.sin(a), pz = cy * Math.cos(a); return [x + R * px, y - R * (sy * ct - pz * st), sy * st + pz * ct]; };
    g.clearRect(0, 0, w, h); g.drawImage(base, 0, 0, w, h); g.save(); g.beginPath(); g.ellipse(x, y, w / 2 - 9, h / 2 - 9, 0, 0, TAU); g.clip();
    g.fillStyle = "#35063e"; for (const p of dots) { const [a, b, z] = at(p); if (z > .03) { const s = (.9 + 1.5 * z) * w / 400; g.fillRect(a - s, b - s, s * 2, s * 2); } }
    towns.forEach((p, i) => { const [a, b, z] = at(p); if (z < .08) return; const beat = still ? .4 : (now / 1900 + i * .31) % 1; g.strokeStyle = `rgba(226,61,107,${1 - beat})`; g.lineWidth = 2; g.beginPath(); g.arc(a, b, 5 + beat * 17, 0, TAU); g.stroke(); g.fillStyle = "#fff8f6"; g.beginPath(); g.arc(a, b, 7, 0, TAU); g.fill(); g.fillStyle = "#e23d6b"; g.beginPath(); g.arc(a, b, 4.6, 0, TAU); g.fill(); });
    g.restore();
  };
  let last = 0; const loop = (now) => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!drag) { spin += dt * (.11 + push); push *= .95; } draw(now); if (seen && !document.hidden) requestAnimationFrame(loop); };
  const setup = () => { pattern(); engrave(); draw(0); };
  setup(); let wide = innerWidth; const sized = new ResizeObserver(() => { if (innerWidth !== wide || oval.clientWidth !== Math.round(w)) { wide = innerWidth; setup(); } }); sized.observe(lines); sized.observe(oval);
  oval.addEventListener("pointerdown", (e) => { drag = [e.clientX, spin]; oval.setPointerCapture(e.pointerId); });
  oval.addEventListener("pointermove", (e) => { if (!drag) return; const s = drag[1] + (e.clientX - drag[0]) / (w * .56); push = (s - spin) * 12; spin = s; if (still) draw(0); });
  for (const n of ["pointerup", "pointercancel"]) oval.addEventListener(n, () => { drag = null; push = Math.max(-3, Math.min(3, push)); });
  if (!still) {
    const view = new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { last = performance.now(); requestAnimationFrame(loop); } }); view.observe(oval);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && seen) { last = performance.now(); requestAnimationFrame(loop); } });
    requestAnimationFrame(loop);
  }
}
