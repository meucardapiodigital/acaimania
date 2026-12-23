/* =====================================================================
   TELA DO GARÇOM   (sistema Lima Tech) · abre em garcom.html
   • Entra por último no index.html e só funciona com ?garcom=1.
   • Usa o cardápio, os preços, os sabores e os esgotados do próprio index.html:
     não existe um segundo cardápio para manter.
   • O pedido vai para o mesmo lugar do pedido de mesa do cliente, então o painel não muda.
   ===================================================================== */
(function () {
"use strict";
if (!/[?&]garcom=1/.test(location.search)) return;

const KC = "garcom_carrinhos_" + LOJA_ID;
const semAc = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const nMesa = v => { const s = String(v ?? "").trim().replace(/^mesa\s*/i, ""); return /^\d+$/.test(s) ? String(+s) : s.toUpperCase(); };
const hm = t => new Date(t).toLocaleTimeString("pt-BR", { timeZone: "America/Manaus", hour: "2-digit", minute: "2-digit" });
const dur = t => { const m = Math.max(0, Math.floor((Date.now() - t) / 60000)); return m < 1 ? "agora" : m < 60 ? m + " min" : Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0"); };
const ST = { recebido: "Aguardando o painel da loja", preparo: "Em preparo", pronto: "Pronto", entregue: "Na mesa" };

/* ---------- estilo ---------- */
const css = document.createElement("style");
css.textContent = `
body.gar{overflow:hidden!important}
body.gar #pag0,body.gar #cbar,body.gar #trkBtn,body.gar #intro,body.gar #moto{display:none!important}
#gar{position:fixed;inset:0;scroll-padding:84px 0 100px;z-index:35;overflow:auto;background:#210533;color:#fff;font-size:16px;-webkit-overflow-scrolling:touch}
#gar .gw{max-width:720px;margin:0 auto;padding:0 14px 110px}
:where(#gar) button{font-family:inherit;font-size:inherit;color:inherit;cursor:pointer}
#gar button:focus-visible,#gar input:focus-visible{outline:3px solid #a8e05f;outline-offset:2px}
.gTop{position:sticky;top:0;z-index:3;background:#210533;margin:0 -14px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;display:flex;align-items:center;gap:10px;min-height:64px}
.gTop h1{flex:1;min-width:0;font-size:22px;font-weight:700;line-height:1.15;margin:0}
.gTop h1 small{display:block;font-size:14px;font-weight:500;color:#d9c2e8}
.gIc{flex:none;min-width:48px;height:48px;padding:0 14px;border-radius:12px;background:#3b1057;border:0;font-weight:700}
.gLeg{display:flex;gap:16px;font-size:14px;color:#d9c2e8;margin:4px 0 12px}
.gMs{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px}
.gM{min-height:104px;border-radius:14px;border:2px solid #7d4a9e;background:transparent;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:10px 12px;text-align:left}
.gM b{font-size:32px;line-height:1;font-weight:700}.gM span{font-size:13.5px;line-height:1.3;color:#d9c2e8}
.gM.oc{background:#7a1fb0;border-color:#7a1fb0}.gM.oc span{color:#fff}
.gM.pr{background:#a8e05f;border-color:#a8e05f;color:#210533}#gar .gM.pr{color:#210533}.gM.pr span{color:#210533;font-weight:700}
.gAv{padding:12px 14px;border-radius:12px;background:#a8e05f;color:#210533;font-weight:700;margin:4px 0 12px}
.gP{background:#3b1057;border-radius:14px;padding:13px 14px;margin-bottom:10px}
.gP .h{display:flex;justify-content:space-between;gap:10px;font-weight:700}.gP .h span:last-child{white-space:nowrap}
.gP .s{font-size:14px;color:#d9c2e8;margin:2px 0 8px}.gP .s.pr{color:#a8e05f;font-weight:700}
.gP p{margin:5px 0;line-height:1.35}.gP p small{display:block;color:#d9c2e8;font-size:14px}
.gB{display:block;width:100%;min-height:54px;padding:12px 16px;border:0;border-radius:14px;font-weight:700;font-size:17px;background:#a8e05f}
#gar .gB{color:#210533}#gar .gB.b2{background:#54207a;color:#fff}.gB:disabled{opacity:.55}
.gP .gB{margin-top:10px}
.gTo{display:flex;justify-content:space-between;align-items:baseline;font-size:18px;font-weight:700;padding:10px 2px 4px}.gTo b{font-size:28px}
.gNo{font-size:14px;color:#d9c2e8;line-height:1.4;margin:0 2px 14px}
.gFx{position:fixed;left:0;right:0;bottom:0;z-index:4;background:#210533;padding:10px 14px calc(12px + env(safe-area-inset-bottom))}
.gFx>div{max-width:692px;margin:0 auto}.gFx .gB{display:flex;justify-content:space-between;align-items:center}.gFx .gB.ce{justify-content:center}
.gIn{width:100%;height:50px;border-radius:12px;border:2px solid #7d4a9e;background:#210533;color:#fff;font:inherit;padding:0 14px}
textarea.gIn{height:auto;padding:12px 14px;display:block}.gIn::placeholder{color:#b99acb}
.gLb{display:block;font-weight:700;margin:14px 2px 6px}
.gCh{display:flex;gap:8px;overflow-x:auto;margin:10px -14px;padding:2px 14px;scrollbar-width:none}.gCh::-webkit-scrollbar{display:none}
.gCh button{flex:none;min-height:44px;padding:0 16px;border-radius:999px;border:0;background:#3b1057;font-weight:700}
#gar .gCh button.on{background:#a8e05f;color:#210533}
.gI{display:flex;align-items:stretch;border-bottom:1px solid #452060}
.gI .n{flex:1;min-width:0;min-height:62px;padding:10px 8px 10px 2px;background:none;border:0;text-align:left;line-height:1.3}
.gI .n b{font-weight:700}.gI .n small{display:block;color:#d9c2e8;font-size:14px;margin-top:1px}
.gI .n em{font-style:normal;display:inline-block;margin-right:7px;min-width:24px;padding:0 6px;border-radius:7px;background:#a8e05f;color:#210533;font-weight:700;text-align:center}
.gI .m{flex:none;align-self:center;width:52px;height:48px;border:0;border-radius:12px;background:#54207a;font-size:24px;font-weight:700}
.gI.off{opacity:.5}
.gQ{display:flex;align-items:center;gap:4px}.gQ button{width:48px;height:48px;border:0;border-radius:12px;background:#54207a;font-size:24px;font-weight:700}.gQ span{min-width:32px;text-align:center;font-weight:700;font-size:18px}
.gDu{display:flex;gap:10px}.gFo{display:grid;grid-template-columns:1fr 1fr;gap:10px}.gFo button{min-height:58px;border:2px solid #7d4a9e;border-radius:14px;background:transparent;font-weight:700;font-size:17px}#gar .gFo button.on{background:#a8e05f;border-color:#a8e05f;color:#210533}
.gVz{padding:34px 10px;text-align:center;color:#d9c2e8;line-height:1.5}
.gEr{color:#ffb4a8;font-weight:700;margin:12px 2px;line-height:1.4}
.gTb{display:flex;gap:8px;margin:2px 0 14px}.gTb button{flex:1;min-height:50px;border-radius:12px;border:2px solid #7d4a9e;background:transparent;font-weight:700}#gar .gTb button.on{background:#a8e05f;border-color:#a8e05f;color:#210533}
.gKp{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}.gKp div{background:#3b1057;border-radius:14px;padding:12px 14px}.gKp small{display:block;font-size:14px;color:#d9c2e8}.gKp b{font-size:22px;line-height:1.3}.gKp .w{grid-column:1/-1}.gKp .w b{font-size:34px;line-height:1.15}
/* cardápio do cliente dentro da tela do garçom: a página de sempre aparece por baixo, com a barra da mesa em cima */
html:has(body.gcard){scroll-padding-top:120px}
body.gar.gcard{overflow:auto!important;padding-top:68px}body.gar.gcard.sheetOn{overflow:hidden!important}body.gar.gcard #pag0{display:block!important;overflow:clip;padding-bottom:90px}body.gar.gcard .cats{top:68px}
body.gar.gcard #dlP,body.gar.gcard #unP,body.gar.gcard .addr,body.gar.gcard .igT,body.gar.gcard .foot{display:none!important}
body.gar.gcard #gar{background:none;overflow:hidden;pointer-events:none}body.gar.gcard #gar .gw{max-width:none;padding-bottom:0}body.gar.gcard .gTop,body.gar.gcard .gFx,body.gar.gcard .gAv{pointer-events:auto}
.gLo{min-height:100%;display:flex;flex-direction:column;justify-content:center;max-width:380px;margin:0 auto;padding:24px 18px}
.gLo img{width:150px;margin:0 auto 20px;display:block}.gLo h1{font-size:26px;margin:0 0 4px}.gLo .gB{margin-top:20px}`;
document.head.appendChild(css);
document.body.classList.add("gar");
document.title = "Garçom";
{ const i = document.getElementById("intro"); if (i) i.remove(); }
const G = document.createElement("div"); G.id = "gar"; document.body.appendChild(G);

/* ---------- estado ---------- */
let NOME = "", MEU = [], TODOS = [], PEDS = [], ALT = [], CARREGOU = false, CAT = "", BUSCA = "", ENV = false, PRONTOS = null, PENDE = {}, ENTRA = false;

/* um carrinho por mesa, guardado no aparelho: recarregar a tela não perde o que ainda não foi enviado */
let CARR = {}; { const c = lsG(KC); if (c && c.dia === hojeISO()) CARR = c.m || {}; }
const salvaCarr = () => lsS(KC, { dia: hojeISO(), m: CARR });
const dados = k => CARR[k] || (CARR[k] = { itens: [], obs: "", nome: "" });
const qtd = l => l.reduce((a, x) => a + x.q, 0), soma = l => l.reduce((a, x) => a + x.q * x.pr, 0);
const rota = () => { const [v, k] = decodeURIComponent(location.hash.slice(1)).split("/"); return { v: v || "meu", k: k || "" }; };
const vai = h => { location.hash = h; };
const mesas = () => { const s = new Set(listaMz()); PEDS.forEach(p => s.add(nMesa(p.mesa))); return [...s].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true })); };
const daMesa = k => PEDS.filter(p => nMesa(p.mesa) === k).sort((a, b) => a.criado - b.criado);
const chegou = k => ALT.find(a => nMesa(a.mesa) === k);
const pago = ps => ps.reduce((a, p) => a + GARCONS.pago(p), 0);
let EU = null, RC = { fp: "", v: "", rec: "" }, RECEB = false;
const v2 = n => n.toFixed(2).replace(".", ",");

