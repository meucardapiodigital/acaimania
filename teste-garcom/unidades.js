/* =====================================================================
   UNIDADES DA AÇAÍ MANIA (cardápio, painel e Painel Central)
   • Cada unidade é uma loja separada no banco: pedidos, cardápio, taxas, Pix, mesas e horário próprios.
   • A unidade vem no link: index.html?u=cidadenova · painel.html?u=cidadenova
   • Sem unidade no link, a página pergunta qual é antes de abrir.
   • DEMO vale para as três páginas: true = demonstração (senha 1234) · false = online (Firebase).
   ===================================================================== */
(function () {
  /* TESTE DO GARÇOM: tudo que esta cópia guarda no navegador leva "tg_" na frente, para nunca misturar com a loja no ar (mesmo endereço do GitHub) */
  for (const m of ["getItem", "setItem", "removeItem"]) { const o = Storage.prototype[m]; Storage.prototype[m] = function (k, ...r) { return o.call(this, "tg_" + k, ...r); }; }
  const LISTA = [
    { k: "jorgeteixeira", id: "tgacaimania", nome: "Jorge Teixeira", whatsapp: "",
      endereco: "Rua Mirra, 999 · Jorge Teixeira, Manaus - AM", loja: { lat: -3.0360935, lng: -59.9223383 }, email: "teste@teste" },
    { k: "cidadenova", id: "tgacaimaniacidadenova", nome: "Cidade Nova", whatsapp: "", /* o dono cadastra em Dados da loja */
      endereco: "R. Padre João Ribeiro · Cidade Nova, Manaus - AM", loja: { lat: -3.0233849, lng: -59.9598155 }, email: "teste@teste" }
  ];
  const CENTRAL = "";
  const Q = new URLSearchParams(location.search), PAG = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const painel = PAG.startsWith("painel"), dono = PAG.startsWith("dono");
  let atual = LISTA.find(u => u.k === Q.get("u")) || LISTA[0]; /* teste: sem unidade no link, abre a Jorge Teixeira */
  /* links antigos de acompanhamento são da primeira unidade · base=1: cardápio padrão lido pelo painel */
  if (!atual && !painel && !dono && (Q.has("pedido") || Q.has("base"))) atual = LISTA[0];
  const url = (pag, k, extra) => { const p = new URLSearchParams(extra || ""); p.delete("u"); const r = p.toString(); return pag + "?u=" + k + (r ? "&" + r : ""); };
  window.UNID = { DEMO: true, CENTRAL, LISTA, atual, url, site: "https://meucardapiodigital.github.io/acaimania/teste-garcom/" };
  if (atual) { if (!painel && !dono && !Q.has("base")) try { localStorage.setItem("acaimania_unidade", atual.k); } catch (e) {} }
  if (atual || dono) return;

  /* sem unidade: o resto da página não roda (vira texto escondido) e aparece a escolha */
  document.write('<plaintext hidden>');
  let ult = ""; try { ult = localStorage.getItem("acaimania_unidade") || ""; } catch (e) {}
  const css = `*{box-sizing:border-box;margin:0}html{background:#2a0542}body{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:26px 18px;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#fff;background:radial-gradient(circle at 50% 22%,#7a1fb0 0,#4b0f72 46%,#2a0542 100%)}
main{width:100%;max-width:440px;text-align:center}img{width:min(230px,56vw);height:auto;display:block;margin:0 auto 14px}h1{font:800 30px/1.1 "Baloo 2","Plus Jakarta Sans",sans-serif;text-wrap:balance}p{margin:6px 0 20px;color:#e6d3f3;font-size:15.5px;font-weight:600}
a{display:flex;align-items:center;gap:14px;text-align:left;text-decoration:none;color:#2a0542;background:#fff;border-radius:20px;padding:17px 18px;margin-top:12px}a:active{transform:scale(.985)}a:focus-visible{outline:3px solid #a8e05f;outline-offset:3px}a span{flex:1;min-width:0}a b{display:block;font:800 22px/1.15 "Baloo 2",sans-serif}a small{display:block;margin-top:2px;font-size:13.5px;font-weight:600;color:#6b4a80}a em{display:inline-block;font-style:normal;font-size:12px;font-weight:800;background:#a8e05f;color:#210533;border-radius:99px;padding:3px 10px;margin-top:7px}a svg{width:24px;height:24px;flex:none;fill:none;stroke:#7a1fb0;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
a.d{background:none;color:#fff;border:2px solid #a8e05f}a.d small{color:#e6d3f3}a.d svg{stroke:#a8e05f}`;
  const seta = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  const monta = () => {
    document.body.innerHTML = `<main><img src="img/logo.png" alt="Açaí Mania" width="520" height="520"><h1>${painel ? "Qual painel você quer abrir?" : "Em qual unidade você vai pedir?"}</h1><p>${painel ? "Cada unidade tem os seus pedidos e o seu cardápio." : "Escolha a mais perto de você."}</p>
${LISTA.map(u => `<a href="${url(painel ? "painel.html" : "index.html", u.k, location.search)}"><span><b>${u.nome}</b><small>${u.endereco}</small>${!painel && u.k === ult ? "<em>Você pediu aqui da última vez</em>" : ""}</span>${seta}</a>`).join("")}
${painel ? `<a class="d" href="dono.html"><span><b>Painel Central</b><small>Só para o proprietário</small></span>${seta}</a>` : ""}</main>`;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const f = document.createElement("link"); f.rel = "stylesheet"; f.href = "https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&family=Plus+Jakarta+Sans:wght@600;800&display=swap"; document.head.appendChild(f);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", monta); else monta();
})();
