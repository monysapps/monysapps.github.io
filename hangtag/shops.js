// The shops Hangtag searches. Each one answers through Shopify's public storefront search, so there is no key and no server.
// To add a shop that runs on Shopify, copy a line. "sex" is for shops that mostly sell to women ("w") or men ("m").
const SHOPS = [
  { host: "www.a-ma-maniere.com", name: "A Ma Maniére" },
  { host: "www.shopakira.com", name: "AKIRA", sex: "w" },
  { host: "www.allbirds.com", name: "Allbirds" },
  { host: "www.aloyoga.com", name: "Alo Yoga" },
  { host: "www.beginningboutique.com", name: "Beginning Boutique", sex: "w" },
  { host: "bdgastore.com", name: "Bodega" },
  { host: "www.chubbiesshorts.com", name: "Chubbies", sex: "m" },
  { host: "cncpts.com", name: "Concepts" },
  { host: "www.dtlr.com", name: "DTLR" },
  { host: "edikted.com", name: "Edikted", sex: "w" },
  { host: "www.everlane.com", name: "Everlane" },
  { host: "extrabutterny.com", name: "Extra Butter" },
  { host: "www.fashionnova.com", name: "Fashion Nova", sex: "w" },
  { host: "feature.com", name: "Feature" },
  { host: "www.goodamerican.com", name: "Good American", sex: "w" },
  { host: "kith.com", name: "Kith" },
  { host: "www.outdoorvoices.com", name: "Outdoor Voices" },
  { host: "us.princesspolly.com", name: "Princess Polly", sex: "w" },
  { host: "www.rainbowshops.com", name: "Rainbow", sex: "w" },
  { host: "www.rothys.com", name: "Rothy’s" },
  { host: "www.shoepalace.com", name: "Shoe Palace" },
  { host: "skims.com", name: "SKIMS", sex: "w" },
  { host: "sneakerpolitics.com", name: "Sneaker Politics" },
  { host: "www.socialstatuspgh.com", name: "Social Status" },
  { host: "www.stevemadden.com", name: "Steve Madden" },
  { host: "www.taylorstitch.com", name: "Taylor Stitch", sex: "m" },
  { host: "www.tecovas.com", name: "Tecovas" },
  { host: "thursdayboots.com", name: "Thursday Boots" },
  { host: "trueclassictees.com", name: "True Classic", sex: "m" },
  { host: "undefeated.com", name: "Undefeated" },
  { host: "www.windsorstore.com", name: "Windsor", sex: "w" },
];