/* ---------- telas ---------- */
const topo = (t, sub, volta, dir) => `<div class="gTop">${volta ? `<button class="gIc" data-vai="${volta}" aria-label="Voltar">←</button>` : ""}<h1>${t}${sub ? `<small>${sub}</small>` : ""}</h1>${dir || ""}</div>`;
const fechada = () => ABERTO ? "" : `<div class="gAv">A loja está fechada no painel. Abra a loja para lançar pedidos.</div>`;

function tLogin() {
  return `<form class="gLo" id="gLogin"><img src="img/logo.png" alt=""><h1>Tela do garçom</h1><p class="gNo">Entre com o seu nome e o seu telefone, do jeito que a loja cadastrou.</p>
  <label class="gLb" for="gN">Seu nome</label><input class="gIn" id="gN" maxlength="30" autocomplete="username" required>
  <label class="gLb" for="gS">Senha: seu telefone com DDD</label><input class="gIn" id="gS" type="tel" inputmode="tel" autocomplete="off" placeholder="92 90000-0000" required>
  <div class="gEr" id="gE" role="alert"></div><button class="gB">Entrar</button></form>`;
}
const abas = v => `<div class="gTb"><button data-vai="meu" class="${v === "meu" ? "on" : ""}" aria-pressed="${v === "meu"}">Meu painel</button><button data-vai="mesas" class="${v === "mesas" ? "on" : ""}" aria-pressed="${v === "mesas"}">Mesas e cardápio</button></div>`;
/* painel do garçom: vendido = pedidos que ele lançou; recebido = pagamentos que ele registrou, de qualquer pedido */
function tMeu() {
  const tot = MEU.reduce((a, p) => a + (+p.total || 0), 0), f = {}; GARCONS.FORMAS.forEach(x => f[x] = 0);
  TODOS.forEach(p => (p.pagamentos || []).forEach(x => { if (x.porId === EU.id) f[x.fp] = (f[x.fp] || 0) + (+x.v || 0); }));
  const rec = Object.values(f).reduce((a, v) => a + v, 0), ab = MEU.reduce((a, p) => a + (p.mesaLib ? 0 : GARCONS.falta(p)), 0);
  return topo("Meu painel", "Hoje · " + esc(NOME), "", `<button class="gIc" data-sair>Sair</button>`) + abas("meu")
    + `<button class="gB" data-vai="mesas" style="margin-bottom:12px">Anotar pedido</button><div class="gKp"><div class="w"><small>Você vendeu hoje</small><b>${brl(tot)}</b></div><div><small>Pedidos</small><b>${MEU.length}</b></div><div><small>Ainda não pago</small><b>${brl(ab)}</b></div></div>
    <div class="gTo"><span>Você recebeu</span><b>${brl(rec)}</b></div><div class="gKp">${Object.entries(f).map(([k, v]) => `<div><small>${esc(k)}</small><b>${brl(v)}</b></div>`).join("")}</div>
    ${f.Dinheiro ? `<p class="gNo">Entregue ao caixa os ${brl(f.Dinheiro)} recebidos em dinheiro.</p>` : ""}
    <div class="gLb">Seus pedidos</div>` + (MEU.length ? MEU.slice().sort((a, b) => b.criado - a.criado).map(p => { const r = p.mesaLib ? 0 : GARCONS.falta(p);
      return `<div class="gP"><div class="h"><span>Mesa ${esc(nMesa(p.mesa))} · #${esc(p.num)}</span><span>${brl(+p.total || 0)}</span></div><div class="s">${hm(p.criado)} · ${ST[p.status] || esc(p.status)} · ${r ? "falta pagar " + brl(r) : "pago"}</div><p><small>${(p.itens || []).map(i => i.q + "x " + esc(i.n)).join(", ")}</small></p></div>`; }).join("") : `<div class="gVz">Você ainda não lançou pedidos hoje.</div>`);
}
function tMesas() {
  const ls = mesas(); let oc = 0;
  const h = ls.map(k => { const ps = daMesa(k), ch = !ps.length && chegou(k), pr = ps.some(p => p.status === "pronto"), n = qtd(dados(k).itens); if (ps.length || ch) oc++;
    const linha = pr ? "Pedido pronto" : ps.length ? brl(ps.reduce((a, p) => a + (+p.total || 0), 0)) : ch ? "Cliente na mesa" : "Livre";
    return `<button class="gM${pr ? " pr" : ps.length || ch ? " oc" : ""}" data-vai="${ps.length || ch ? "mesa" : "pedir"}/${esc(k)}" aria-label="Mesa ${esc(k)}, ${linha}"><b>${esc(k)}</b><span>${linha}${ps.length ? "<br>" + dur(ps[0].criado) : ""}${n ? `<br>${n} sem enviar` : ""}</span></button>`; }).join("");
  return topo("Qual é a mesa?", "Garçom: " + esc(NOME), "", `<button class="gIc" data-sair>Sair</button>`) + abas("mesas") + fechada()
    + `<div class="gLeg"><span>${ls.length - oc} livres</span><span>${oc} ocupadas</span></div>` + (CARREGOU ? `<div class="gMs">${h}</div>` : `<div class="gVz">Carregando as mesas…</div>`);
}
function tMesa(k) {
  const ps = daMesa(k), tot = ps.reduce((a, p) => a + (+p.total || 0), 0), pg = pago(ps), n = qtd(dados(k).itens);
  return topo("Mesa " + esc(k), ps.length ? "Aberta às " + hm(ps[0].criado) : chegou(k) ? "Cliente escolhendo pelo QR Code" : "Livre", "mesas") + fechada()
    + (ps.length ? ps.map(p => `<div class="gP"><div class="h"><span>Pedido #${esc(p.num)}</span><span>${brl(+p.total || 0)}</span></div>
      <div class="s${p.status === "pronto" ? " pr" : ""}">${ST[p.status] || esc(p.status)} · ${hm(p.criado)}${p.garcom ? " · " + esc(p.garcom) : " · pedido pelo cliente"}</div>
      ${(p.itens || []).map(i => `<p>${i.q}x ${esc(i.n)}${(i.det || []).map(d => `<small>${esc(d)}</small>`).join("")}</p>`).join("")}${p.obs ? `<p><small>Obs.: ${esc(p.obs)}</small></p>` : ""}
      ${p.status === "pronto" ? `<button class="gB" data-entrega="${esc(p.id)}">Entreguei na mesa</button>` : ""}</div>`).join("")
      + `<div class="gTo"><span>Total da mesa</span><b>${brl(tot)}</b></div>${pg > 0.004 ? `<div class="gTo"><span>Falta pagar</span><b>${brl(Math.max(0, tot - pg))}</b></div>` : ""}
      <p class="gNo">${pg < tot - 0.004 ? "Cobre na maquininha e registre aqui como o cliente pagou." : "Conta paga. O caixa confere e libera a mesa no painel."}</p>`
      : `<div class="gVz">Nenhum pedido nesta mesa ainda.</div>`)
    + `<div class="gFx"><div class="gDu"><button class="gB ce${GARCONS.resta(ps) ? " b2" : ""}" data-vai="pedir/${esc(k)}">${n ? `Continuar pedido (${n})` : ps.length ? "Mais itens" : "Fazer pedido"}</button>${GARCONS.resta(ps) ? `<button class="gB ce" data-vai="receber/${esc(k)}">Receber conta</button>` : ""}</div></div>`;
}
const direto = p => p.tams.length === 1 && !(p.esc || []).length && !p.esc12 && !p.opc && !ehPizza(p);
function grupos() {
  const l = SECOES.map(s => ({ k: s.k, t: s.chip || s.tarja, its: PRATOS.filter(p => p.s === s.k).map(p => ({ id: p.id, n: p.n, nc: ehPizza(p) ? "Pizza " + p.n : p.n, d: p.d, cb: p.s === "esp" ? p.d : "", v: p.min, mais: p.tams.length > 1, off: p.lock, dir: direto(p) })) }));
  l.push({ k: "beb", t: SOBREMESAS.length ? "Bebidas e sobremesas" : "Bebidas", its: Object.entries(SIMPLES).map(([id, s]) => ({ id, simp: 1, n: s.n, nc: s.n, d: "", v: s.pr, dir: !s.fl })) });
  return l.filter(g => g.its.length);
}
function listaItens(k) {
  const gs = grupos(), q = semAc(BUSCA).trim(), car = dados(k).itens; if (!gs.some(g => g.k === CAT)) CAT = gs.length ? gs[0].k : "";
  const its = q ? gs.flatMap(g => g.its.filter(i => q.split(/\s+/).every(w => semAc(i.nc + " " + i.d).includes(w)))) : (gs.find(g => g.k === CAT) || { its: [] }).its;
  if (q) its.sort((a, b) => q.split(/\s+/).every(w => semAc(b.nc).includes(w)) - q.split(/\s+/).every(w => semAc(a.nc).includes(w)));
  return `<div class="gCh"${q ? " hidden" : ""}>${gs.map(g => `<button data-cat="${g.k}" class="${g.k === CAT ? "on" : ""}" aria-pressed="${g.k === CAT}">${esc(g.t)}</button>`).join("")}</div>`
    + (its.map(i => { const n = qtd(car.filter(c => c.n === i.nc)); return `<div class="gI${i.off ? " off" : ""}"><button class="n" data-it="${i.id}"${i.simp ? " data-simp" : ""}${i.off ? " disabled" : ""}>${n ? `<em>${n}</em>` : ""}<b>${esc(i.nc)}</b>${i.cb ? `<small>${esc(i.cb)}</small>` : ""}<small>${i.off ? "Esgotado hoje" : (i.mais ? "a partir de " : "") + brl(i.v)}</small></button>${i.dir && !i.off ? `<button class="m" data-mais="${i.id}"${i.simp ? " data-simp" : ""} aria-label="Adicionar 1 ${esc(i.nc)}">+</button>` : ""}</div>`; }).join("")
      || `<div class="gVz">Nenhum item encontrado. Tente outro nome.</div>`);
}
const barra = k => { const l = dados(k).itens, n = qtd(l); return n ? `<div class="gFx"><div><button class="gB" data-vai="revisar/${esc(k)}"><span>Revisar pedido (${n})</span><span>${brl(soma(l))}</span></button></div></div>` : ""; };
/* o mesmo cardápio que o cliente vê */
const tCard = k => topo("Mesa " + esc(k), "Toque no item para anotar", daMesa(k).length ? "mesa/" + esc(k) : "mesas", `<button class="gIc" data-vai="buscar/${esc(k)}">Buscar</button>`) + fechada() + barra(k);
function tPedir(k) {
  return topo("Buscar item", "Mesa " + esc(k), "pedir/" + esc(k)) + fechada()
    + `<input class="gIn" id="gBu" type="search" placeholder="Buscar item" aria-label="Buscar item" value="${esc(BUSCA)}" autocomplete="off"><div id="gLi">${listaItens(k)}</div><div id="gBa">${barra(k)}</div>`;
}
function tRevisar(k) {
  const d = dados(k), l = d.itens;
  return topo("Conferir pedido", "Mesa " + esc(k), "pedir/" + esc(k)) + fechada()
    + (l.length ? l.map((x, i) => `<div class="gP"><div class="h"><span>${esc(x.n)}</span><span>${brl(x.pr * x.q)}</span></div>${x.det.map(t => `<p><small>${esc(t)}</small></p>`).join("")}
      <div class="gQ"><button data-q="-1" data-i="${i}" aria-label="Tirar 1 ${esc(x.n)}">−</button><span>${x.q}</span><button data-q="1" data-i="${i}" aria-label="Mais 1 ${esc(x.n)}">+</button></div></div>`).join("")
      + `<label class="gLb" for="gNo">Nome do cliente (opcional)</label><input class="gIn" id="gNo" maxlength="40" autocomplete="off" value="${esc(d.nome)}">
      <label class="gLb" for="gOb">Observação para a cozinha (opcional)</label><textarea class="gIn" id="gOb" rows="2" maxlength="200">${esc(d.obs)}</textarea>
      <div class="gEr" id="gE" role="alert"></div>
      <div class="gFx"><div><button class="gB" id="gEnv"${ENV || !ABERTO ? " disabled" : ""}><span>${ENV ? "Enviando…" : "Enviar para a cozinha"}</span><span>${brl(soma(l))}</span></button></div></div>`
      : `<div class="gVz">O pedido está vazio.</div><button class="gB" data-vai="pedir/${esc(k)}">Escolher itens</button>`);
}
function tReceber(k) {
  const ps = daMesa(k), f = GARCONS.resta(ps);
  return topo("Receber conta", "Mesa " + esc(k), "mesa/" + esc(k)) + (!f ? `<div class="gVz">Não há nada a receber nesta mesa.</div>` : `<div class="gTo"><span>Falta pagar</span><b>${brl(f)}</b></div>
    <div class="gLb">Como o cliente pagou?</div><div class="gFo">${GARCONS.FORMAS.map(x => `<button data-fp="${x}" class="${x === RC.fp ? "on" : ""}" aria-pressed="${x === RC.fp}">${x}</button>`).join("")}</div>
    <label class="gLb" for="gVa">Valor pago</label><input class="gIn" id="gVa" inputmode="decimal" autocomplete="off" value="${esc(RC.v || v2(f))}"><p class="gNo" style="margin-top:6px">Se dividirem a conta, mude o valor e registre uma parte de cada vez.</p>
    ${RC.fp === "Dinheiro" ? `<label class="gLb" for="gRe">Quanto o cliente entregou (opcional)</label><input class="gIn" id="gRe" inputmode="decimal" autocomplete="off" value="${esc(RC.rec)}">` : ""}
    <div class="gTo" id="gTr"></div><div class="gEr" id="gE" role="alert"></div><div class="gFx"><div><button class="gB ce" id="gRec"></button></div></div>`);
}
function contaRec(k) { const b = $("#gRec"); if (!b) return null; const f = GARCONS.resta(daMesa(k)), v = GARCONS.num($("#gVa").value), rec = $("#gRe") ? GARCONS.num($("#gRe").value) : 0, din = RC.fp === "Dinheiro";
  const er = v > f + 0.004 ? "O valor é maior do que falta pagar." : din && rec && rec < v ? "O dinheiro entregue é menor que o valor." : "";
  $("#gE").textContent = er; $("#gTr").innerHTML = din && rec > v ? `<span>Troco</span><b>${brl(rec - v)}</b>` : ""; b.disabled = RECEB || !!er || !RC.fp || !(v > 0); b.textContent = RECEB ? "Registrando…" : !RC.fp ? "Escolha a forma de pagamento" : "Registrar " + brl(v); return { v, rec }; }
