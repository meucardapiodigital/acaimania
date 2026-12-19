/* =====================================================================
   ÁREA DE ENTREGA NO MAPA (igual ao iFood) · Açaí Mania
   • O mapa é dividido em quadradinhos (≈110 m). Cada quadradinho pertence a uma faixa,
     e cada faixa tem a sua taxa e o seu tempo.
   • O cliente marca a casa dele no mapa (GPS ou rua + número) e a taxa sai sozinha.
   • O dono muda tudo no painel › Dados da loja › Área de entrega e taxas.
   • Mapa: OpenStreetMap (grátis, sem chave). Busca de endereço: Nominatim (OpenStreetMap).
   Sem faixas por enquanto.
   ===================================================================== */
(function () {
  /* mapa DESLIGADO ate o dono passar a area: painel > Dados da loja > Area de entrega e taxas. O ponto de cada unidade vem do unidades.js (Google Maps). */
  const PADRAO = {
    loja: UNID.atual.loja,
    ori: { lat: UNID.atual.loja.lat + .0005, lng: UNID.atual.loja.lng - .0005 },
    passo: 0.001,
    faixas: []
  };
  const num = v => typeof v === "number" ? v : parseFloat(String(v == null ? "" : v).replace(",", "."));
  const valida = a => !!a && a.loja && a.ori && num(a.passo) > 0 && Array.isArray(a.faixas) && a.faixas.length > 0;
  /* quadradinho de um ponto */
  const cel = (a, lat, lng) => [Math.floor((lng - a.ori.lng) / a.passo), Math.floor((a.ori.lat - lat) / a.passo)];
  const celK = (i, j) => i + "," + j;
  const limites = (a, i, j) => [[a.ori.lat - (j + 1) * a.passo, a.ori.lng + i * a.passo], [a.ori.lat - j * a.passo, a.ori.lng + (i + 1) * a.passo]];
  let CACHE = null, CACHE_A = null;
  function mapa(a) {   /* "i,j" -> índice da faixa */
    if (CACHE_A === a) return CACHE; const m = new Map();
    a.faixas.forEach((f, n) => String(f.c || "").split(";").forEach(k => { if (k) m.set(k, n); }));
    CACHE = m; CACHE_A = a; return m;
  }
  function faixa(a, lat, lng) {
    if (!valida(a) || !isFinite(lat) || !isFinite(lng)) return null;
    const [i, j] = cel(a, lat, lng), n = mapa(a).get(celK(i, j));
    if (n == null) return null; const f = a.faixas[n];
    return { n, km: f.km, taxa: f.taxa == null || f.taxa === "" ? null : num(f.taxa), min: num(f.min) || 0 };
  }
  const distKm = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dg = r(b.lng - a.lng);
    const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  /* caixa em volta de tudo (para a busca de endereço ficar só na região da loja) */
  function caixa(a) { const ks = [...mapa(a).keys()].map(k => k.split(",").map(Number)); if (!ks.length) return null;
    const is = ks.map(k => k[0]), js = ks.map(k => k[1]), m = 0.01;
    return { o: a.ori.lng + Math.min(...is) * a.passo - m, l: a.ori.lng + (Math.max(...is) + 1) * a.passo + m, n: a.ori.lat - Math.min(...js) * a.passo + m, s: a.ori.lat - (Math.max(...js) + 1) * a.passo - m }; }

  /* ---- Leaflet (biblioteca do mapa, fica na pasta lib/leaflet) ---- */
  let LP = null;
  function leaflet() {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    if (LP) return LP;
    const base = (document.currentScript && document.currentScript.src) || "";
    LP = new Promise((ok, er) => {
      const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "lib/leaflet/leaflet.css"; document.head.appendChild(css);
      const s = document.createElement("script"); s.src = "lib/leaflet/leaflet.js"; s.onload = () => ok(window.L); s.onerror = () => { LP = null; er(new Error("mapa")); };
      document.head.appendChild(s);
    });
    return LP;
  }
  const TILE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const ATRIB = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  function camada(L) { return L.tileLayer(TILE, { maxZoom: 19, attribution: ATRIB }); }

  /* ---- endereço <-> ponto (Nominatim, do OpenStreetMap). Só busca quando o cliente pede: no máximo 1 por segundo ---- */
  let ULT = 0; const espera = async () => { const d = 1100 - (Date.now() - ULT); if (d > 0) await new Promise(r => setTimeout(r, d)); ULT = Date.now(); };
  const NOM = "https://nominatim.openstreetmap.org/";
  async function busca(a, texto) {
    await espera(); const b = caixa(a) || caixa(PADRAO);
    const u = `${NOM}search?format=jsonv2&addressdetails=1&limit=5&countrycodes=br&accept-language=pt-BR&viewbox=${b.o},${b.n},${b.l},${b.s}&bounded=1&q=${encodeURIComponent(texto + ", Manaus, Amazonas")}`;
    const r = await fetch(u, { headers: { "Accept": "application/json" } }); if (!r.ok) throw new Error("busca");
    const l = await r.json(); return (Array.isArray(l) ? l : []).map(x => ({ lat: +x.lat, lng: +x.lon, rua: (x.address && (x.address.road || x.address.pedestrian)) || "", num: (x.address && x.address.house_number) || "", bairro: bairroDe(x.address), exato: !!(x.address && x.address.house_number) }));
  }
  function bairroDe(ad) { ad = ad || {}; return ad.suburb || ad.neighbourhood || ad.quarter || ad.city_district || ""; }
  async function endereco(lat, lng) {
    await espera(); const r = await fetch(`${NOM}reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=pt-BR&lat=${lat}&lon=${lng}`, { headers: { "Accept": "application/json" } });
    if (!r.ok) throw new Error("endereco"); const x = await r.json(); const ad = x.address || {};
    return { rua: ad.road || ad.pedestrian || "", num: ad.house_number || "", bairro: bairroDe(ad) };
  }

  window.AREA = { PADRAO, valida, cel, celK, limites, faixa, mapa, distKm, leaflet, camada, busca, endereco, num };
})();
