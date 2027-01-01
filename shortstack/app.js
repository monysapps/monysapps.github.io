// Shortstack: the editor.
{
  const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), W = 1080, H = 1920;
  const video = $("video"), preview = $("preview"), pctx = preview.getContext("2d", { alpha: false }), frame = $("frame");
  const S = { layout: "stack", split: 36, face: { x: .13, y: .2, w: .24 }, game: { x: .5, y: .5, w: 1 }, start: 0, end: 1, text: "", style: "fat", colour: "#ffffff", textY: .36, textFor: "all", fps: 60, sound: "0", zone: false };
  let file = null, clip = null, ready = false, job = null, result = null, vw = 16, vh = 9;

  // ---- layouts: where each piece goes, as [x, y, w, h] in the finished video ----
  const slots = () => { const f = Math.round(H * S.split / 100 / 2) * 2; return { stack: { face: [0, 0, W, f], game: [0, f, W, H - f] }, full: { game: [0, 0, W, H] }, bubble: { game: [0, 0, W, H], face: [W / 2 - 210, 300, 420, 420] }, fit: { game: [0, 0, W, 0] } }[S.layout]; };
  const shape = (k) => { const s = slots()[k]; return s && s[3] ? s[2] / s[3] : null; };
  const crop = (k) => { const a = shape(k), b = S[k], ar = vw / vh; if (!a) return [0, 0, vw, vh]; const max = Math.min(1, a / ar), w = clamp(b.w, .06, max), h = w * ar / a; b.w = w; b.x = clamp(b.x, w / 2, 1 - w / 2); b.y = clamp(b.y, h / 2, 1 - h / 2); return [(b.x - w / 2) * vw, (b.y - h / 2) * vh, w * vw, h * vh]; };
  const FONTS = { fat: ["'Bagel Fat One'", 400, 1], tall: ["Anton", 400, 1.02], plain: ["Onest", 800, 1.04] };

  const soft = new OffscreenCanvas(54, 96), sctx = soft.getContext("2d", { alpha: false });
  const lines = (c, text, size, max) => { const out = []; for (const row of text.split("\n")) { let line = ""; for (const word of row.split(/\s+/).filter(Boolean)) { const next = line ? `${line} ${word}` : word; if (line && c.measureText(next).width > max) { out.push(line); line = word; } else line = next; } if (line) out.push(line); } return out; };
  const caption = (c, time) => {
    const text = S.text.trim(); if (!text || (S.textFor !== "all" && time > +S.textFor)) return; const [font, weight, gap] = FONTS[S.style], up = S.style === "tall" ? text.toUpperCase() : text; let size = 132, rows; const max = 800;
    do { c.font = `${weight} ${size}px ${font}, "Segoe UI Emoji", sans-serif`; rows = lines(c, up, size, max); size -= 6; } while (size > 54 && (rows.length > 3 || rows.some((r) => c.measureText(r).width > max))); size += 6;
    const lh = size * gap * 1.08, tall = lh * rows.length, cy = clamp(S.textY * H, tall / 2 + 30, H - tall / 2 - 30); const cx = W / 2; c.save(); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    rows.forEach((r, i) => { const y = cy - tall / 2 + lh * (i + .5); if (S.style === "plain") { const w = c.measureText(r).width + size * .7; c.fillStyle = S.colour; c.beginPath(); c.roundRect(cx - w / 2, y - lh / 2 - 1, w, lh + 2, size * .2); c.fill(); } });
    rows.forEach((r, i) => { const y = cy - tall / 2 + lh * (i + .5) + size * .03; if (S.style === "plain") { c.fillStyle = S.colour === "#1b1446" ? "#fff" : "#1b1446"; c.fillText(r, cx, y); } else { c.strokeStyle = S.colour === "#1b1446" ? "#fff" : "#150f38"; c.lineWidth = size * .2; c.strokeText(r, cx, y); c.fillStyle = S.colour; c.fillText(r, cx, y); } }); c.restore();
  };
  // Draws one finished frame. The preview and the export both use this, so what you see is what you get.
  const draw = (c, src, time) => {
    const k = c.canvas.width / W, s = slots(); c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = "#150f38"; c.fillRect(0, 0, W, H);
    if (S.layout === "fit") { const h = W * vh / vw, w0 = Math.min(vw, vh * 9 / 16); sctx.filter = "blur(3px) brightness(.7)"; sctx.drawImage(src, (vw - w0) / 2, 0, w0, vh, -4, -7, 62, 110); sctx.filter = "none"; c.drawImage(soft, 0, 0, W, H); c.drawImage(src, 0, 0, vw, vh, 0, (H - h) / 2, W, h); }
    else { c.drawImage(src, ...crop("game"), ...s.game); if (s.face && S.layout === "stack") c.drawImage(src, ...crop("face"), ...s.face); if (S.layout === "bubble") { const [x, y, w] = s.face; c.save(); c.beginPath(); c.arc(x + w / 2, y + w / 2, w / 2, 0, 7); c.fillStyle = "#ffc629"; c.fill(); c.beginPath(); c.arc(x + w / 2, y + w / 2, w / 2 - 12, 0, 7); c.clip(); c.drawImage(src, ...crop("face"), x, y, w, w); c.restore(); } }
    caption(c, time);
  };

  // ---- preview ----
  const time = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  const paint = () => { if (!ready || job) return; if (video.readyState >= 2) draw(pctx, video, video.currentTime - S.start); const f = (video.currentTime) / video.duration; $("head").style.left = `${f * 100}%`; $("clock").textContent = `${time(Math.max(0, video.currentTime - S.start))} / ${time(S.end - S.start)}`; };
  const loop = () => { if (ready && !job) { if (!video.paused && video.currentTime >= S.end - .02) video.currentTime = S.start; paint(); } requestAnimationFrame(loop); };
  const boxes = () => { for (const k of ["face", "game"]) { const e = $(`box-${k}`), on = !!shape(k); e.hidden = !on; if (!on) continue; const [x, y, w, h] = crop(k); Object.assign(e.style, { left: `${x / vw * 100}%`, top: `${y / vh * 100}%`, width: `${w / vw * 100}%`, height: `${h / vh * 100}%` }); } $("frame").classList.toggle("noboxes", S.layout === "fit"); };
  const trims = () => { const d = video.duration || 1; $("range").style.left = `${S.start / d * 100}%`; $("range").style.right = `${100 - S.end / d * 100}%`; line.style.setProperty("--a", `${S.start / d * 100}%`); line.style.setProperty("--b", `${S.end / d * 100}%`); for (const [id, v] of [["from", S.start], ["to", S.end]]) { $(id).setAttribute("aria-valuemax", d.toFixed(1)); $(id).setAttribute("aria-valuenow", v.toFixed(1)); $(id).setAttribute("aria-valuetext", time(v)); } const n = S.end - S.start; $("length").textContent = `${n.toFixed(1)} seconds${n > 180 ? ". YouTube Shorts stop at 3 minutes." : ""}`; };
  const sync = () => {
    for (const b of document.querySelectorAll("[data-layout]")) b.setAttribute("aria-pressed", b.dataset.layout === S.layout); for (const b of document.querySelectorAll("[data-colour]")) b.setAttribute("aria-pressed", b.dataset.colour === S.colour);
    const face = !!slots().face; $("corners").hidden = !face; $("splitrow").hidden = S.layout !== "stack"; $("split").value = S.split; $("textopts").hidden = !S.text.trim(); $("zone").hidden = !S.zone; $("hint").textContent = S.layout === "fit" ? "Your whole clip fits across the middle, so there's nothing to crop." : face ? "Drag the boxes over your clip. Pull a corner to zoom in." : "Drag the box to what matters. Pull a corner to zoom in.";
    boxes(); trims(); paint(); stale();
  };
  const stale = () => { if (result) { URL.revokeObjectURL(result.url); result = null; $("done").hidden = true; } };

  // ---- opening a clip ----
  const say = (t) => { $("problem").textContent = t; $("problem").hidden = !t; $("problem2").textContent = t; $("problem2").hidden = !t; };
  const load = async (f) => {
    if (!f || job) return; say(""); stale(); if (!Video.ok) return say("This browser can't make videos yet. Try the latest Chrome or Edge on a computer.");
    ready = false; file = f; if (video.src) URL.revokeObjectURL(video.src); document.body.classList.add("busy"); video.src = URL.createObjectURL(f);
    const fine = await new Promise((r) => { video.onloadeddata = () => r(true); video.onerror = () => r(false); setTimeout(() => r(video.readyState >= 2), 15000); });
    if (!fine || !video.videoWidth) { document.body.classList.remove("busy"); video.removeAttribute("src"); return say(/\.(mkv|avi|flv|wmv)$/i.test(f.name) ? "Your browser can't open this kind of file. Save or convert it as an MP4 first. In OBS, that's File, then Remux Recordings." : "Your browser couldn't open that video. An MP4 works best."); }
    if (!isFinite(video.duration)) { video.currentTime = 1e7; await new Promise((r) => { video.onseeked = r; setTimeout(r, 4000); }); video.onseeked = null; }
    clip = await Video.open(f).catch(() => null); vw = video.videoWidth; vh = video.videoHeight; const d = video.duration; S.end = d; S.start = d > 90 ? d - 30 : 0; S.game = { x: .5, y: .5, w: 1 }; frame.style.aspectRatio = `${vw} / ${vh}`; frame.style.setProperty("--ar", vw / vh);
    const many = clip?.audio?.length || 0; $("soundrow").hidden = many < 1 && !!clip; $("sound").replaceChildren(...Array.from({ length: Math.max(1, many) }, (_, i) => new Option(many > 1 ? `Track ${i + 1}` : "On", i)), new Option("Off", "none")); S.sound = "0";
    video.currentTime = S.start + .01; video.muted = false; ready = true; document.body.classList.remove("busy"); document.body.classList.add("editing"); $("name").textContent = f.name; sync(); scrollTo(0, 0); strip(); $("play").focus({ preventScroll: true });
    if (vw / vh < 1.2) say("This clip is already tall or square, so there may not be much to stack. It works best with normal widescreen gameplay.");
  };
  const strip = async () => { const mine = file, v = document.createElement("video"); v.muted = true; v.preload = "auto"; v.src = video.src; const c = $("strip"), x = c.getContext("2d"), n = 12; c.width = n * 96; c.height = 54; await new Promise((r) => { v.onloadeddata = r; setTimeout(r, 5000); }); for (let i = 0; i < n && file === mine; i++) { v.currentTime = video.duration * (i + .5) / n; await new Promise((r) => { v.onseeked = r; setTimeout(r, 2500); }); const s = Math.max(96 / vw, 54 / vh); x.drawImage(v, (vw - 96 / s) / 2, (vh - 54 / s) / 2, 96 / s, 54 / s, i * 96, 0, 96, 54); } v.removeAttribute("src"); v.load(); };

  // ---- dragging things ----
  const drag = (el, on) => el.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); el.focus?.({ preventScroll: true }); const go = on(e), move = (m) => go(m), up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); }; addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); });
  for (const k of ["face", "game"]) {
    const e = $(`box-${k}`);
    drag(e, (d) => { const r = frame.getBoundingClientRect(), b = { ...S[k] }; return (m) => { S[k].x = b.x + (m.clientX - d.clientX) / r.width; S[k].y = b.y + (m.clientY - d.clientY) / r.height; sync(); }; });
    for (const g of e.querySelectorAll("i")) drag(g, (d) => { const r = frame.getBoundingClientRect(), b = { ...S[k] }, sx = g.dataset.x === "1" ? 1 : -1, sy = g.dataset.y === "1" ? 1 : -1, h0 = b.w * (vw / vh) / shape(k), ax = b.x - sx * b.w / 2, ay = b.y - sy * h0 / 2; return (m) => { const a = shape(k), ar = vw / vh, px = (m.clientX - r.left) / r.width, py = (m.clientY - r.top) / r.height, w = clamp(Math.max((px - ax) * sx, (py - ay) * sy * a / ar), .06, Math.min(1, a / ar, sx > 0 ? 1 - ax : ax, (sy > 0 ? 1 - ay : ay) * a / ar)); S[k] = { w, x: ax + sx * w / 2, y: ay + sy * w * ar / a / 2 }; sync(); }; });
    e.addEventListener("keydown", (ev) => { const st = ev.shiftKey ? .05 : .01, m = { ArrowLeft: ["x", -st], ArrowRight: ["x", st], ArrowUp: ["y", -st], ArrowDown: ["y", st], "+": ["w", st], "=": ["w", st], "-": ["w", -st] }[ev.key]; if (m) { ev.preventDefault(); S[k][m[0]] += m[1]; sync(); } });
  }
  const line = $("line"), at = (e) => { const r = line.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * video.duration; };
  const setTrim = (id, v) => { if (id === "from") { S.start = clamp(v, 0, S.end - .5); video.currentTime = S.start; } else { S.end = clamp(v, S.start + .5, video.duration); video.currentTime = Math.max(S.start, S.end - .05); } sync(); };
  for (const id of ["from", "to"]) { drag($(id), () => { video.pause(); return (m) => setTrim(id, at(m)); }); $(id).addEventListener("keydown", (e) => { const d = { ArrowLeft: -.1, ArrowRight: .1, PageDown: -1, PageUp: 1 }[e.key]; if (d) { e.preventDefault(); video.pause(); setTrim(id, (id === "from" ? S.start : S.end) + d * (e.shiftKey ? 10 : 1)); } }); }
  drag(line, (d) => { const go = (m) => { video.currentTime = clamp(at(m), S.start, S.end); }; go(d); return go; });
  drag(preview, (d) => { if (!S.text.trim()) { toggle(); return () => {}; } const r = preview.getBoundingClientRect(), y = S.textY; return (m) => { S.textY = clamp(y + (m.clientY - d.clientY) / r.height, .05, .95); sync(); }; });

  // ---- controls ----
  const toggle = () => { if (!ready || job) return; if (video.paused) { if (video.currentTime < S.start || video.currentTime >= S.end - .05) video.currentTime = S.start; video.play(); } else video.pause(); };
  video.onplay = video.onpause = () => { $("play").textContent = video.paused ? "Play" : "Pause"; }; $("play").onclick = toggle;
  for (const b of document.querySelectorAll("[data-layout]")) b.onclick = () => { const was = shape("face"), tall = was && S.face.w * (vw / vh) / was; S.layout = b.dataset.layout; if (tall && shape("face")) { const y = S.face.y - tall / 2, w = Math.min(S.face.w * 1.5, tall * shape("face") / (vw / vh)); S.face.w = w; S.face.y = y + tall / 2; } if (S.layout === "stack") S.textY = S.split / 100; if (S.layout === "fit") S.textY = .25; if (S.layout === "full") S.textY = .24; if (S.layout === "bubble") S.textY = .45; sync(); };
  for (const b of document.querySelectorAll("[data-corner]")) b.onclick = () => { const [x, y] = b.dataset.corner.split(" ").map(Number), w = S.face.w = S.layout === "bubble" ? .165 : .24; S.face.x = x ? 1 - w / 2 : w / 2; const h = w * (vw / vh) / shape("face"); S.face.y = y === 1 ? 1 - h / 2 : y ? .5 : h / 2; sync(); };
  for (const b of document.querySelectorAll("[data-colour]")) b.onclick = () => { S.colour = b.dataset.colour; sync(); };
  $("split").oninput = (e) => { const near = Math.abs(S.textY - S.split / 100) < .03; S.split = +e.target.value; if (near) S.textY = S.split / 100; sync(); };
  $("text").oninput = (e) => { S.text = e.target.value; sync(); }; for (const k of ["style", "textFor", "sound"]) $(k).onchange = (e) => { S[k] = e.target.value; sync(); }; $("fps").onchange = (e) => { S.fps = +e.target.value; sync(); }; $("showzone").onchange = (e) => { S.zone = e.target.checked; sync(); };
  for (const id of ["pick", "pick2"]) $(id).onclick = () => $("file").click(); $("file").onchange = (e) => { load(e.target.files[0]); e.target.value = ""; };
  $("sample").onclick = async () => { document.body.classList.add("busy"); try { const r = await fetch("sample.mp4"); if (!r.ok) throw 0; await load(new File([await r.blob()], "Sample clip.mp4", { type: "video/mp4" })); document.querySelector('[data-corner="0 0"]').click(); } catch { document.body.classList.remove("busy"); say("The sample clip didn't load. Check your connection and try again."); } };
  let depth = 0; addEventListener("dragenter", (e) => { e.preventDefault(); depth++; document.body.classList.add("over"); }); addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; document.body.classList.remove("over"); } }); addEventListener("dragover", (e) => e.preventDefault()); addEventListener("drop", (e) => { e.preventDefault(); depth = 0; document.body.classList.remove("over"); load([...e.dataTransfer.files].find((f) => f.type.startsWith("video/") || /\.(mp4|mov|webm|mkv|m4v|avi|flv|wmv)$/i.test(f.name)) || e.dataTransfer.files[0]); });
  addEventListener("keydown", (e) => { if (e.key === " " && ready && !/^(BUTTON|INPUT|TEXTAREA|SELECT|A|SUMMARY)$/.test(document.activeElement.tagName)) { e.preventDefault(); toggle(); } });

  // ---- making the video ----
  const working = (on) => { document.body.classList.toggle("working", on); $("make").firstElementChild.textContent = on ? "Stop" : "Make my video"; $("bar").style.transform = "scaleX(0)"; for (const e of document.querySelectorAll(".tools, .source, #pick2")) e.inert = on; };
  const make = async () => {
    if (job) return job.abort(); if (!ready) return; say(""); stale(); video.pause(); job = new AbortController(); working(true); const t0 = performance.now(), back = video.currentTime, mute = video.muted; let shown = 0;
    try {
      await Promise.all(Object.values(FONTS).map(([f, w]) => document.fonts.load(`${w} 80px ${f}`, S.text || "A"))); const quick = await Video.canDecode(clip); $("status").textContent = quick ? "Making your video\u2026" : "Making your video. Keep this tab open: this file has to play through once.";
      const r = await Video.make({ file, clip, video, start: S.start, end: S.end, fps: S.fps, sound: S.sound, signal: job.signal, draw, progress: (p) => { const now = performance.now(); if (now - shown < 90 && p < 1) return; shown = now; $("bar").style.transform = `scaleX(${p})`; $("status").textContent = `${Math.round(p * 100)}%${quick ? "" : ". Keep this tab open."}`; } });
      const url = URL.createObjectURL(r.blob), name = `${file.name.replace(/\.[^.]+$/, "")} (short).mp4`; result = { url, blob: r.blob, secs: (performance.now() - t0) / 1000, quick, frames: r.frames }; $("save").href = url; $("save").download = name; $("status").textContent = ""; $("about").textContent = `${(r.blob.size / 1048576).toFixed(r.blob.size < 1e7 ? 1 : 0)} MB, 1080 by 1920, ${S.fps} frames a second.${r.silent ? " We couldn't copy the sound from this file." : ""}`; $("done").hidden = false; $("watch").src = url; $("save").focus();
    } catch (e) { $("status").textContent = ""; if (e.name !== "AbortError") { console.error(e); say(e.message === "no-encoder" ? "This browser can't make MP4 videos. Try the latest Chrome or Edge on a computer." : "Something went wrong making that video. Try a shorter piece, or save the clip as an MP4 and open it again."); } }
    job = null; working(false); video.muted = mute; video.currentTime = back;
  };
  $("make").onclick = make; $("redo").onclick = () => { stale(); $("make").focus(); };
  document.fonts.ready.then(() => Promise.all(Object.values(FONTS).map(([f, w]) => document.fonts.load(`${w} 80px ${f}`)))).then(paint, () => {});
  if (!Video.ok) say("Shortstack needs a newer browser. Try the latest Chrome or Edge on a computer.");
  requestAnimationFrame(loop); window.shortstack = { S, load, make, draw, sync, get result() { return result; }, get ready() { return ready; }, get clip() { return clip; } };
}