async function recebe(k) { const x = contaRec(k); if (!x || RECEB || $("#gRec").disabled) return; RECEB = true; contaRec(k); const fp = RC.fp;
  try { const t = await GARCONS.receber(daMesa(k), fp, x.v, x.rec, EU); RECEB = false; RC = { fp: "", v: "", rec: "" }; aviso(brl(x.v) + " registrado" + (t ? " · troco " + brl(t) : "")); document.activeElement && document.activeElement.blur(); if (GARCONS.resta(daMesa(k)) > 0.004) { HTML = ""; desenha(); } else vai("mesa/" + k); }
  catch (e) { RECEB = false; contaRec(k); $("#gE").textContent = e.message || "O pagamento não foi registrado. Tente de novo."; } }
let ULT = "", HTML = "";
function desenha() {
  if (ENTRA && !NOME) return;
  const r = rota(), ch = NOME ? r.v + "/" + r.k : "login", ok = r.v === "mesas" || r.v === "meu" || mesas().includes(r.k);
  /* não redesenha por baixo de quem está digitando */
  if (ch === ULT && G.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { if (r.v === "buscar" && NOME) parcial(r.k); return; }
  const card = !!NOME && r.v === "pedir" && ok; if (card && !document.body.classList.contains("gcard")) { CART = []; upd(); } document.body.classList.toggle("gcard", card);
  const h = `<div class="gw" style="${ch === "login" ? "height:100%" : ""}">${!NOME ? tLogin() : !ok && CARREGOU ? topo("Mesa não encontrada", "", "mesas") : r.v === "meu" ? tMeu() : r.v === "mesa" ? tMesa(r.k) : r.v === "pedir" ? tCard(r.k) : r.v === "buscar" ? tPedir(r.k) : r.v === "revisar" ? tRevisar(r.k) : r.v === "receber" ? tReceber(r.k) : tMesas()}</div>`;
  if (h === HTML && ch === ULT) return r.v === "receber" ? void contaRec(r.k) : undefined; const y = ch === ULT ? G.scrollTop : 0, c = ch === ULT && G.querySelector(".gCh"), x = c ? c.scrollLeft : 0;
  G.innerHTML = h; HTML = h; ULT = ch; if (NOME && r.v === "receber") contaRec(r.k); G.scrollTop = y; const c2 = G.querySelector(".gCh"); if (c2) { c2.scrollLeft = x; const on = !c && c2.querySelector(".on"); if (on) c2.scrollLeft = on.offsetLeft - 60; }
}
function parcial(k) { const c = G.querySelector(".gCh"), x = c ? c.scrollLeft : 0; const a = $("#gLi"), b = $("#gBa"); if (!a) return; a.innerHTML = listaItens(k); b.innerHTML = barra(k); HTML = ""; const c2 = G.querySelector(".gCh"); if (c2) c2.scrollLeft = x; }

/* ---------- item: quem monta é o cardápio (openP/openS/Adicionar); aqui só recolhe para o carrinho da mesa ---------- */
function abre(id, simp) { CART = []; simp ? openS(id) : openP(id); }
$("#addB").addEventListener("click", () => { const r = rota(); if (!CART.length || (r.v !== "pedir" && r.v !== "buscar")) return; const l = dados(r.k).itens;
  CART.forEach(x => { const e = l.find(y => y.key === x.key && y.pr === x.pr); if (e) e.q += x.q; else l.push({ ...x }); }); CART = []; upd(); salvaCarr(); if (r.v === "pedir") desenha(); else parcial(r.k); });

/* ---------- enviar ---------- */
async function envia(k) {
  const d = dados(k), l = d.itens; if (ENV || !l.length || !ABERTO) return; ENV = true; document.activeElement && document.activeElement.blur(); desenha();
  const t = Date.now(), tot = Math.round(soma(l) * 100) / 100, ass = JSON.stringify([l, d.nome, d.obs]);
  const ped = { loja: LOJA_ID, num: novoNumero(), dia: hojeISO(), criado: t, status: "recebido", hist: { recebido: t }, garcom: NOME, garcomId: EU.id,
    cliente: { nome: (d.nome.trim() || "Mesa " + k) + " (garçom " + NOME + ")", tel: "" }, modo: "mesa", ret: false, mesa: k, end: null, taxaCombinar: false,
    itens: l.map(x => ({ n: x.n, det: x.det, q: x.q, p: x.pr })), subtotal: tot, taxa: 0, taxaCartao: 0, total: tot, pag: "A pagar na mesa", troco: "", obs: d.obs.trim() };
  /* se a internet cair no meio, tocar de novo espera o mesmo pedido em vez de criar outro */
  if (!PENDE[k] || PENDE[k].ass !== ass) { const p = PENDE[k] = { ass, pr: DB.criar(ped) }; p.pr.catch(() => { if (PENDE[k] === p) delete PENDE[k]; }); }
  try { await Promise.race([PENDE[k].pr, new Promise((_, r) => setTimeout(() => r(new Error("tempo")), 15000))]);
    delete PENDE[k]; delete CARR[k]; salvaCarr(); ENV = false; BUSCA = ""; aviso("Pedido da mesa " + k + " enviado"); vai("mesa/" + k); }
  catch (e) { ENV = false; desenha(); const x = $("#gE"); if (x) x.textContent = "O pedido não foi enviado. Confira a internet e toque em Enviar de novo."; }
}

/* ---------- toques ---------- */
G.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const r = rota(), s = b.dataset;
  if (s.vai) { if (/^(mesa|pedir)/.test(s.vai)) BUSCA = ""; if (/^receber/.test(s.vai)) RC = { fp: "", v: "", rec: "" }; return vai(s.vai); }
  if ("sair" in s) { vai("meu"); GARCONS.sair(); return; }
  if (s.fp) { RC.fp = s.fp; RC.v = $("#gVa").value; HTML = ""; return desenha(); }
  if (b.id === "gRec") return recebe(r.k);
  if (s.cat) { CAT = s.cat; return parcial(r.k); }
  if (s.it) return abre(s.it, "simp" in s);
  if (s.mais) { abre(s.mais, "simp" in s); $("#addB").click(); if ($("#det").classList.contains("show") && !ABERTO) hide(); return; }
  if (s.q) { const l = dados(r.k).itens, x = l[+s.i]; if (!x) return; x.q += +s.q; if (x.q <= 0) l.splice(+s.i, 1); salvaCarr(); return desenha(); }
  if (s.entrega) { b.disabled = true; DB.status(s.entrega, "entregue").then(() => aviso("Pedido entregue na mesa"), () => { b.disabled = false; aviso("Não deu certo. Tente de novo"); }); return; }
  if (b.id === "gEnv") envia(r.k);
});
G.addEventListener("input", e => { const r = rota(), t = e.target;
  if (t.id === "gVa") { RC.v = t.value; contaRec(r.k); } if (t.id === "gRe") { RC.rec = t.value; contaRec(r.k); } if (t.id === "gBu") { BUSCA = t.value; parcial(r.k); } if (t.id === "gNo") { dados(r.k).nome = t.value; salvaCarr(); } if (t.id === "gOb") { dados(r.k).obs = t.value; salvaCarr(); } });
