{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const usd = n => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const link = (base, params) => base + "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null));
  const num = s => { const t = String(s ?? "").replace(/[$,\s]/g, ""); return /^(\d+\.?\d*|\.\d+)$/.test(t) ? +t : 0; };
  const clean = (s, n) => String(s || "").trim().replace(/\s+/g, " ").slice(0, n);

  // Sites that don't let a page like this read their prices. They only get a link.
  const OTHERS = [
    { id: "amazon", name: "Amazon", url: q => link("https://www.amazon.com/s", { k: q, i: "fashion", s: "price-asc-rank" }) },
    { id: "ebay", name: "eBay", url: (q, max) => link("https://www.ebay.com/sch/i.html", { _nkw: q, _sop: 15, LH_BIN: 1, _udhi: max }) },
    { id: "poshmark", name: "Poshmark", url: q => link("https://poshmark.com/search", { query: q, sort_by: "price_asc" }) },
    { id: "vinted", name: "Vinted", url: (q, max) => link("https://www.vinted.com/catalog", { search_text: q, order: "price_low_to_high", price_to: max }) },
    { id: "google", name: "Google Shopping", url: q => link("https://www.google.com/search", { udm: 28, q }) },
  ];

  // Adds your IDs from earn.js. Returns the address, and whether you can earn from it.
  const earnLink = (id, url) => {
    if (id === "google") return [url, false];
    if (id === "amazon") return EARN.amazonTag ? [`${url}&tag=${encodeURIComponent(EARN.amazonTag)}`, true] : [url, false];
    if (id === "ebay") return EARN.ebayCampaign ? [`${url}&mkevt=1&mkcid=1&mkrid=711-53200-19255-0&toolid=10001&campid=${encodeURIComponent(EARN.ebayCampaign)}`, true] : [url, false];
    return EARN.skimlinksId ? [link("https://go.skimresources.com/", { id: EARN.skimlinksId, xs: 1, url }), true] : [url, false];
  };
  const go = (id, url) => { const [u, paid] = earnLink(id, url); return `href="${esc(u)}" target="_blank" rel="noopener${paid ? " sponsored" : ""}"`; };
  const earning = Object.values(EARN).some(Boolean);
  const notice = "Hangtag may earn a commission when you buy through these links. You pay the same price, and it never changes the order." + (EARN.amazonTag ? " As an Amazon Associate I earn from qualifying purchases." : "");
  $("paid").hidden = !earning; $("paid").textContent = earning ? notice : "";
  const sponsors = SPONSORS.filter(s => s.brand && /^https:\/\//.test(s.url || ""));
  $("earn").textContent = [earning && notice, sponsors.length && "Brands pay for the spot marked Sponsored. It isn’t part of the results, and they aren’t sent your search."].filter(Boolean).join(" ") || "No ads on this page. Hangtag doesn’t earn anything from these links.";
  $("shops").textContent = SHOPS.map(s => s.name).join(", ") + ".";

  // One sponsor at most. Those that match the search go first, and equal ones take turns by day.
  const HIDE = "hangtag-hide", MONTH = 30 * 864e5;
  let hidden = false;
  try { hidden = Date.now() - localStorage.getItem(HIDE) < MONTH; } catch {}
  const sponsor = q => {
    const has = w => ` ${q.toLowerCase()} `.includes(` ${w.toLowerCase()} `);
    const match = sponsors.filter(s => s.words?.some(has)), pool = match.length ? match : sponsors.filter(s => !s.words?.length);
    if (hidden || !pool.length) return "";
    const s = pool[Math.floor(Date.now() / 864e5) % pool.length];
    return `<div class="ad" role="complementary" aria-label="Sponsored"><div><small>Sponsored</small><b>${esc(s.brand)}</b><p>${esc(s.line || "")}</p></div><button type="button" class="text" id="hidead" aria-label="Hide sponsor for 30 days">Hide</button><a class="pill soft" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer sponsored" aria-label="Visit ${esc(s.brand)}, sponsor, in a new tab">Visit</a></div>`;
  };

  // The clothes rail. Each piece is drawn on a 200 by 300 card, with the rail at the top.
  const hook = '<path d="M100 50V36c0-7 12-7 12-19a12 12 0 0 0-24-1" fill="none" stroke="#8a8a90" stroke-width="3.500" stroke-linecap="round"/>';
  const wood = '<path d="M100 42 156 66a5 5 0 0 1-3 9H47a5 5 0 0 1-3-9z" fill="#c9a27a"/><path d="M100 42 156 66l-56-15-56 15z" fill="#e6c9a5"/>';
  const PIECES = [
    { name: "Coat", q: "Camel coat", art: hook + `<path d="M48 64C34 72 32 96 28 132l-12 92 30 6 20-110z" fill="#a87640"/><path d="M152 64c14 8 16 32 20 68l12 92-30 6-20-110z" fill="#8f6130"/>
      <path d="M76 48h48c12 7 26 9 32 18l6 216c-38 9-86 9-124 0l6-216c6-9 20-11 32-18z" fill="#c9965a"/><path d="M76 48h48l-24 86z" fill="#5d3b1b"/>
      <path d="M100 134 124 48c12 7 26 9 32 18l6 216c-16 4-34 6-50 6z" fill="#b98448"/><path d="M76 48 62 55 50 98l22 6 28 46 28-46 22-6-12-43-14-7-24 80z" fill="#dcae74"/><path d="m100 128 24-80 14 7 12 43-22 6-28 46z" fill="#cf9d60"/>
      <path d="M41 176c38 7 80 7 118 0v17c-38 7-80 7-118 0z" fill="#a87640"/><path d="M90 177h22v24H90z" fill="none" stroke="#6b441f" stroke-width="4"/><path d="m108 200 12 46 11-3-13-45z" fill="#a87640"/>
      <path d="m54 212 26 4-2 11-26-4zm92 0-18 3 2 11 18-3z" fill="#a87640"/><g fill="#6b441f"><circle cx="83" cy="146" r="4"/><circle cx="117" cy="146" r="4"/><circle cx="83" cy="166" r="4"/><circle cx="117" cy="166" r="4"/></g>` },
    { name: "Tee", q: "Blue t-shirt", art: hook + `<path d="M70 48l6-3h48l6 3c-8 18-52 18-60 0z" fill="#0c3f94"/><path d="M70 48C60 54 46 56 38 64L8 116l34 20 10-16-2 112c32 8 68 8 100 0l-2-112 10 16 34-20-30-52c-8-8-22-10-32-16-10 20-50 20-60 0z" fill="#3b82f6"/>
      <path d="M130 48c10 6 24 8 32 16l30 52-34 20-10-16 2 112c-16 4-34 6-50 6 20-50 30-110 26-172z" fill="#2767d6"/><path d="M70 48c10 20 50 20 60 0l7 4c-12 27-62 27-74 0z" fill="#1d58c0"/><path d="M52 120c2-16 0-28-6-38M148 120c-2-16 0-28 6-38" fill="none" stroke="#1d58c0" stroke-width="2.500"/><path d="M66 224c6-30 8-60 4-86M50 222c33 8 67 8 100 0" fill="none" stroke="#1d58c0" stroke-width="2" opacity=".6"/>` },
    { name: "Dress", q: "Red dress", art: hook + wood + `<path d="m66 53 2 49M134 53l-2 49" stroke="#a31420" stroke-width="4"/><path d="M68 100c12 16 20 18 32 10 12 8 20 6 32-10 3 24 2 44 2 58 6 44 24 84 34 124-42 12-94 12-136 0 10-40 28-80 34-124 0-14-1-34 2-58z" fill="#e0303b"/>
      <path d="M132 100c3 24 2 44 2 58 6 44 24 84 34 124-16 5-34 8-52 9 8-60 6-110 2-178 5-2 9-6 14-13z" fill="#b81c2a"/><path d="M84 164c-4 44-16 84-24 124l14 2c8-42 14-82 10-126z" fill="#f4656b"/><path d="M102 160c4 44 2 88 0 130h10c2-44 0-90-10-130z" fill="#c62531"/>` },
    { name: "Jeans", q: "Wide leg jeans", art: hook + `<path d="M44 52h112" stroke="#8a8a90" stroke-width="5" stroke-linecap="round"/><path d="M56 62h88l10 222h-44L100 134l-10 150H46z" fill="#3c5f93"/><path d="M144 62l10 222h-44L100 134V62z" fill="#2c4a78"/>
      <path d="M74 110 66 276h10l12-150z" fill="#6688b8"/><path d="m122 120 10 156h8l-6-160z" fill="#4a6b9c"/><path d="M56 62h88l1 15H55z" fill="#243e66"/><g fill="none" stroke="#e3a04f" stroke-width="2" stroke-dasharray="5 3"><path d="M60 82c2 18 12 24 26 24M140 82c-2 18-12 24-26 24M100 80c12 4 12 30 0 42M48 272h40M112 272h40"/></g><circle cx="100" cy="70" r="4" fill="#e3b77a"/><path d="M58 46h14v22H58zM128 46h14v22h-14z" fill="#b5b5bb"/>` },
    { name: "Bag", q: "Black tote bag", art: `<path d="M100 92V36c0-7 12-7 12-19a12 12 0 0 0-24-1" fill="none" stroke="#8a8a90" stroke-width="3.500" stroke-linecap="round"/><path d="M62 160c0-90 76-90 76 0" fill="none" stroke="#48484d" stroke-width="8"/>
      <path d="M36 146h128l12 128c1 8-4 12-10 12H34c-6 0-11-4-10-12z" fill="#2c2c30"/><path d="M164 146l12 128c1 8-4 12-10 12h-36l4-140z" fill="#161618"/><path d="m44 154-10 116 22-116z" fill="#55555b"/><path d="M62 160C62 74 138 74 138 160" fill="none" stroke="#1d1d1f" stroke-width="8"/><path d="M55 156h14v30H55zM131 156h14v30h-14z" fill="#3c3c41"/><g fill="#e0bd7c"><circle cx="62" cy="178" r="3.500"/><circle cx="138" cy="178" r="3.500"/><path d="M88 196h24v6H88z"/></g>` },
  ];
  $("rack").innerHTML = PIECES.map(p => `<button type="button" data-q="${p.q}" aria-label="Search for ${p.q.toLowerCase()}"><svg viewBox="0 0 200 300" aria-hidden="true">${p.art}</svg><span>${p.name}</span></button>`).join("");

  // Saved items stay in this browser, with the price they had when saved.
  const KEY = "hangtag-saved", KEEP = ["key", "host", "shop", "variant", "title", "price", "img", "wide", "url"];
  let saved = [];
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(d)) saved = d.filter(s => s && s.key && s.host && s.price > 0); } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved.map(s => Object.fromEntries(KEEP.map(k => [k, s[k]]))))); } catch {} };

  const PAGE = 24;
  let now, items = [], answered = 0, failed = 0, busy = false, count = PAGE, run = 0, abort;
  const pic = (it, eager) => it.img ? `<span class="pic${it.wide ? " wide" : ""}"><img src="${esc(it.img)}" alt="" ${eager ? "" : 'loading="lazy" '}decoding="async"></span>` : '<span class="pic"></span>';
  const heart = it => { const on = saved.some(s => s.key === it.key); return `<button type="button" class="heart" data-key="${esc(it.key)}" aria-pressed="${on}" aria-label="Save ${esc(it.title)} from ${esc(it.shop)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.500a4.800 4.800 0 0 1 9.500-1.300 4.800 4.800 0 0 1 9.500 1.300c0 3.500-2.500 7-9.500 12z"/></svg></button>`; };
  const off = it => it.was ? Math.round((1 - it.price / it.was) * 100) : 0;
  const cost = it => `${usd(it.price)}${off(it) ? ` <s aria-label="was ${usd(it.was)}">${usd(it.was)}</s>` : ""}`;
  const also = g => g.more.length ? `<p class="also">Same item: ${g.more.map(m => `<a ${go(m.host, m.url)}>${esc(m.shop)} ${usd(m.price)}</a>`).join(", ")}</p>` : "";
  const card = g => { const it = g.top; return `<li><a class="item" ${go(it.host, it.url)}>${pic(it)}<span class="cost">${cost(it)}${off(it) ? `<span class="off">${off(it)}% off</span>` : ""}</span><b>${esc(it.title)}</b><span class="shop">${esc(it.shop)}</span></a>${also(g)}${heart(it)}</li>`; };
  const grid = list => `<ul class="grid">${list.map(card).join("")}</ul>`;
  const many = (n, one, more) => `${n.toLocaleString("en-US")} ${n === 1 ? one : more}`;

  function draw() {
    const sale = $("sale").checked, by = $("sort").value;
    // Anything less than an exact match must also be near the top of its own shop's results.
    const pick = tier => { const g = Finder.join(items.filter(i => i.tier === tier && (!tier || i.rank < 6) && (!sale || off(i) > 0))); return by === "off" ? g.sort((a, b) => off(b.top) - off(a.top) || a.top.price - b.top.price) : g; };
    let near = [];
    const all = pick(0), shops = new Set(items.filter(i => !i.tier).map(i => i.host)).size;
    if (all.length < 8) near = pick(1).slice(0, 12);
    if (!all.length && !near.length) near = pick(2).slice(0, 12);
    $("tools").hidden = !busy && !items.length;
    $("status").textContent = busy ? `Checking shops, ${answered} of ${SHOPS.length} done` : all.length ? `${many(all.length, "match", "matches")} from ${many(shops, "shop", "shops")}${failed ? `. ${many(failed, "shop", "shops")} didn’t answer` : ""}` : "";
    let html = "";
    if (all.length) {
      const g = all[0], it = g.top, mid = [...all].sort((a, b) => a.top.price - b.top.price)[all.length >> 1].top.price;
      const label = by === "off" ? (off(it) ? `${off(it)}% off, the biggest discount` : "Cheapest right now") : "Cheapest right now";
      html += `<article class="top">${pic(it, true)}<div class="say"><p>${label}</p><p class="big">${cost(it)}</p><h3>${esc(it.title)}</h3>${all.length > 4 && mid > it.price ? `<p class="also">Half of these matches cost ${usd(mid)} or more.</p>` : ""}${also(g)}<a class="pill" ${go(it.host, it.url)}>View at ${esc(it.shop)}</a></div>${heart(it)}</article>`;
      if (all.length > 1) html += grid(all.slice(1, count + 1));
      if (all.length > count + 1) html += `<button type="button" class="pill soft more" id="more">Show more</button>`;
    } else if (busy) html = `<div class="grid" aria-hidden="true">${'<div class="ghost"></div>'.repeat(8)}</div>`;
    else if (failed === SHOPS.length) html = `<div class="none"><h3>The shops didn’t answer.</h3><p>Check your connection, then try again.</p><button type="button" class="pill" id="again">Try again</button></div>`;
    else html = `<div class="none"><h3>No exact matches${sale ? " on sale" : ""}.</h3><p>${near.length ? "Here are the closest ones, cheapest first." : "Try fewer words, a different size or a higher budget."}</p></div>`;
    if (near.length && !busy) html += `${all.length ? '<h3 class="grp">Close matches</h3>' : ""}${grid(near)}`;
    $("list").innerHTML = html;
  }

  async function find() {
    const me = ++run, want = Finder.read({ ...now, max: num(now.max) });
    abort?.abort(); abort = new AbortController();
    items = []; answered = failed = 0; busy = true; count = PAGE; draw();
    let wait;
    const soon = () => { wait ||= setTimeout(() => { wait = 0; if (me === run && busy) draw(); }, 400); };
    await Promise.all(SHOPS.map(s => Finder.search(s, want, abort.signal).then(r => { if (me === run) items.push(...r); }, () => { if (me === run) failed++; }).then(() => { if (me === run) { answered++; soon(); } })));
    if (me !== run) return;
    clearTimeout(wait); busy = false; draw();
  }

  function bag() {
    const note = s => {
      if (s.sold) return '<span class="note">Sold out now</span>';
      if (s.today == null) return "";
      const d = s.price - s.today;
      return d > .004 ? `<span class="note down">${usd(d)} less than when you saved it</span>` : d < -.004 ? `<span class="note">${usd(-d)} more than when you saved it</span>` : '<span class="note">Same price as when you saved it</span>';
    };
    $("bag").innerHTML = saved.length ? `<ul class="grid">${saved.map(s => `<li><a class="item" ${go(s.host, s.url)}>${pic(s)}<span class="cost">${usd(s.today ?? s.price)}</span><b>${esc(s.title)}</b><span class="shop">${esc(s.shop)}</span>${note(s)}</a>${heart(s)}</li>`).join("")}</ul>` : "<p>Tap the heart on anything you like. It waits here, and Hangtag checks its price again when you come back.</p>";
  }
  async function recheck() {
    const by = Map.groupBy ? Map.groupBy(saved, s => s.host) : saved.reduce((m, s) => m.set(s.host, [...(m.get(s.host) || []), s]), new Map());
    await Promise.allSettled([...by].filter(([h]) => SHOPS.some(s => s.host === h)).map(async ([host, list]) => {
      const fresh = await Finder.recheck(host, list.map(s => s.variant));
      for (const s of list) { const f = fresh.get(s.variant); s.sold = f.sold; if (f.price > 0) s.today = f.price; }
    }));
    bag();
  }

  function show(next, move) {
    now = { q: clean(next.q, 100), who: next.who || "", size: clean(next.size, 12), max: num(next.max) ? String(num(next.max)) : "" };
    const typed = !!now.q;
    now.q ||= PIECES[0].q;
    $("q").value = typed ? now.q : ""; $("who").value = now.who; if (!$("who").value) $("who").value = now.who = ""; $("size").value = now.size; $("max").value = now.max;
    $("title").textContent = now.q[0].toUpperCase() + now.q.slice(1);
    for (const b of $("rack").children) b.setAttribute("aria-pressed", b.dataset.q === now.q);
    if (typed) history.replaceState(null, "", link(location.pathname, now) + (move ? "" : location.hash));
    const words = [{ women: "women's", men: "men's", kids: "kids" }[now.who], now.q, now.size && `size ${now.size}`].filter(Boolean).join(" ");
    $("others").innerHTML = OTHERS.map(o => `<a class="pill soft" ${go(o.id, o.url(words, now.max))}>${o.name}</a>`).join("");
    $("ad").innerHTML = sponsor(now.q);
    find();
    if (move) { $("title").focus({ preventScroll: true }); $("results").scrollIntoView(); }
  }
  const form = () => ({ q: $("q").value, who: $("who").value, size: $("size").value, max: $("max").value });

  $("search").addEventListener("submit", e => { e.preventDefault(); if (!clean($("q").value)) return $("q").focus(); show(form(), true); });
  for (const id of ["who", "size", "max"]) $(id).addEventListener("change", () => show({ ...form(), q: clean($("q").value) || now.q }));
  $("rack").addEventListener("click", e => { const b = e.target.closest("button"); if (b) show({ ...form(), q: b.dataset.q }, true); });
  for (const id of ["sale", "sort"]) $(id).addEventListener("change", () => { count = PAGE; draw(); });
  $("ad").addEventListener("click", e => {
    if (e.target.id !== "hidead") return;
    hidden = true; try { localStorage.setItem(HIDE, Date.now()); } catch {}
    $("ad").innerHTML = ""; $("title").focus({ preventScroll: true });
  });
  $("list").addEventListener("click", e => {
    if (e.target.id === "again") find();
    if (e.target.id === "more") { const n = count; count += PAGE; draw(); $("list").querySelectorAll(".grid .item")[n]?.focus({ preventScroll: true }); }
  });
  document.addEventListener("click", e => {
    const b = e.target.closest(".heart"); if (!b) return;
    const key = b.dataset.key, had = saved.some(s => s.key === key);
    if (had) saved = saved.filter(s => s.key !== key);
    else { const it = items.find(i => i.key === key); if (it) saved.unshift({ ...it, today: it.price }); }
    keep(); bag();
    for (const h of document.querySelectorAll(".heart")) if (h.dataset.key === key) h.setAttribute("aria-pressed", !had);
    if (had && !b.isConnected) $("saved").querySelector("h2").focus();
  });

  bag(); if (saved.length) recheck();
  show(Object.fromEntries(new URLSearchParams(location.search)));
}
