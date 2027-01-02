{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const usd = n => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const link = (base, params) => base + "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null));
  const num = s => { const t = String(s ?? "").replace(/[$,\s]/g, ""); return /^(\d+\.?\d*|\.\d+)$/.test(t) ? +t : null; };

  // STORES. To add one, copy a line. url gets the search words and the budget (or "").
  const STORES = [
    { id: "google", name: "Google Shopping", note: "Many shops at once", url: q => link("https://www.google.com/search", { udm: 28, q }) },
    { id: "amazon", name: "Amazon", note: "Everyday brands", url: q => link("https://www.amazon.com/s", { k: q, i: "fashion", s: "price-asc-rank" }) },
    { id: "asos", name: "ASOS", note: "Trends and own label", url: q => link("https://www.asos.com/us/search/", { q, sort: "priceasc" }) },
    { id: "rack", name: "Nordstrom Rack", note: "Marked-down designer", url: q => link("https://www.nordstromrack.com/sr", { keyword: q, sort: "PriceLowToHigh" }) },
    { id: "target", name: "Target", note: "Basics and kids", url: q => link("https://www.target.com/s", { searchTerm: q, sortBy: "PriceLow" }) },
    { id: "walmart", name: "Walmart", note: "Basics and multipacks", url: q => link("https://www.walmart.com/search", { q, sort: "price_low" }) },
    { id: "etsy", name: "Etsy", note: "Handmade and small makers", url: (q, max) => link("https://www.etsy.com/search", { q, order: "price_asc", max }) },
    { id: "ebay", name: "eBay, new", note: "Sorted with shipping included", url: (q, max) => link("https://www.ebay.com/sch/i.html", { _nkw: q, _sop: 15, LH_BIN: 1, LH_ItemCondition: 1000, _udhi: max }) },
    { id: "ebayused", used: 1, name: "eBay, pre-owned", note: "Sorted with shipping included", url: (q, max) => link("https://www.ebay.com/sch/i.html", { _nkw: q, _sop: 15, LH_BIN: 1, LH_ItemCondition: 3000, _udhi: max }) },
    { id: "poshmark", used: 1, name: "Poshmark", note: "Mid-range and designer", url: q => link("https://poshmark.com/search", { query: q, sort_by: "price_asc" }) },
    { id: "depop", used: 1, name: "Depop", note: "Vintage and streetwear", url: q => link("https://www.depop.com/search/", { q, sort: "priceAscending" }) },
    { id: "vinted", used: 1, name: "Vinted", note: "Everyday pre-owned", url: (q, max) => link("https://www.vinted.com/catalog", { search_text: q, order: "price_low_to_high", price_to: max }) },
    { id: "mercari", used: 1, name: "Mercari", note: "A bit of everything", url: q => link("https://www.mercari.com/search/", { keyword: q, sortBy: 3 }) },
  ];

  // Adds your IDs from earn.js. Returns the address, and whether you can earn from it.
  const earnLink = (id, url) => {
    if (id === "google") return [url, false];
    if (id === "amazon") return EARN.amazonTag ? [`${url}&tag=${encodeURIComponent(EARN.amazonTag)}`, true] : [url, false];
    if (id.startsWith("ebay") && EARN.ebayCampaign) return [`${url}&mkevt=1&mkcid=1&mkrid=711-53200-19255-0&toolid=10001&campid=${encodeURIComponent(EARN.ebayCampaign)}`, true];
    if (EARN.skimlinksId && !id.startsWith("ebay")) return [link("https://go.skimresources.com/", { id: EARN.skimlinksId, xs: 1, url }), true];
    return [url, false];
  };
  const earning = Object.values(EARN).some(Boolean);
  const notice = "Hangtag may earn a commission when you buy through these links. You pay the same price, and it never changes the ranking." + (EARN.amazonTag ? " As an Amazon Associate I earn from qualifying purchases." : "");
  $("paid").hidden = !earning; $("paid").textContent = earning ? notice : "";
  const sponsors = SPONSORS.filter(s => s.brand && /^https:\/\//.test(s.url || ""));
  $("earn").textContent = [earning && notice, sponsors.length && "Brands pay for the spot marked Sponsored. It isn’t part of the price ranking, and they aren’t sent your search."].filter(Boolean).join(" ") || "No ads on this page. Hangtag doesn’t earn anything from these links.";

  // One sponsor at most. Those that match the search go first, and equal ones take turns by day.
  const HIDE = "hangtag-hide", MONTH = 30 * 864e5;
  let hidden = false;
  try { hidden = Date.now() - localStorage.getItem(HIDE) < MONTH; } catch {}
  const sponsor = q => {
    if (hidden) return "";
    const has = w => ` ${q.toLowerCase()} `.includes(` ${w.toLowerCase()} `);
    const match = sponsors.filter(s => s.words?.some(has)), pool = match.length ? match : sponsors.filter(s => !s.words?.length);
    if (!pool.length) return "";
    const s = pool[Math.floor(Date.now() / 864e5) % pool.length];
    return `<div class="ad" role="complementary" aria-label="Sponsored"><div><small>Sponsored</small><b>${esc(s.brand)}</b><p>${esc(s.line || "")}</p></div><button type="button" class="text" id="hidead" aria-label="Hide sponsor for 30 days">Hide</button><a class="pill" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer sponsored" aria-label="Visit ${esc(s.brand)}, sponsor, in a new tab">Visit</a></div>`;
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
    { name: "Dress", q: "Red slip dress", art: hook + wood + `<path d="m66 53 2 49M134 53l-2 49" stroke="#a31420" stroke-width="4"/><path d="M68 100c12 16 20 18 32 10 12 8 20 6 32-10 3 24 2 44 2 58 6 44 24 84 34 124-42 12-94 12-136 0 10-40 28-80 34-124 0-14-1-34 2-58z" fill="#e0303b"/>
      <path d="M132 100c3 24 2 44 2 58 6 44 24 84 34 124-16 5-34 8-52 9 8-60 6-110 2-178 5-2 9-6 14-13z" fill="#b81c2a"/><path d="M84 164c-4 44-16 84-24 124l14 2c8-42 14-82 10-126z" fill="#f4656b"/><path d="M102 160c4 44 2 88 0 130h10c2-44 0-90-10-130z" fill="#c62531"/>` },
    { name: "Jeans", q: "Straight leg jeans", art: hook + `<path d="M44 52h112" stroke="#8a8a90" stroke-width="5" stroke-linecap="round"/><path d="M56 62h88l10 222h-44L100 134l-10 150H46z" fill="#3c5f93"/><path d="M144 62l10 222h-44L100 134V62z" fill="#2c4a78"/>
      <path d="M74 110 66 276h10l12-150z" fill="#6688b8"/><path d="m122 120 10 156h8l-6-160z" fill="#4a6b9c"/><path d="M56 62h88l1 15H55z" fill="#243e66"/><g fill="none" stroke="#e3a04f" stroke-width="2" stroke-dasharray="5 3"><path d="M60 82c2 18 12 24 26 24M140 82c-2 18-12 24-26 24M100 80c12 4 12 30 0 42M48 272h40M112 272h40"/></g><circle cx="100" cy="70" r="4" fill="#e3b77a"/><path d="M58 46h14v22H58zM128 46h14v22h-14z" fill="#b5b5bb"/>` },
    { name: "Bag", q: "Black leather tote", art: `<path d="M100 92V36c0-7 12-7 12-19a12 12 0 0 0-24-1" fill="none" stroke="#8a8a90" stroke-width="3.500" stroke-linecap="round"/><path d="M62 160c0-90 76-90 76 0" fill="none" stroke="#48484d" stroke-width="8"/>
      <path d="M36 146h128l12 128c1 8-4 12-10 12H34c-6 0-11-4-10-12z" fill="#2c2c30"/><path d="M164 146l12 128c1 8-4 12-10 12h-36l4-140z" fill="#161618"/><path d="m44 154-10 116 22-116z" fill="#55555b"/><path d="M62 160C62 74 138 74 138 160" fill="none" stroke="#1d1d1f" stroke-width="8"/><path d="M55 156h14v30H55zM131 156h14v30h-14z" fill="#3c3c41"/><g fill="#e0bd7c"><circle cx="62" cy="178" r="3.500"/><circle cx="138" cy="178" r="3.500"/><path d="M88 196h24v6H88z"/></g>` },
  ];
  $("rack").innerHTML = PIECES.map(p => `<button type="button" data-q="${p.q}" aria-label="Search for ${p.q.toLowerCase()}"><svg viewBox="0 0 200 300" aria-hidden="true">${p.art}</svg><span>${p.name}</span></button>`).join("");

  // Everything is kept in this browser. An item is one search, with the prices typed in for it.
  const KEY = "hangtag";
  let db = { items: {} };
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.items) db = d; } catch {}
  const keep = () => {
    const old = Object.entries(db.items).filter(([k, v]) => !v.saved && k !== key).sort((a, b) => b[1].at - a[1].at).slice(20);
    for (const [k] of old) delete db.items[k];
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {}
  };
  const clean = s => String(s || "").trim().replace(/\s+/g, " ");

  let now, key;
  const item = () => db.items[key] || { ...now, prices: {}, saved: false, at: Date.now() };
  const store = it => { it.at = Date.now(); it.max = now.max; db.items[key] = it; keep(); };

  const totals = (it, list = STORES) => list.flatMap(s => {
    const p = it.prices[s.id], price = num(p?.p), ship = num(p?.s);
    return price == null ? [] : [{ name: s.name, sum: price + (ship ?? 0), ship }];
  }).sort((a, b) => a.sum - b.sum);
  const shown = () => STORES.filter(s => now.cond === "any" || (now.cond === "used") === !!s.used);
  const about = it => [{ "women's": "Women", "men's": "Men", kids: "Kids" }[it.who], it.size && `Size ${it.size}`, num(it.max) != null && `Budget ${usd(num(it.max))}`].filter(Boolean).join(", ");

  function drawList() {
    const words = [now.who, now.q, now.size && `size ${now.size}`].filter(Boolean).join(" "), max = num(now.max) ?? "", it = item();
    const row = s => {
      const [url, paid] = earnLink(s.id, s.url(words, max)), p = it.prices[s.id] || {};
      const field = (k, label, hint) => `<label class="money"><i>$</i><input id="${s.id}-${k}" data-s="${s.id}" data-k="${k}" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="${hint}" aria-label="${s.name} ${label}" value="${esc(p[k] || "")}"></label>`;
      return `<li><div><span><b>${s.name}</b><small>${s.note}</small></span></div>${field("p", "price", "Price")}${field("s", "shipping", "Ship")}<a class="pill go" href="${esc(url)}" target="_blank" rel="noopener${paid ? " sponsored" : ""}" aria-label="Open ${s.name} in a new tab">Open</a></li>`;
    };
    const group = (name, list) => list.length ? `<h3>${name}</h3><ul>${list.map(row).join("")}</ul>` : "";
    $("list").innerHTML = group("New", shown().filter(s => !s.used)) + group("Pre-owned", shown().filter(s => s.used)) + sponsor(now.q);
  }

  function drawRank() {
    const it = item(), t = totals(it, shown()), budget = num(now.max);
    if (!t.length) $("rank").innerHTML = "<p>Add a price from any store and your cheapest option shows up here, shipping included.</p>";
    else {
      const best = t[0], top = t[t.length - 1], gap = top.sum - best.sum;
      const say = [t.length > 1 && gap > 0 && `${usd(gap)} less than ${top.name}.`, budget != null && (best.sum <= budget ? "Within your budget." : `${usd(best.sum - budget)} over your budget.`)].filter(Boolean).join(" ");
      $("rank").innerHTML = `<p class="big">${usd(best.sum)}</p><p>at ${best.name}. ${say}</p><ol>${t.map(r => `<li><div><span>${r.name}${r.ship == null ? " <small>no shipping added</small>" : ""}</span><b>${usd(r.sum)}</b></div><i style="width:${top.sum ? Math.max(2, r.sum / top.sum * 100) : 100}%"></i></li>`).join("")}</ol>`;
    }
    $("save").textContent = it.saved ? "Saved. Remove?" : "Save this item";
    $("clear").hidden = !Object.values(it.prices).some(p => p.p || p.s);
  }

  function drawBag() {
    const all = Object.entries(db.items).filter(([, v]) => v.saved).sort((a, b) => b[1].at - a[1].at);
    $("bag").innerHTML = all.length ? `<ul>${all.map(([k, v]) => {
      const t = totals(v);
      return `<li><h3>${esc(v.q)}</h3><p>${esc(about(v)) || "Any size"}</p>${t.length ? `<p class="cost">${usd(t[0].sum)}</p><p>at ${t[0].name}</p>` : "<p>No prices added yet</p>"}<div class="acts"><button type="button" class="pill" data-open="${esc(k)}" aria-label="Compare ${esc(v.q)}">Compare</button><button type="button" class="text" data-drop="${esc(k)}" aria-label="Remove ${esc(v.q)}">Remove</button></div></li>`;
    }).join("")}</ul>` : "<p>Nothing saved yet. Save an item while you compare and it waits here with its best price.</p>";
  }

  function show(next, move) {
    now = { q: clean(next.q).slice(0, 100), who: next.who || "", size: clean(next.size).slice(0, 12), max: num(next.max) ? String(num(next.max)) : "", cond: ["new", "used"].includes(next.cond) ? next.cond : "any" };
    const typed = !!now.q;
    now.q ||= PIECES[0].q;
    key = [now.q, now.who, now.size].join("|").toLowerCase();
    $("q").value = typed ? now.q : ""; $("who").value = now.who; now.who = $("who").value; $("size").value = now.size; $("max").value = now.max;
    $("title").textContent = `${now.q}, cheapest first.`;
    for (const b of $("rack").children) b.setAttribute("aria-pressed", b.dataset.q === now.q);
    for (const b of $("cond").children) b.setAttribute("aria-pressed", b.dataset.c === now.cond);
    if (typed) { const p = Object.fromEntries(Object.entries(now).filter(([k, v]) => v && v !== "any")); history.replaceState(null, "", "?" + new URLSearchParams(p) + (move ? "" : location.hash)); }
    drawList(); drawRank(); drawBag();
    if (move) { $("title").focus({ preventScroll: true }); $("stores").scrollIntoView(); }
  }
  const form = () => ({ q: $("q").value, who: $("who").value, size: $("size").value, max: $("max").value, cond: now.cond });

  $("search").addEventListener("submit", e => { e.preventDefault(); if (!clean($("q").value)) return $("q").focus(); show(form(), true); });
  for (const id of ["who", "size", "max"]) $(id).addEventListener("change", () => show({ ...form(), q: clean($("q").value) || now.q }));
  $("rack").addEventListener("click", e => { const b = e.target.closest("button"); if (b) show({ ...form(), q: b.dataset.q }, true); });
  $("cond").addEventListener("click", e => { const b = e.target.closest("button"); if (b) show({ ...now, cond: b.dataset.c }); });
  $("list").addEventListener("input", e => {
    const { s, k } = e.target.dataset, it = item(), v = e.target.value;
    it.prices[s] = { ...it.prices[s], [k]: v };
    e.target.setAttribute("aria-invalid", v.trim() !== "" && num(v) == null);
    store(it); drawRank(); if (it.saved) drawBag();
  });
  $("list").addEventListener("click", e => {
    if (e.target.id !== "hidead") return;
    hidden = true; try { localStorage.setItem(HIDE, Date.now()); } catch {}
    e.target.parentElement.remove(); $("title").focus({ preventScroll: true });
  });
  $("save").addEventListener("click", () => { const it = item(); it.saved = !it.saved; store(it); drawRank(); drawBag(); });
  $("clear").addEventListener("click", () => { const it = item(); it.prices = {}; store(it); drawList(); drawRank(); drawBag(); $("save").focus(); });
  $("bag").addEventListener("click", e => {
    const { open, drop } = e.target.dataset;
    if (open) show({ ...db.items[open], cond: "any" }, true);
    if (drop) { db.items[drop].saved = false; keep(); drawRank(); drawBag(); }
  });

  show(Object.fromEntries(new URLSearchParams(location.search)));
}