G.addEventListener("submit", async e => { e.preventDefault(); const b = e.target.querySelector(".gB"), er = t => { const x = $("#gE"); if (x) x.textContent = t; }; if (b.disabled) return;
  if (!GARCONS.ativo) return er("A tela do garçom ainda não está ligada nesta loja."); er(""); b.disabled = true; b.textContent = "Entrando…"; document.activeElement.blur(); ENTRA = true;
  try { await GARCONS.entrar($("#gN").value, $("#gS").value); } catch (x) { ENTRA = false; er(x.message); b.disabled = false; b.textContent = "Entrar"; return; } ENTRA = false; vai("meu"); HTML = ""; desenha(); });
addEventListener("hashchange", () => { hide(); desenha(); });

/* ---------- ao vivo ---------- */
let OFFP = null, DIAP = "";
GARCONS.sessao(g => { const muda = (EU && EU.id) !== (g && g.id) || (EU && EU.nome) !== (g && g.nome); EU = g; NOME = g ? g.nome : "";
  if (!g && OFFP) { OFFP(); OFFP = null; TODOS = []; PEDS = []; ALT = []; CARREGOU = false; PRONTOS = null; } MEU = g ? TODOS.filter(p => p.garcomId === g.id) : []; if (g && !OFFP) liga(); if (muda) { HTML = ""; desenha(); } }).catch(e => { const x = $("#gE"); if (x) x.textContent = e.message; });
