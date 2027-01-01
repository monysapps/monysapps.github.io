// Shortstack's video engine: opens MP4 clips, hands out frames, and writes a finished MP4. Nothing is uploaded anywhere.
const Video = (() => {
  const text = (b, p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
  const view = (b) => { const d = new DataView(b.buffer, b.byteOffset, b.byteLength); return { u8: (p) => b[p], u16: (p) => d.getUint16(p), u32: (p) => d.getUint32(p), i32: (p) => d.getInt32(p), u64: (p) => Number(d.getBigUint64(p)), i64: (p) => Number(d.getBigInt64(p)), b }; };
  const kids = (v, s, e) => { const out = []; while (s + 8 <= e) { let n = v.u32(s), h = 8; if (n === 1) { n = v.u64(s + 8); h = 16; } if (n === 0) n = e - s; if (n < h) break; out.push({ type: text(v.b, s + 4), at: s, s: s + h, e: Math.min(e, s + n) }); s += n; } return out; };
  const breathe = (() => { const c = new MessageChannel(), q = []; c.port1.onmessage = () => q.shift()?.(); return () => new Promise((r) => { q.push(r); c.port2.postMessage(0); }); })();
  const hex = (n) => n.toString(16).padStart(2, "0");

  const codecOf = (type, v, cfg) => {
    if (!cfg) return null; const s = cfg.s, b = v.b;
    if (type === "avc1" || type === "avc3") return `avc1.${hex(b[s + 1])}${hex(b[s + 2])}${hex(b[s + 3])}`;
    if (type === "hvc1" || type === "hev1") { const p = b[s + 1]; let compat = v.u32(s + 2), r = 0; for (let i = 0; i < 32; i++) { r = (r << 1) | (compat & 1); compat >>>= 1; } const c = [...b.subarray(s + 6, s + 12)]; while (c.length && !c.at(-1)) c.pop(); return [type, `${["", "A", "B", "C"][p >> 6]}${p & 31}`, (r >>> 0).toString(16), `${p & 32 ? "H" : "L"}${b[s + 12]}`, ...c.map((x) => x.toString(16))].join("."); }
    if (type === "av01") return `av01.${b[s + 1] >> 5}.${String(b[s + 1] & 31).padStart(2, "0")}${b[s + 2] & 128 ? "H" : "M"}.${b[s + 2] & 64 ? "10" : "08"}`;
    if (type === "vp09") return `vp09.${String(b[s + 4]).padStart(2, "0")}.${String(b[s + 5]).padStart(2, "0")}.${String(b[s + 6] >> 4).padStart(2, "0")}`;
    return null;
  };

  // ---- opening an MP4 ----
  async function open(file) {
    const read = async (a, n) => new Uint8Array(await file.slice(a, a + n).arrayBuffer());
    let moov = null; const moofs = [];
    for (let p = 0, n = 0; p + 8 <= file.size && n < 200000; n++) { const h = view(await read(p, 16)); if (h.b.length < 8) break; let size = h.u32(0); const type = text(h.b, 4); if (size === 1) size = h.u64(8); if (size === 0) size = file.size - p; if (n === 0 && !["ftyp", "moov", "free", "wide", "mdat", "skip", "styp"].includes(type)) return null; if (size < 8) break; if (type === "moov") moov = await read(p, size); if (type === "moof") moofs.push([p, size]); p += size; }
    if (!moov) return null;
    const v = view(moov), root = kids(v, 8, moov.length), get = (b, ...path) => path.reduce((x, t) => x && kids(v, x.s, x.e).find((k) => k.type === t), b), full = (b, a, c) => v.u8(b.s) ? c : a;
    const mvhd = root.find((b) => b.type === "mvhd"), movie = v.u32(mvhd.s + full(mvhd, 12, 20)), mvex = root.find((b) => b.type === "mvex"), trex = {}; if (mvex) for (const t of kids(v, mvex.s, mvex.e)) if (t.type === "trex") trex[v.u32(t.s + 4)] = { dur: v.u32(t.s + 12), size: v.u32(t.s + 16), flags: v.u32(t.s + 20) };
    const tracks = [];
    for (const trak of root.filter((b) => b.type === "trak")) {
      const tkhd = get(trak, "tkhd"), mdhd = get(trak, "mdia", "mdhd"), hdlr = get(trak, "mdia", "hdlr"), stbl = get(trak, "mdia", "minf", "stbl"); if (!tkhd || !mdhd || !hdlr || !stbl) continue;
      const stsd = get(stbl, "stsd"), entry = kids(v, stsd.s + 8, stsd.e)[0]; if (!entry) continue;
      const t = { id: v.u32(tkhd.s + full(tkhd, 12, 20)), kind: text(moov, hdlr.s + 8), type: entry.type, scale: v.u32(mdhd.s + full(mdhd, 12, 20)), entry: moov.slice(entry.at, entry.e), dts: [], cts: [], dur: [], size: [], off: [], key: [], shift: 0 };
      if (t.kind !== "vide" && t.kind !== "soun") continue;
      const m = tkhd.s + full(tkhd, 40, 52); t.turned = v.i32(m) !== 65536 || v.i32(m + 4) !== 0 || v.i32(m + 16) !== 65536;
      if (t.kind === "vide") { t.width = v.u16(entry.s + 24); t.height = v.u16(entry.s + 26); const c = kids(v, entry.s + 78, entry.e).find((k) => ["avcC", "hvcC", "av1C", "vpcC"].includes(k.type)); t.codec = codecOf(entry.type, v, c); if (c && (c.type === "avcC" || c.type === "hvcC")) t.description = moov.slice(c.s, c.e); }
      const elst = get(trak, "edts", "elst"); if (elst) { const one = v.u8(elst.s), n = v.u32(elst.s + 4); let p = elst.s + 8, wait = 0; for (let i = 0; i < n; i++) { const d = one ? v.u64(p) : v.u32(p), at = one ? v.i64(p + 8) : v.i32(p + 4); p += one ? 20 : 12; if (at < 0) wait += d / movie; else { t.shift = wait - at / t.scale; break; } } }
      // the table of samples
      const box = Object.fromEntries(kids(v, stbl.s, stbl.e).map((b) => [b.type, b])), count = box.stsz ? v.u32(box.stsz.s + 8) : 0;
      if (count) {
        const same = v.u32(box.stsz.s + 4); for (let i = 0; i < count; i++) t.size.push(same || v.u32(box.stsz.s + 12 + i * 4));
        let at = 0; for (let i = 0, n = v.u32(box.stts.s + 4); i < n; i++) { const c = v.u32(box.stts.s + 8 + i * 8), d = v.u32(box.stts.s + 12 + i * 8); for (let j = 0; j < c && t.dts.length < count; j++) { t.dts.push(at); t.dur.push(d); at += d; } }
        if (box.ctts) for (let i = 0, n = v.u32(box.ctts.s + 4); i < n; i++) { const c = v.u32(box.ctts.s + 8 + i * 8), o = v.i32(box.ctts.s + 12 + i * 8); for (let j = 0; j < c; j++) t.cts.push(t.dts[t.cts.length] + o); } else t.cts = t.dts.slice();
        if (box.stss) { t.key = new Array(count).fill(false); for (let i = 0, n = v.u32(box.stss.s + 4); i < n; i++) t.key[v.u32(box.stss.s + 8 + i * 4) - 1] = true; } else t.key = new Array(count).fill(true);
        const co = box.stco || box.co64, big = !!box.co64, chunks = v.u32(co.s + 4), rules = v.u32(box.stsc.s + 4); let s = 0;
        for (let r = 0; r < rules; r++) { const from = v.u32(box.stsc.s + 8 + r * 12), per = v.u32(box.stsc.s + 12 + r * 12), to = r + 1 < rules ? v.u32(box.stsc.s + 20 + r * 12) : chunks + 1; for (let c = from; c < to; c++) { let p = big ? v.u64(co.s + 8 + (c - 1) * 8) : v.u32(co.s + 8 + (c - 1) * 4); for (let j = 0; j < per && s < count; j++) { t.off.push(p); p += t.size[s++]; } } }
      }
      tracks.push(t);
    }
    // recordings saved in pieces (fragmented MP4)
    for (const [at, size] of moofs) {
      const f = view(await read(at, size));
      for (const traf of kids(f, 8, size).filter((b) => b.type === "traf")) {
        const inner = kids(f, traf.s, traf.e), tf = inner.find((b) => b.type === "tfhd"), id = f.u32(tf.s + 4), t = tracks.find((x) => x.id === id); if (!t) continue;
        const fl = f.u32(tf.s) & 0xffffff, d = { ...trex[id] }; let p = tf.s + 8, base = at; if (fl & 1) { base = f.u64(p); p += 8; } if (fl & 2) p += 4; if (fl & 8) { d.dur = f.u32(p); p += 4; } if (fl & 16) { d.size = f.u32(p); p += 4; } if (fl & 32) d.flags = f.u32(p);
        const td = inner.find((b) => b.type === "tfdt"); let time = td ? (f.u8(td.s) ? f.u64(td.s + 4) : f.u32(td.s + 4)) : t.dts.length ? t.dts.at(-1) + t.dur.at(-1) : 0, off = base;
        for (const r of inner.filter((b) => b.type === "trun")) { const g = f.u32(r.s) & 0xffffff, n = f.u32(r.s + 4); let q = r.s + 8, first = null; if (g & 1) { off = base + f.i32(q); q += 4; } if (g & 4) { first = f.u32(q); q += 4; }
          for (let i = 0; i < n; i++) { let dur = d.dur, z = d.size, k = i === 0 && first !== null ? first : d.flags, o = 0; if (g & 256) { dur = f.u32(q); q += 4; } if (g & 512) { z = f.u32(q); q += 4; } if (g & 1024) { k = f.u32(q); q += 4; } if (g & 2048) { o = f.i32(q); q += 4; } t.dts.push(time); t.cts.push(time + o); t.dur.push(dur); t.size.push(z); t.off.push(off); t.key.push(!(k & 65536)); time += dur; off += z; } }
      }
    }
    const ready = tracks.filter((t) => t.size.length && t.off.length === t.size.length); for (const t of ready) t.pts = t.cts.map((c) => c / t.scale + t.shift);
    return { file, video: ready.find((t) => t.kind === "vide"), audio: ready.filter((t) => t.kind === "soun") };
  }

  // Reads samples in big gulps, since they sit next to each other in the file.
  const sampler = (file, t) => { let from = 0, buf = new Uint8Array(0); return async (i) => { const a = t.off[i], n = t.size[i]; if (a < from || a + n > from + buf.length) { from = a; buf = new Uint8Array(await file.slice(a, a + Math.max(n, 4 << 20)).arrayBuffer()); } return buf.subarray(a - from, a - from + n); }; };

  const canDecode = async (clip) => { const t = clip?.video; if (!t || !t.codec || t.turned || !self.VideoDecoder) return false; try { return (await VideoDecoder.isConfigSupported({ codec: t.codec, codedWidth: t.width, codedHeight: t.height, description: t.description })).supported; } catch { return false; } };

  // Gives the frame showing at each asked-for time. Times must go forward.
  async function frames(clip, start, end) {
    const t = clip.video, take = sampler(clip.file, t), queue = []; let error = null, done = false, wake = () => {}, now = null;
    let i = 0; for (let k = 0; k < t.size.length; k++) if (t.key[k] && t.pts[k] <= start + 1e-4) i = k;
    let last = t.size.length - 1; for (let k = i; k < t.size.length; k++) if (t.key[k] && t.pts[k] > end + .2) { last = k; break; }
    const dec = new VideoDecoder({ output: (f) => { queue.push(f); wake(); }, error: (e) => { error = e; wake(); } }); dec.configure({ codec: t.codec, codedWidth: t.width, codedHeight: t.height, description: t.description, hardwareAcceleration: "no-preference" });
    dec.ondequeue = () => wake();
    const feed = async () => { if (i > last) { if (!done) { done = true; dec.flush().then(() => { done = "flushed"; wake(); }, (e) => { error ??= e; wake(); }); } return; } const data = await take(i); dec.decode(new EncodedVideoChunk({ type: t.key[i] ? "key" : "delta", timestamp: Math.round(t.pts[i] * 1e6), duration: Math.round(t.dur[i] / t.scale * 1e6), data })); i++; };
    return {
      async at(time) {
        const us = time * 1e6 + 500;
        for (;;) {
          if (error) throw error;
          while (queue.length && (queue[0].timestamp <= us || !now)) { now?.close(); now = queue.shift(); }
          if (queue.length || done === "flushed") return now;
          if (!done && dec.decodeQueueSize < 12) { await feed(); if (!queue.length) await breathe(); } else await new Promise((r) => { wake = r; setTimeout(r, 200); });
        }
      },
      close() { now?.close(); for (const f of queue) f.close(); if (dec.state !== "closed") dec.close(); },
    };
  }

  // ---- writing an MP4 ----
  const bytes = (...p) => { const a = p.map((x) => typeof x === "string" ? Uint8Array.from(x, (c) => c.charCodeAt(0)) : x instanceof Uint8Array ? x : Uint8Array.from(x)), o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const u16 = (...n) => bytes(n.flatMap((x) => [x >> 8 & 255, x & 255])), u32 = (...n) => { const b = new Uint8Array(n.length * 4), d = new DataView(b.buffer); n.forEach((x, i) => d.setUint32(i * 4, x >>> 0)); return b; };
  const box = (type, ...p) => { const b = bytes(...p); return bytes(u32(b.length + 8), type, b); }, fbox = (type, f, ...p) => box(type, u32(f), ...p), pairs = (list) => { const o = []; for (const x of list) if (o.length && o.at(-1)[1] === x) o.at(-1)[0]++; else o.push([1, x]); return u32(o.length, ...o.flat()); };
  const MATRIX = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);

  // Each track: { scale, entry, media: "vide" | "soun", skip (time to hide at the start), samples: [{ data, dur, offset, key }] }
  function write(tracks, width, height) {
    const runs = []; for (const t of tracks) { let at = 0, run = null; t.length = 0; for (const s of t.samples) { if (!run || at - run.at > t.scale / 2) runs.push(run = { t, at, time: at / t.scale, n: 0, size: 0, parts: [] }); run.n++; run.size += s.data.byteLength; run.parts.push(s.data); at += s.dur; } t.length = at; }
    runs.sort((a, b) => a.time - b.time || (a.t.media === "vide" ? -1 : 1)); const S = 1000, whole = Math.round(Math.min(...tracks.filter((t) => t.media === "vide").map((t) => (t.length) / t.scale)) * S);
    const ftyp = box("ftyp", "isom", u32(512), "isomiso2avc1mp41");
    const moov = (base) => { let p = base; for (const r of runs) { r.off = p; p += r.size; }
      return box("moov", fbox("mvhd", 0, u32(0, 0, S, whole, 65536), u16(256, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, tracks.length + 1)), ...tracks.map((t, i) => { const mine = runs.filter((r) => r.t === t), vid = t.media === "vide", s = t.samples, chunks = []; mine.forEach((r, k) => { if (!k || mine[k - 1].n !== r.n) chunks.push([k + 1, r.n, 1]); });
        return box("trak", fbox("tkhd", 3, u32(0, 0, i + 1, 0, whole, 0, 0), u16(0, 0, vid ? 0 : 256, 0), MATRIX, u32(vid ? width * 65536 : 0, vid ? height * 65536 : 0)), box("edts", fbox("elst", 0, u32(1, whole, t.skip || 0, 65536))),
          box("mdia", fbox("mdhd", 0, u32(0, 0, t.scale, t.length), u16(0x55c4, 0)), fbox("hdlr", 0, u32(0), t.media, u32(0, 0, 0), vid ? "Video\0" : "Sound\0"), box("minf", vid ? fbox("vmhd", 1, u16(0, 0, 0, 0)) : fbox("smhd", 0, u32(0)), box("dinf", fbox("dref", 0, u32(1), fbox("url ", 1))),
            box("stbl", fbox("stsd", 0, u32(1), t.entry), fbox("stts", 0, pairs(s.map((x) => x.dur))), ...(s.some((x) => x.offset) ? [fbox("ctts", 0, pairs(s.map((x) => x.offset)))] : []), ...(vid ? [fbox("stss", 0, u32(s.filter((x) => x.key).length, ...s.flatMap((x, n) => x.key ? [n + 1] : [])))] : []), fbox("stsc", 0, u32(chunks.length, ...chunks.flat())), fbox("stsz", 0, u32(0, s.length, ...s.map((x) => x.data.byteLength))), fbox("stco", 0, u32(mine.length, ...mine.map((r) => r.off))))))); })); };
    const head = ftyp.length + moov(0).length + 8, total = runs.reduce((n, r) => n + r.size, 0);
    return new Blob([ftyp, moov(head), u32(total + 8), "mdat", ...runs.flatMap((r) => r.parts)], { type: "video/mp4" });
  }
  const videoEntry = (w, h, avcC) => box("avc1", [0, 0, 0, 0, 0, 0, 0, 1], new Uint8Array(16), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 65535), box("avcC", avcC), box("colr", "nclx", u16(1, 1, 1), [0]));
  const aacEntry = (rate, ch, asc) => { const d = (tag, ...p) => { const b = bytes(...p); return bytes([tag, 128, 128, 128, b.length], b); }; return box("mp4a", [0, 0, 0, 0, 0, 0, 0, 1], u32(0, 0), u16(ch, 16, 0, 0), u32(rate * 65536), fbox("esds", 0, d(3, u16(1), [0], d(4, [0x40, 0x15, 0, 0, 0], u32(256000, 192000), d(5, asc)), d(6, [2])))); };

  // ---- sound ----
  async function copySound(clip, t, start, end) { const take = sampler(clip.file, t), pick = []; for (let i = 0; i < t.size.length; i++) if (t.pts[i] + t.dur[i] / t.scale > start && t.pts[i] < end) pick.push(i); if (!pick.length) return null; if (pick[0] > 0) pick.unshift(pick[0] - 1); const samples = []; for (const i of pick) samples.push({ data: (await take(i)).slice(), dur: t.dur[i], offset: 0, key: true }); return { media: "soun", scale: t.scale, entry: t.entry, skip: Math.max(0, Math.round((start - t.pts[pick[0]]) * t.scale)), samples }; }
  async function makeSound(file, start, end) {
    if (!self.AudioEncoder) return null; let buf; try { buf = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(await file.arrayBuffer()); } catch { return null; }
    const a = Math.round(start * 48000), n = Math.min(Math.round((end - start) * 48000), buf.length - a); if (n <= 0) return null; const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, samples = []; let asc = null, error = null;
    const cfg = { codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; if (!(await AudioEncoder.isConfigSupported(cfg)).supported) return null;
    const enc = new AudioEncoder({ output: (c, m) => { if (m?.decoderConfig?.description) asc = new Uint8Array(m.decoderConfig.description.slice?.(0) ?? m.decoderConfig.description); const d = new Uint8Array(c.byteLength); c.copyTo(d); samples.push({ data: d, dur: 1024, offset: 0, key: true }); }, error: (e) => { error = e; } }); enc.configure(cfg);
    for (let p = 0; p < n; p += 9600) { const m = Math.min(9600, n - p), d = new Float32Array(m * 2); d.set(L.subarray(a + p, a + p + m)); d.set(R.subarray(a + p, a + p + m), m); const ad = new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(p / 48000 * 1e6), data: d }); enc.encode(ad); ad.close(); }
    await enc.flush(); enc.close(); if (error || !samples.length || !asc) return null; return { media: "soun", scale: 48000, entry: aacEntry(48000, 2, asc), skip: 0, samples };
  }

  // ---- the whole job ----
  async function make({ file, clip, video, start, end, fps, sound, draw, progress, signal, width = 1080, height = 1920 }) {
    const base = { width, height, framerate: fps, bitrate: fps > 30 ? 16e6 : 10e6, latencyMode: "quality", avc: { format: "avc" } }; let cfg = null;
    for (const codec of ["avc1.64002a", "avc1.4d402a", "avc1.42e02a"]) { const c = { ...base, codec }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; break; } } catch { /* try the next one */ } }
    if (!cfg) throw new Error("no-encoder");
    const total = Math.max(1, Math.round((end - start) * fps)), out = []; let avcC = null, error = null;
    const enc = new VideoEncoder({ output: (c, m) => { if (m?.decoderConfig?.description) { const d = m.decoderConfig.description; avcC = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); } const d = new Uint8Array(c.byteLength); c.copyTo(d); out.push({ data: d, n: Math.round(c.timestamp * fps / 1e6), key: c.type === "key" }); }, error: (e) => { error = e; } }); enc.configure(cfg);
    const canvas = new OffscreenCanvas(width, height), ctx = canvas.getContext("2d", { alpha: false }); ctx.imageSmoothingQuality = "high";
    const push = async (source, n) => { if (error) throw error; draw(ctx, source, n / fps); const f = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: n % (fps * 2) === 0 }); f.close(); progress((n + 1) / total); while (enc.encodeQueueSize > 6) { if (error) throw error; await new Promise((r) => { enc.ondequeue = r; setTimeout(r, 100); }); } };
    const stop = () => { if (signal?.aborted) throw new DOMException("Stopped", "AbortError"); };
    try {
      if (await canDecode(clip)) { const src = await frames(clip, start, end); try { for (let n = 0; n < total; n++) { stop(); const f = await src.at(start + n / fps); if (!f) throw new Error("no-frames"); await push(f, n); if (n % 8 === 7) await breathe(); } } finally { src.close(); } }
      else { // Other kinds of file: play it through once and catch each frame as it goes by.
        video.pause(); video.muted = true; video.playbackRate = 1; await new Promise((r) => { video.addEventListener("seeked", r, { once: true }); video.currentTime = start + 1e-3; setTimeout(r, 4000); }); let n = 0, keep = null;
        await new Promise((ok, no) => { let busy = false; const tick = async (_, m) => { if (busy) return video.requestVideoFrameCallback(tick); busy = true; try { stop(); const upto = Math.min(total, Math.floor((m.mediaTime - start) * fps + 1.001)); const f = await createImageBitmap(video); while (n < upto - 1) await push(keep || f, n++); if (n < upto) await push(f, n++); keep?.close(); keep = f; if (n >= total) return ok(); } catch (e) { return no(e); } busy = false; if (video.ended) { while (n < total) await push(keep, n++); return ok(); } video.requestVideoFrameCallback(tick); };
          video.requestVideoFrameCallback(tick); video.addEventListener("ended", async () => { await new Promise((r) => setTimeout(r, 300)); try { while (n < total && keep) await push(keep, n++); ok(); } catch (e) { no(e); } }, { once: true }); video.play().catch(no); });
        keep?.close(); video.pause(); }
      await enc.flush(); if (error) throw error;
    } finally { if (enc.state !== "closed") enc.close(); }
    // Most encoders keep frames in order; if one doesn't, write down the difference.
    const order = out.map((x) => x.n).sort((a, b) => a - b), late = Math.max(0, ...out.map((x, i) => order[i] - x.n)), step = 1000;
    const samples = out.map((x, i) => ({ data: x.data, key: x.key, dur: step, offset: (x.n - order[i] + late) * step })), tracks = [{ media: "vide", scale: fps * step, entry: videoEntry(width, height, avcC), skip: late * step, samples }];
    if (sound !== "none") { const t = clip?.audio?.[+sound || 0], plain = t && ["mp4a", "Opus"].includes(t.type), s = plain ? await copySound(clip, t, start, end) : await makeSound(file, start, end); if (s) tracks.push(s); else if (t || !clip) tracks.silent = true; }
    return { blob: write(tracks, width, height), silent: !!tracks.silent, frames: samples.length };
  }
  return { open, canDecode, make, ok: !!(self.VideoEncoder && self.VideoFrame && self.OffscreenCanvas) };
})();
