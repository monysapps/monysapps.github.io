// Heat Check: drills, scoring, sound and screens.
{
  const $ = (id) => document.getElementById(id), RAD = Math.PI / 180, EYE = [0, 1.7, 0], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem("heatcheck." + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem("heatcheck." + k, JSON.stringify(v)); } catch { /* private window: nothing is kept */ } };
  const GAMES = { fortnite: [0.005555, "Sensitivity (%)"], valorant: [0.07, "Sensitivity"], source: [0.022, "Sensitivity"] };
  const set = Object.assign({ game: "fortnite", dpi: 800, sens: 7, tune: 100, volume: 60, map: 0 }, load("settings", {}));

  // ---- drills ----
  const aimAt = (y, p, d) => [EYE[0] + Math.sin(y * RAD) * Math.cos(p * RAD) * d, EYE[1] + Math.sin(p * RAD) * d, EYE[2] - Math.cos(y * RAD) * Math.cos(p * RAD) * d];
  const angles = (p) => { const x = p[0] - EYE[0], y = p[1] - EYE[1], z = EYE[2] - p[2]; return [Math.atan2(x, z) / RAD, Math.atan2(y, Math.hypot(x, z)) / RAD]; };
  const DRILLS = {
    flick: { name: "Flicks", how: "One target at a time. Snap to it and click.", stat: (r) => r.hits ? `${Math.round(r.time / r.hits)} ms a target` : "No hits",
      score: (r) => r.hits ? 65 * clamp((1250 - r.time / r.hits) / 830) + 35 * r.hits / r.shots : 0 },
    micro: { name: "Micro", how: "Small targets, close together. Tiny, careful moves.", stat: (r) => r.hits ? `${Math.round(r.time / r.hits)} ms a target` : "No hits",
      score: (r) => r.hits ? 60 * clamp((1000 - r.time / r.hits) / 680) + 40 * r.hits / r.shots : 0 },
    track: { name: "Tracking", how: "Stay on the target. You don't need to click.", stat: (r) => `On target ${Math.round(100 * r.on / Math.max(1, r.time))}%`, score: (r) => 100 * clamp(r.on / Math.max(1, r.time) / .88) },
    peek: { name: "Peeks", how: "Someone pops out from cover. Click before they hide.", stat: (r) => `Hit ${r.hits} of ${r.seen}`, score: (r) => r.seen ? 72 * r.hits / r.seen + (r.hits ? 28 * clamp((950 - r.time / r.hits) / 600) : 0) : 0 },
  };
  const ORDER = Object.keys(DRILLS), WALLS = [-21, 0, 21].map((y) => { const p = aimAt(y, 0, 10.5); return [p[0], 1.45, p[2]]; });

  // ---- world ----
  const W = { time: 0, yaw: 0, pitch: 0, heat: .25, shift: 0, map: set.map, targets: [], bursts: [], covers: [] };
  let drill = null, run = null, mode = "home", bot = null, last = performance.now();
  const fresh = () => ({ hits: 0, shots: 0, time: 0, on: 0, seen: 0, past: 0, short: 0, left: [0, 0], right: [0, 0] });
  const look = (dx, dy) => { const k = GAMES[set.game][0] * set.sens * set.tune / 100 * RAD; W.yaw += dx * k; W.pitch = clamp(W.pitch - dy * k, -1.45, 1.45); if (mode === "check") turned(); };
  const ray = () => [Math.sin(W.yaw) * Math.cos(W.pitch), Math.sin(W.pitch), -Math.cos(W.yaw) * Math.cos(W.pitch)];
  const miss = (t) => { const r = ray(), c = t.pos.map((v, i) => v - EYE[i]), b = c[0] * r[0] + c[1] * r[1] + c[2] * r[2]; return b < 0 ? 99 : Math.hypot(...c.map((v, i) => v - r[i] * b)); };
  const covered = (t) => { const r = ray(); return W.covers.some((c) => { const h = [.95, 1.45, .3]; let a = -1e9, b = 1e9; for (let i = 0; i < 3; i++) { const p = (c[i] - h[i] - EYE[i]) / r[i], q = (c[i] + h[i] - EYE[i]) / r[i]; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } return a < b && a > 0 && a < Math.hypot(...t.pos.map((v, i) => v - EYE[i])); }); };
  const target = (pos, r, extra = {}) => { const t = { pos, r, show: 0, glow: 0, born: W.time, from: [W.yaw / RAD, W.pitch / RAD], ...extra }; W.targets.push(t); return t; };
  const burst = (pos, power) => { W.bursts.push({ pos: [...pos], age: 0, power }); if (W.bursts.length > 6) W.bursts.shift(); };
  const warm = (v) => { W.heat = clamp(W.heat + v); };

  const spawn = (id) => {
    const [cy, cp] = [W.yaw / RAD, W.pitch / RAD];
    if (id === "flick") { let y, p, n = 0; do { y = rnd(-33, 33); p = rnd(-5, 17); } while (Math.hypot(y - cy, p - cp) < 11 && n++ < 40); target(aimAt(y, p, 11), .43); }
    if (id === "micro") { let y, p, n = 0; do { const a = rnd(0, 6.283), d = rnd(3, 8); y = cy + Math.cos(a) * d; p = cp + Math.sin(a) * d * .7; } while ((Math.abs(y) > 22 || p < -4 || p > 13) && n++ < 40); target(aimAt(clamp(y, -22, 22), clamp(p, -4, 13), 11), .235); }
    if (id === "track") target(aimAt(0, 3, 10), .52, { y: 0, v: 0, want: 30, next: 0, hop: -9 });
    if (id === "peek") { const c = Math.floor(rnd(0, 3)), side = Math.random() < .5 ? -1 : 1; drill.r.seen++; target([WALLS[c][0], 1.75, WALLS[c][2] - .9], .4, { wall: c, side, life: 1.2 }); }
  };
  const begin = (id, secs) => { W.targets = []; W.covers = id === "peek" ? WALLS : []; drill = { id, left: secs, secs, r: fresh(), wait: 0, tick: 0 }; if (id !== "peek") spawn(id); };

  const shoot = () => {
    if (!drill || drill.id === "track" || drill.ready > 0) return false; const r = drill.r; r.shots++;
    const t = W.targets.find((t) => miss(t) < t.r && !covered(t));
    if (t) { const ms = (W.time - t.born) * 1000, [ty] = angles(t.pos), side = ty < t.from[0] ? r.left : r.right; r.hits++; r.time += ms; if (!t.missed) { side[0] += ms; side[1]++; } burst(t.pos, 1); warm(.075); Sound.hit(W.heat); W.targets.splice(W.targets.indexOf(t), 1); if (drill.id === "peek") drill.wait = rnd(.35, .8); else spawn(drill.id); hud(); return true; }
    // Where did the miss land, short of the target or past it?
    const g = W.targets[0]; if (g) g.missed = true; if (g && drill.id !== "peek") { const [ty, tp] = angles(g.pos), vx = ty - g.from[0], vy = tp - g.from[1], d2 = vx * vx + vy * vy, k = ((W.yaw / RAD - g.from[0]) * vx + (W.pitch / RAD - g.from[1]) * vy) / d2; if (Math.hypot(ty - W.yaw / RAD, tp - W.pitch / RAD) < 9) k > 1 ? r.past++ : r.short++; }
    warm(-.11); Sound.miss(); hud(); return false;
  };

  const step = (dt) => {
    W.time += dt; for (const b of W.bursts) b.age += dt; while (W.bursts.length && W.bursts[0].age > 1.3) W.bursts.shift();
    if (!drill) return;
    for (const t of [...W.targets]) {
      const a = W.time - t.born; t.show = t.r * (.55 + .45 * ease(a / .1)); t.glow = ease(a / .07);
      if (drill.id === "track") {
        if (W.time > t.next) { t.want = (Math.random() < .72 ? -Math.sign(t.want || 1) : Math.sign(t.want || 1)) * rnd(17, 39); t.next = W.time + rnd(.45, 1.35); if (Math.random() < .25 && W.time - t.hop > 1.1) t.hop = W.time; }
        if (Math.abs(t.y) > 27) t.want = -Math.sign(t.y) * Math.abs(t.want); t.v += clamp(t.want - t.v, -190 * dt, 190 * dt); t.y += t.v * dt;
        const h = (W.time - t.hop) / .75, hop = h > 0 && h < 1 ? 7 * 4 * h * (1 - h) : 0; t.pos = aimAt(t.y, 3 + 1.4 * Math.sin(W.time * .9) + hop, 10);
        if (!(drill.ready > 0)) { drill.r.time += dt * 1000; if (miss(t) < t.r) { drill.r.on += dt * 1000; warm(dt * .22); drill.tick += dt; if (drill.tick > .1) { drill.tick = 0; Sound.tick(W.heat); } t.glow = 1; } else { warm(-dt * .2); t.glow = .72; } }
      }
      if (drill.id === "peek") { const out = ease(a / .16) * (1 - ease((a - t.life + .16) / .16)), c = WALLS[t.wall]; t.pos = [c[0] + t.side * 1.42 * out, 1.75, c[2] - .55]; t.show = t.r; if (a > t.life) { W.targets.splice(W.targets.indexOf(t), 1); drill.wait = rnd(.35, .8); warm(-.08); Sound.miss(); } }
    }
    if (drill.ready > 0) return;
    if (drill.id === "peek" && !W.targets.length) { drill.wait -= dt; if (drill.wait <= 0) spawn("peek"); }
    if (drill.id !== "track") warm(-dt * .035);
    drill.left -= dt; if (drill.left <= 0) finish();
  };

  // ---- the little autopilot that plays behind the menu ----
  const autopilot = (dt) => {
    if (!drill || !W.targets.length) return; const t = W.targets[0], [ty, tp] = angles(t.pos); if (!bot || bot.t !== t) bot = { t, a: 0, y: W.yaw / RAD, p: W.pitch / RAD, d: rnd(.34, .5), ox: rnd(-.5, .5), oy: rnd(-.4, .4) };
    bot.a += dt; if (drill.id === "track") { const k = 1 - Math.exp(-dt * 9); W.yaw += (ty * RAD - W.yaw) * k; W.pitch += (tp * RAD - W.pitch) * k; return; }
    const k = ease(Math.pow(clamp(bot.a / bot.d), .8)); W.yaw = (bot.y + (ty + bot.ox - bot.y) * k) * RAD; W.pitch = (bot.p + (tp + bot.oy - bot.p) * k) * RAD; if (bot.a > bot.d + .07) shoot();
  };
  const attract = () => { begin(ORDER[Math.floor(rnd(0, 4))], 14); W.heat = Math.max(.3, W.heat); };

  // ---- sound, all made here ----
  const Sound = (() => {
    let ctx, out, noise; const on = () => { if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.connect(ctx.destination); noise = ctx.createBuffer(1, 4410, 44100); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; } ctx.resume(); out.gain.value = (set.volume / 100) ** 1.6; };
    const live = () => ctx && mode !== "home" && set.volume > 0, note = (f, to, len, v, type = "sine") => { const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + len); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + len); o.connect(g).connect(out); o.start(n); o.stop(n + len); };
    const tap = (v, f) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = "bandpass"; b.frequency.value = f; g.gain.value = v; s.connect(b).connect(g).connect(out); s.start(); };
    return { on, hit: (h) => { if (live()) { tap(.5, 3200); note(430 + 520 * h, 640 + 800 * h, .11, .34, "triangle"); } }, miss: () => { if (live()) { tap(.25, 500); note(150, 70, .12, .22); } }, tick: (h) => { if (live()) note(520 + 500 * h, 560 + 520 * h, .05, .1, "triangle"); }, beep: (f) => { if (live()) note(f, f, .12, .25, "triangle"); } };
  })();

  // ---- screens ----
  const show = (m) => { mode = m; document.body.dataset.mode = m; for (const s of document.querySelectorAll("[data-screen]")) s.hidden = !s.dataset.screen.split(" ").includes(m); };
  const hud = () => { if (!drill) return; const r = drill.r; $("time").textContent = Math.max(0, Math.ceil(drill.left)); $("drill").textContent = DRILLS[drill.id].name; $("live").textContent = drill.id === "track" ? `On target ${Math.round(100 * r.on / Math.max(1, r.time))}%` : drill.id === "peek" ? `Hit ${r.hits} of ${Math.max(r.seen - W.targets.length, r.hits)}` : r.shots ? `${r.hits} hit, ${Math.round(100 * r.hits / r.shots)}% accurate` : "0 hit"; };
  const heatBar = () => { $("heat").style.transform = `scaleY(${.02 + .98 * W.heat})`; };
  const lock = async () => {
    Sound.on(); const c = View.canvas, held = () => document.pointerLockElement === c; if (held()) return true;
    // Raw input first, so Windows mouse acceleration stays out of it. Some browsers only offer the plain kind.
    for (const opt of [{ unadjustedMovement: true }, undefined]) { try { await c.requestPointerLock(opt); } catch (e) { lock.error = `${e.name}: ${e.message}`; if (e.name === "NotSupportedError") continue; return false; } break; }
    for (let i = 0; i < 20 && !held(); i++) await new Promise((r) => setTimeout(r, 25)); return held();
  };
  const begun = async (fn) => { if (await lock()) fn(); else $("nolock").hidden = false; };

  const card = (id) => { begin(id, run.secs); drill.ready = 3; drill.beep = 4; W.yaw *= .2; W.pitch = 0; W.targets = []; if (id === "track") spawn(id); $("cardname").textContent = DRILLS[id].name; $("cardhow").textContent = DRILLS[id].how; $("cardstep").textContent = run.list.length > 1 ? `Drill ${run.at + 1} of ${run.list.length}` : "Practice"; show("play"); $("card").hidden = false; hud(); };
  const start = (list, secs) => { $("nolock").hidden = true; run = { list, secs, at: 0, parts: {} }; W.heat = .12; card(list[0]); };
  const finish = () => {
    if (mode === "home") return attract();
    run.parts[drill.id] = { ...drill.r, score: Math.round(clamp(DRILLS[drill.id].score(drill.r), 0, 100)) }; run.at++;
    if (run.at < run.list.length) return card(run.list[run.at]);
    drill = null; W.targets = []; W.covers = []; document.exitPointerLock?.(); results();
  };
  const tips = (p) => {
    const out = [], a = [p.flick, p.micro].filter(Boolean), sum = (k) => a.reduce((n, r) => n + r[k], 0), past = sum("past"), short = sum("short"), n = past + short;
    if (n >= 8 && past / n >= .62) out.push(`${Math.round(100 * past / n)}% of your misses went past the target. Ease off at the end of each flick. If it keeps happening for days, try a slightly lower sensitivity.`);
    if (n >= 8 && short / n >= .62) out.push(`${Math.round(100 * short / n)}% of your misses stopped short. Commit to the full movement before you click.`);
    const f = p.flick; if (f && f.left[1] >= 10 && f.right[1] >= 10) { const l = f.left[0] / f.left[1], r = f.right[0] / f.right[1], d = Math.abs(l - r) / Math.min(l, r); if (d > .2) out.push(`You're ${Math.round(d * 100)}% slower flicking ${l > r ? "left" : "right"}. Check your arm has room on that side.`); }
    const acc = sum("shots") ? sum("hits") / sum("shots") : 1; if (!out.length && acc < .7) out.push(`You hit ${Math.round(acc * 100)}% of your clicks. Slow down a touch: a hit is always faster than a miss and a hit.`);
    if (p.track && p.track.score < 45) out.push("In tracking, watch the target and not your crosshair. Match its speed first, then correct.");
    if (p.peek && p.peek.seen >= 6 && p.peek.hits / p.peek.seen < .55) out.push("For peeks, rest your aim beside the cover, where they'll appear, instead of in the middle of it.");
    return out.length ? out.slice(0, 2) : ["Nothing stood out as a weak spot. Go queue while you're warm."];
  };
  const bars = (el, runs) => { el.replaceChildren(...runs.slice(-14).map((r) => { const b = document.createElement("i"), d = new Date(r.t); b.style.height = `${Math.max(4, r.score)}%`; b.style.setProperty("--h", r.score); b.title = `${r.score}\u00b0 on ${d.toLocaleDateString()}`; return b; })); el.setAttribute("aria-label", `Your last ${Math.min(14, runs.length)} scores: ${runs.slice(-14).map((r) => r.score).join(", ")}`); };
  const results = () => {
    const ids = Object.keys(run.parts), full = ids.length === ORDER.length, score = Math.round(ids.reduce((n, i) => n + run.parts[i].score, 0) / ids.length), best = load("best", {}), runs = load("runs", []), was = full ? Math.max(0, ...runs.map((r) => r.score)) : best[ids[0]] || 0;
    for (const i of ids) best[i] = Math.max(best[i] || 0, run.parts[i].score); save("best", best); if (full) { runs.push({ t: Date.now(), score }); save("runs", runs.slice(-60)); }
    W.heat = score / 100; heatBar(); $("score").textContent = `${score}\u00b0`; const prev = full ? runs.slice(-8, -1) : [], avg = prev.length ? Math.round(prev.reduce((n, r) => n + r.score, 0) / prev.length) : 0;
    $("verdict").textContent = !was ? "That's your first score. Beat it tomorrow." : score > was ? `New best. Your old one was ${was}\u00b0.` : prev.length ? score > avg ? `Hotter than your usual ${avg}\u00b0.` : score === avg ? `Right on your usual ${avg}\u00b0.` : `Your usual is ${avg}\u00b0. One more round might help.` : `Your best is ${was}\u00b0.`;
    $("parts").replaceChildren(...ids.map((i) => { const p = run.parts[i], li = document.createElement("li"); li.innerHTML = `<b></b><span class="bar"><i></i></span><strong></strong><small></small>`; li.querySelector("b").textContent = DRILLS[i].name; li.querySelector("i").style.width = `${Math.max(2, p.score)}%`; li.querySelector("strong").textContent = `${p.score}\u00b0`; li.querySelector("small").textContent = DRILLS[i].stat(p) + (i === "track" || !p.shots ? "" : `, ${Math.round(100 * p.hits / p.shots)}% accurate`); return li; }));
    $("tips").replaceChildren(...tips(run.parts).map((t) => { const e = document.createElement("p"); e.textContent = t; return e; })); $("pasttitle").hidden = $("past").hidden = !full || runs.length < 2; bars($("past"), runs); show("done"); $("again").focus();
  };
  const home = () => { drill = null; run = null; bot = null; const runs = load("runs", []), best = load("best", {}); $("history").hidden = !runs.length; if (runs.length) { bars($("homebars"), runs); $("bestline").textContent = `Best ${Math.max(...runs.map((r) => r.score))}\u00b0, last ${runs.at(-1).score}\u00b0`; } for (const b of document.querySelectorAll("[data-drill]")) b.querySelector("small").textContent = best[b.dataset.drill] ? `Best ${best[b.dataset.drill]}\u00b0` : DRILLS[b.dataset.drill].how; show("home"); attract(); };
  const pause = () => { if (mode === "play") show("pause"); else if (mode === "check") home(); };
  const turned = () => { $("deg").textContent = `${Math.round(Math.abs(W.yaw) / RAD)}\u00b0`; };

  // ---- settings ----
  const cm = () => 360 / (set.dpi * GAMES[set.game][0] * set.sens * set.tune / 100) * 2.54;
  const apply = () => { $("senslabel").textContent = GAMES[set.game][1]; const v = cm(), ok = isFinite(v) && v > 0; $("cm").textContent = ok ? `A full turn takes ${v.toFixed(1)} cm of mouse movement.` : "Enter your DPI and sensitivity."; $("go").disabled = !ok; W.map = +set.map; save("settings", set); };
  for (const k of ["game", "dpi", "sens", "tune", "volume", "map"]) { const e = $(k); e.value = set[k]; e.addEventListener("input", () => { const n = k === "game" ? e.value : parseFloat(e.value); if (k === "game" && e.value !== set.game) { const keep = GAMES[set.game][0] * set.sens; set.game = n; set.sens = +(keep / GAMES[n][0]).toFixed(3); $("sens").value = set.sens; } else if (k === "game" || (isFinite(n) && (n > 0 || k === "map" || k === "volume"))) set[k] = n; else set[k] = NaN; if (k === "volume") Sound.on(); apply(); }); }

  // ---- input ----
  document.addEventListener("mousemove", (e) => { if (document.pointerLockElement && (mode === "play" || mode === "check")) look(e.movementX, e.movementY); });
  document.addEventListener("mousedown", (e) => { if (e.button === 0 && mode === "play" && document.pointerLockElement) shoot(); });
  document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement) pause(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(); document.exitPointerLock?.(); } });
  $("go").onclick = () => begun(() => start(ORDER, 45)); $("again").onclick = () => begun(() => start(run.list, run.secs)); $("resume").onclick = async () => { if (await lock()) { show("play"); $("card").hidden = !(drill.ready > 0); last = performance.now(); } else $("wait").hidden = false; }; $("quit").onclick = $("tohome").onclick = home;
  for (const b of document.querySelectorAll("[data-drill]")) b.onclick = () => begun(() => start([b.dataset.drill], 60));
  $("check").onclick = () => begun(() => { drill = null; W.covers = []; W.targets = []; W.yaw = W.pitch = 0; W.heat = .2; target(aimAt(0, 0, 11), .3); W.targets[0].show = .3; W.targets[0].glow = 1; $("cmcheck").textContent = cm().toFixed(1); turned(); show("check"); });

  // ---- main loop ----
  const frame = (now) => {
    const ms = now - last, dt = Math.min(.05, ms / 1000); last = now; View.pace(ms);
    if (mode === "home") { autopilot(dt); step(dt); W.shift = innerWidth > 900 ? .42 : 0; } else W.shift = 0;
    if (mode === "play") {
      if (drill.ready > 0) { drill.ready -= dt; const n = Math.ceil(drill.ready); if (n !== drill.beep && n >= 0) { drill.beep = n; if (n > 0) Sound.beep(440); } $("count").textContent = Math.max(1, n); if (drill.ready <= 0) { $("card").hidden = true; Sound.beep(880); if (drill.id !== "peek" && !W.targets.length) spawn(drill.id); for (const t of W.targets) t.born = W.time; } }
      step(dt); if (mode === "play") hud(); heatBar();
    } else if (mode !== "home" && mode !== "pause") W.time += dt;
    View.draw(W); requestAnimationFrame(frame);
  };
  if (!View) { document.body.dataset.mode = "none"; $("nogl").hidden = false; } else { apply(); home(); requestAnimationFrame(frame); }
  window.heatcheck = { W, lock, look, shoot, start, step, angles, get mode() { return mode; }, get drill() { return drill; }, get run() { return run; } };
}