/* o expediente vira às 6h: religa para não ficar preso no dia anterior */
setInterval(() => { if (OFFP && DIAP !== hojeISO()) { OFFP(); liga(); } }, 60000);
function liga() { DIAP = hojeISO(); OFFP = DB.ouvirHoje(l => {
  TODOS = l.filter(p => p.modo === "mesa" && !p.tipo && !p.alteraDe && !p.alteracaoDe && p.status !== "cancelado" && p.dia === hojeISO()); MEU = EU ? TODOS.filter(p => p.garcomId === EU.id) : [];
  PEDS = l.filter(p => p.modo === "mesa" && !p.tipo && !p.alteraDe && !p.alteracaoDe && p.status !== "cancelado" && !p.mesaLib && nMesa(p.mesa));
  ALT = l.filter(p => p.tipo === "chegada" && p.status === "recebido" && Date.now() - p.criado < 45 * 6e4); CARREGOU = true;
  const pr = new Set(PEDS.filter(p => p.status === "pronto").map(p => p.id)), novo = PRONTOS && PEDS.find(p => pr.has(p.id) && !PRONTOS.has(p.id)); PRONTOS = pr;
  if (novo && NOME) { aviso("Mesa " + nMesa(novo.mesa) + ": pedido pronto"); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} }
  desenha(); }, () => {}); }
EDICOES.ouvirMesas(() => setTimeout(desenha, 0));
DB.ouvirLoja(() => setTimeout(desenha, 0)); DB.ouvirOff(() => setTimeout(desenha, 0));
{ const r0 = renderAll; renderAll = function () { r0.apply(this, arguments); setTimeout(desenha, 0); }; }
setInterval(desenha, 30000);
desenha();
})();