const Finder = (() => {
  const API = "/api/2026-10/graphql.json";
  const FIELDS = "nodes{... on Product{id title vendor productType handle featuredImage{url(transform:{maxWidth:480}) width height} variants(first:40){nodes{id availableForSale sku barcode price{amount currencyCode} compareAtPrice{amount} selectedOptions{name value}}}}}";
  const SEARCH = `query($q:String!,$f:[ProductFilter!]){near:search(query:$q,first:40,types:PRODUCT,unavailableProducts:HIDE,productFilters:$f){${FIELDS}} low:search(query:$q,first:30,types:PRODUCT,sortKey:PRICE,unavailableProducts:HIDE,productFilters:$f){${FIELDS}}}`;

  // Words that mean the same thing. The left word is what someone types, the right ones also count as a match.
  const ALSO = {
    bag: "tote purse handbag backpack crossbody clutch satchel", tote: "", shoe: "sneaker boot heel loafer sandal footwear flat", sneaker: "shoe trainer footwear", trainer: "sneaker shoe footwear",
    jean: "denim", denim: "jean", sweater: "jumper knit pullover cardigan", jumper: "sweater pullover", pant: "trouser chino", trouser: "pant", top: "tee blouse cami tank shirt bodysuit",
    coat: "trench parka overcoat", hoodie: "hoody hooded", legging: "tight", gray: "grey", grey: "gray", swimsuit: "bikini swim swimwear", earring: "hoop stud", tan: "camel", camel: "tan",
  };
  // Nicknames people type, spelled the way shops write them.
  const NICK = { af1: "air force 1", af1s: "air force 1", "air force ones": "air force 1", "air force one": "air force 1", airforce: "air force", airforces: "air force 1", "air forces": "air force 1", aj1: "air jordan 1", aj1s: "air jordan 1", aj3: "air jordan 3", aj4: "air jordan 4", aj11: "air jordan 11", airmax: "air max", nb: "new balance", tnf: "the north face", northface: "north face", jeanjacket: "jean jacket", jordans: "air jordan", timbs: "timberland", yeezys: "yeezy", docs: "dr martens", cardi: "cardigan", sweats: "sweatpants", lbd: "little black dress" };
  const NICKS = new RegExp(`\\b(${Object.keys(NICK).sort((a, b) => b.length - a.length).join("|")})\\b`, "gi");
  const stem = w => /^\d+s$/.test(w) ? w.slice(0, -1) : /(ss|sh|ch|x|z)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
  const words = s => String(s ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’`]s\b/g, "s").replace(/\bt[\s-]?shirts?\b/g, "tee").split(/[^a-z0-9.]+/).map(w => stem(w.replace(/^\.+|\.+$/g, ""))).filter(Boolean);
  // True when two longer words differ by one letter or one swap, like "addidas" and "adidas".
  const typo = (a, b) => {
    if (a.length < 4 || b.length < 4 || a[0] !== b[0] || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
    let i = 0, j = 0;
    while (i < a.length && a[i] === b[i]) i++;
    while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++;
    const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j);
    return Math.max(x.length, y.length) <= 1 || x.length === 2 && x === y[1] + y[0];
  };
  const hit = (w, set) => set.has(w) || (ALSO[w] || "").split(" ").some(a => a && set.has(a));

  const SKIP = new Set(words("a an the for with and in of to cheap cheapest best sale buy under size"));
  const WOMEN = /\b(women'?s?|womens|wmns|ladies|female)\b/i, MEN = /\b(men'?s?|mens|male)\b/i, KIDS = /\b(kid'?s?|youth|infants?|toddlers?|preschool|pre-school|grade school|crib|gs|ps|td|little kids|big kids|juniors? size)\b/i;
  const SIZES = { xsmall: "xs", small: "s", medium: "m", large: "l", xlarge: "xl", xxl: "2xl", xxlarge: "2xl", xxxl: "3xl" };
  const size = s => { const t = String(s).toLowerCase().replace(/^(us|size|uk)\s+/, "").replace(/[\s-]/g, ""); return SIZES[t] || t; };

  // Turns what someone typed into what to look for. "women's boots size 8" sets who and size by itself.
  function read(search) {
    let q = search.q, want = search.size, who = search.who;
    q = q.replace(/\bsize\s+(\S+)/i, (_, s) => { want ||= s; return " "; });
    if (!who) who = KIDS.test(q) ? "kids" : WOMEN.test(q) ? "women" : MEN.test(q) ? "men" : "";
    q = q.replace(NICKS, w => NICK[w.toLowerCase()]).replace(/\b(\d+)['’]?s\b/gi, "$1");
    q = q.replace(/\b(wo)?men['’]?s?\b|\bkids?['’]?\b/gi, " ").replace(/\s+/g, " ").trim() || search.q;
    return { q, who, size: want ? size(want) : "", max: search.max, words: words(q).filter(w => !SKIP.has(w)) };
  }

  const shout = t => /[a-z]/.test(t) ? t : t.toLowerCase().replace(/(^|[\s/("-])([a-z])/g, (_, a, b) => a + b.toUpperCase());

  // One product from a shop, as the cheapest version of it that fits the search. Null when it doesn't fit.
  function fit(shop, p, want, rank) {
    if (!p?.variants) return null;
    const label = [p.title, p.productType, p.handle.replace(/-/g, " ")].join(" ");
    const all = p.variants.nodes, kid = KIDS.test(label) || all.length > 0 && all.every(v => v.selectedOptions.some(o => /^\d+(\.\d)?\s?[cy]$/i.test(o.value)));
    if (kid !== (want.who === "kids")) return null;
    const w = WOMEN.test(label) || shop.sex === "w" && !MEN.test(label), m = MEN.test(label) || shop.sex === "m" && !WOMEN.test(label);
    if (want.who === "women" && m && !w || want.who === "men" && w && !m) return null;
    const base = new Set(words([p.title, p.vendor, p.productType].join(" ")));
    const missing = want.words.filter(x => !hit(x, base));
    let best = null;
    for (const v of all) {
      const price = +v.price.amount;
      if (!v.availableForSale || v.price.currencyCode !== "USD" || !(price > 0) || want.max && price > want.max) continue;
      if (want.size && !v.selectedOptions.some(o => size(o.value) === want.size || o.value.split(/[\/|,]/).some(x => size(x.trim()) === want.size))) continue;
      const own = new Set(words(v.selectedOptions.map(o => o.value).concat(v.sku, v.barcode).join(" ")));
      // The 4 in "jordan 4" is part of the name, so a size 4 must not count for it.
      const off = missing.filter(x => /^\d{1,2}(\.\d)?$/.test(x) || !hit(x, own));
      if (!best || off.length < best.off.length || off.length === best.off.length && price < best.price) best = { v, price, off, own };
    }
    if (!best) return null;
    // 0 has every word. 1 is close: a likely typo, or one word missing that isn't the last, which is nearly always the kind of item.
    // 2 has at least half the words, and only shows when nothing better turns up.
    const near = [...base, ...best.own], off = best.off.filter(x => !near.some(y => typo(x, y)));
    const tier = !best.off.length ? 0 : !off.length || off.length === 1 && want.words.length > 1 && off[0] !== want.words.at(-1) ? 1 : 2;
    if (tier === 2 && off.length > want.words.length / 2) return null;
    const was = +best.v.compareAtPrice?.amount || 0, n = best.v.id.split("/").pop().split("?")[0];
    return {
      key: shop.host + "/" + n, host: shop.host, shop: shop.name, variant: best.v.id, title: shout(p.title.trim()), tier, rank, price: best.price, was: was > best.price ? was : 0,
      img: /^https:\/\//.test(p.featuredImage?.url || "") ? p.featuredImage.url : "", url: `https://${shop.host}/products/${encodeURIComponent(p.handle)}?variant=${n}`,
      wide: p.featuredImage?.width > p.featuredImage?.height * .9, codes: all.map(v => v.barcode).filter(c => /^\d{11,14}$/.test(c || "")), id: p.id,
    };
  }

  async function ask(host, query, variables, signal) {
    const stop = AbortSignal.any ? AbortSignal.any([AbortSignal.timeout(12000), ...(signal ? [signal] : [])]) : signal;
    const r = await fetch(`https://${host}${API}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }), signal: stop, credentials: "omit", referrerPolicy: "origin" });
    const d = await r.json();
    if (!r.ok || !d.data) throw Error(host);
    return d.data;
  }

  async function search(shop, want, signal) {
    const d = await ask(shop.host, SEARCH, { q: want.q, f: want.max ? [{ price: { max: want.max } }] : [] }, signal);
    const seen = new Map();
    // rank is the shop's own order, best match first. The low list is only sorted by price, so it ranks last.
    const add = (list, at) => (list || []).forEach((p, i) => { if (p?.id && !seen.has(p.id)) seen.set(p.id, fit(shop, p, want, at ?? i)); });
    add(d.near?.nodes); add(d.low?.nodes, 99);
    return [...seen.values()].filter(Boolean);
  }

  // Puts the same item from different shops together, by barcode, cheapest first.
  function join(items) {
    const owner = new Map(), groups = [];
    for (const it of [...items].sort((a, b) => a.price - b.price)) {
      const g = it.codes.map(c => owner.get(c)).find(Boolean);
      if (g) { if (![g.top, ...g.more].some(x => x.host === it.host)) g.more.push(it); else if (g.top.host !== it.host || g.top.id !== it.id) { groups.push({ top: it, more: [] }); continue; } }
      const mine = g || { top: it, more: [] };
      if (!g) groups.push(mine);
      for (const c of it.codes) if (!owner.has(c)) owner.set(c, mine);
    }
    return groups;
  }

  // Today's prices for saved items, by variant id. Missing ones are no longer sold.
  async function recheck(host, ids) {
    const d = await ask(host, "query($ids:[ID!]!){nodes(ids:$ids){... on ProductVariant{id availableForSale price{amount}}}}", { ids });
    return new Map(ids.map((id, i) => [id, d.nodes[i]?.price ? { price: +d.nodes[i].price.amount, sold: !d.nodes[i].availableForSale } : { sold: true }]));
  }
  return { read, search, join, recheck };
})();
