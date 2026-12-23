/* =====================================================================
   PAINEL · GARÇONS   (sistema Lima Tech) · carteira de cada garçom, no padrão dos motoboys
   ===================================================================== */
(function () {
"use strict";
if (!GARCONS.ativo) return;   /* loja real: só com GARCOM_LIGADO, depois das regras novas publicadas */
const FM = [["Dinheiro", "Dinheiro"], ["Pix", "Pix"], ["Débito", "Cartão de débito"], ["Crédito", "Cartão de crédito"]], c = v => Math.round(v * 100) / 100, G = GARCONS;
const forma = f => /pix/i.test(f) ? "Pix" : /dinheiro/i.test(f) ? "Dinheiro" : /d[ée]bito/i.test(f) ? "Débito" : /cr[ée]dito/i.test(f) ? "Crédito" : "outros";

/* ---------- menu, tela e janelas ---------- */
document.head.insertAdjacentHTML("beforeend", `<style>
.gfo{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 4px}.gfo button{min-height:46px;padding:10px 4px;border-radius:12px;border:1px solid var(--ln2);background:var(--cbg);font-weight:700;font-size:14px}.gfo button.on{background:#7a1fb0;color:#fff;border-color:#7a1fb0}
.grt{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:6px 0;font-size:15px}.grt b{font-size:18px}.grt.f b{font-size:28px;font-weight:800}
.grl{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--ln2);font-size:14px}.grl span{flex:1}.grl small{display:block;color:var(--mu)}
@media(max-width:420px){.gfo{grid-template-columns:1fr 1fr}}</style>`);
$("#bMoto").insertAdjacentHTML("afterend", `<button id="bGarcom"><svg viewBox="0 0 24 24"><path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 10V7.500M10 7.500h4M6 20.500h12"/></svg><span>Garçons</span></button>`);
$("#moto").insertAdjacentHTML("afterend", `<section id="garcons" class="vw"><div class="ih" id="grcBarra"><input type="date" id="grcData" aria-label="Dia"><div class="vsw" role="group" aria-label="Como ver os garçons"><button data-gcv="mini">Miniatura</button><button data-gcv="lista">Lista</button></div><button class="tb vm" id="grcNovo">Cadastrar garçom</button></div><div id="grcRes"></div><div id="grcLista"></div></section>`);
$("#mMb").insertAdjacentHTML("afterend", `<div id="mGc" class="mdl"><div class="bx"><div class="mh"><h3 id="grcT"></h3><button class="xx" data-fecha="mGc" aria-label="Fechar">✕</button></div>
  <div class="mbf"><span id="grcPv"></span><div><label class="tb vm">Escolher foto<input type="file" accept="image/*" id="grcFile"></label><button class="tb" type="button" id="grcTira">Tirar foto</button></div></div>
  <div class="gfm"><label for="grcNome">Nome</label><input id="grcNome" maxlength="30" autocomplete="off"><label for="grcTel">WhatsApp com DDD (será a senha dele)</label><input id="grcTel" type="tel" inputmode="tel" autocomplete="off"></div>
  <div class="gerr" id="grcErr" role="alert"></div><div class="gfb"><button class="big" id="grcSalva">Salvar garçom</button><button class="tb" id="grcDel">Excluir garçom</button></div>
  <p class="mp" style="margin-top:12px">O garçom entra com o nome e o telefone. Depois de salvar, envie o link para ele. ${G.online ? "O link é só dele: se trocar o telefone, o link antigo para de funcionar e você envia o novo." : "Neste teste, o cadastro fica só neste navegador."}</p></div></div>
<div id="mRecG" class="mdl"><div class="bx"><div class="mh"><h3>Receber · Mesa <span id="rgN"></span></h3><button class="xx" data-fecha="mRecG" aria-label="Fechar">✕</button></div><div id="rgT"></div>
  <div id="rgF"><p class="mp" style="margin-top:10px">Como a mesa pagou?</p><div class="gfo">${FM.map(([k]) => `<button data-rgf="${k}" aria-pressed="false">${k}</button>`).join("")}</div>
  <div class="gfm"><label for="rgV">Valor pago nesta forma</label><input id="rgV" inputmode="decimal" autocomplete="off"><label for="rgR" id="rgRl">Quanto o cliente entregou em dinheiro (opcional)</label><input id="rgR" inputmode="decimal" autocomplete="off"></div></div>
  <div class="gerr" id="rgE" role="alert"></div><div class="gfb"><button class="big" id="rgOk"></button></div><div id="rgL"></div></div></div>`);

/* ---------- contas ---------- */
let DIA = [], VIS = "mini", ABRE = null, ED = null; try { VIS = localStorage.getItem("painel_garcons_ver") || "mini"; } catch (e) {}
const dono = (p, l) => l.find(g => g.id === p.garcomId) || null;
/* vendido = tudo que ele lançou e não foi cancelado. Cada valor cai na forma em que foi pago; o que não foi pago fica em aberto */
function contas(ps) { const s = { Dinheiro: 0, Pix: 0, "Débito": 0, "Crédito": 0, outros: 0, aberto: 0, tot: 0 };
  ps.forEach(p => { s.tot += +p.total || 0; (p.pagamentos || []).forEach(x => s[forma(x.fp)] += +x.v || 0); const f = G.falta(p); if (f) s[p.mesaLib ? forma(p.pag) : "aberto"] += f; });
  Object.keys(s).forEach(k => s[k] = c(s[k])); return s; }
const emMaos = (id, ps) => c(ps.reduce((a, p) => a + (p.pagamentos || []).filter(x => x.porId === id && forma(x.fp) === "Dinheiro").reduce((s, x) => s + (+x.v || 0), 0), 0));
function grupos() { const d = $("#grcData").value || hojeISO(), hj = d === hojeISO(), l = G.listar(), g = {};
  const todos = (hj ? PED : DIA).filter(p => p.modo === "mesa" && p.status !== "cancelado" && p.dia === d);
  todos.forEach(p => { const x = dono(p, l), k = x ? "id:" + x.id : p.garcomId ? "ex:" + p.garcomId : ""; (g[k] = g[k] || []).push(p); });
  const r = l.map(x => ({ k: "id:" + x.id, g: x, nome: x.nome, ps: g["id:" + x.id] || [], mao: emMaos(x.id, todos) }));
  Object.keys(g).filter(k => k.startsWith("ex:")).forEach(k => r.push({ k, g: null, nome: g[k][0].garcom || "Garçom", ps: g[k], mao: emMaos(k.slice(3), todos) }));
  if (g[""]) r.push({ k: "", g: null, nome: "", ps: g[""], mao: 0 }); return { d, hj, r }; }
const blocos = s => FM.map(([k, n]) => [n, s[k]]).concat(s.outros ? [["Forma não informada", s.outros]] : [], [["Ainda não pago", s.aberto]]);
const quem = x => x.nome ? esc(x.nome) : "Sem garçom", sub = x => x.g ? (x.g.tel ? esc(fmtTel(x.g.tel)) : "Garçom") : x.nome ? "Fora do cadastro" : "Pedidos feitos pelo cliente no QR Code";
const nPed = n => n + (n === 1 ? " pedido" : " pedidos");

function desenhaG() { const { d, hj, r } = grupos(); $$("[data-gcv]").forEach(b => { b.classList.toggle("on", b.dataset.gcv === VIS); b.setAttribute("aria-pressed", b.dataset.gcv === VIS); });
  const x = ABRE === null ? null : r.find(y => y.k === ABRE); if (!x) ABRE = null;
  $("#grcNovo").style.display = $("#grcBarra .vsw").style.display = x ? "none" : ""; if (x) return carteira(x, d, hj);
  $("#grcRes").innerHTML = "";
  $("#grcLista").innerHTML = r.length ? `<div class="mgr ${VIS}">${r.map(y => { const s = contas(y.ps); return `<button class="mbc" data-gcart="${esc(y.k)}">${avMoto(y.g, y.nome)}<span class="mbn"><b>${quem(y)}</b><small>${sub(y)}</small></span><span class="mbx"><span><small>Pedidos</small><b>${y.ps.length}</b></span><span><small>Vendido</small><b>${R(s.tot)}</b></span></span><span class="mbp">${blocos(s).map(([n, v]) => `<span class="${v ? "" : "z"}"><small>${n.replace("Cartão de ", "").replace(/^./, a => a.toUpperCase())}</small><b>${R(v)}</b></span>`).join("")}</span></button>`; }).join("")}</div>` : `<div class="nada">Nenhum garçom cadastrado. Toque em Cadastrar garçom para começar.</div>`; }
function carteira(x, d, hj) { const s = contas(x.ps);
  $("#grcRes").innerHTML = `<button class="tb mvz" data-grcvolta>← Todos os garçons</button><div class="cth">${avMoto(x.g, x.nome)}<div><h2>${quem(x)}</h2><small>${sub(x)}</small></div><span class="sp"></span>${x.g ? `<div class="ih">${x.g.tel ? `<button class="tb" data-wa2="${esc(x.g.tel)}">Chamar no WhatsApp</button>` : ""}<button class="tb vm" data-grlink="${esc(x.g.id)}">Enviar link no WhatsApp</button><button class="tb" data-grcopia="${esc(x.g.id)}">Copiar link</button><button class="tb" data-gced="${esc(x.g.id)}">Editar cadastro</button></div>` : ""}</div>
    <div class="ctt"><div class="tx"><small>Vendido ${hj ? "hoje" : "em " + dataBR(d)}</small><b>${R(s.tot)}</b></div><div><small>Pedidos</small><b>${x.ps.length}</b></div><div><small>Ainda não pago</small><b>${R(s.aberto)}</b></div></div>
    <div class="cpg"><h3>Como os clientes pagaram</h3><div class="g">${blocos(s).slice(0, -1).map(([n, v]) => `<div><small>${n}</small><b>${R(v)}</b></div>`).join("")}</div>
    ${x.nome ? `<h3>Dinheiro com o garçom</h3><div class="g"><div><small>Recebeu em dinheiro e deve entregar ao caixa</small><b>${R(x.mao)}</b></div></div>` : ""}</div>`;
  $("#grcLista").innerHTML = x.ps.length ? `<div class="ctl">${x.ps.slice().sort((a, b) => a.criado - b.criado).map(p => { const st = ST_LB[p.status] || [p.status, ""], f = G.falta(p), l = p.pagamentos || [];
    return `<div class="cte" style="grid-template-columns:minmax(0,1fr) 120px 110px"><div><b>#${esc(p.num)} · Mesa ${esc(p.mesa)}</b><small>${hm(p.criado)} · ${esc(p.itens.map(i => i.q + "x " + i.n).join(", "))}</small><small style="color:var(--tx)">${l.map(y => `${esc(FM.find(([k]) => k === forma(y.fp))?.[1] || y.fp)} ${R(y.v)}${y.por ? ` (recebido por ${esc(y.por)})` : ""}`).join(" · ")}${f ? (l.length ? " · " : "") + (p.mesaLib ? "Pago: " + esc(p.pag) : "Falta pagar " + R(f)) : ""}</small></div><div><span class="stb ${st[1]}">${st[0]}</span></div><div class="v">${R(p.total)}</div></div>`; }).join("")}<div class="ctf"><span>Total vendido (${nPed(x.ps.length)})</span><span>${R(s.tot)}</span></div></div>` : `<div class="nada">Nenhum pedido ${hj ? "hoje ainda" : "nesse dia"}.</div>`; }
async function carrega() { const d = $("#grcData").value || hojeISO(); $("#grcData").value = d; $("#grcData").max = hojeISO(); try { DIA = await pedidosDoDia(d); } catch (e) { $("#grcRes").textContent = ERRO(e); return; } desenhaG(); }

{ const m0 = mostra; mostra = v => { m0(v); const g = v === "garcons"; $("#garcons").style.display = g ? "block" : "none"; $("#bGarcom").classList.toggle("on", g); if (g) { $("#vt").textContent = "Garçons"; carrega(); } }; }
$("#bGarcom").onclick = () => { ABRE = null; mostra("garcons"); }; $("#grcData").onchange = carrega;
{ const p0 = window.posDesenha; window.posDesenha = () => { p0 && p0(); if (VIEW === "garcons" && $("#grcData").value === hojeISO()) desenhaG(); if ($("#mRecG").classList.contains("on")) desenhaR(); }; }
G.ouvir(() => { if (VIEW === "garcons") desenhaG(); });

/* ---------- pedido do garçom: não espera aceite, vai direto para a impressora ----------
   Loja real: só o aparelho com a impressão automática ligada pega o pedido, e reserva no banco para não sair repetido.
   Sem nenhum aparelho com ela ligada, o pedido toca e espera o aceite, como os outros. */
const INDO = new Set();
async function direto(p) { if (INDO.has(p.id) || (G.online && (!GARCOM_IMPRIME || !AUTO))) return; INDO.add(p.id); ACEITE_AQUI.add(p.id);
  const faz = async () => { if (G.online) { if (!await G.reservar(p.id)) return; filaImprime({ ...p, status: "preparo" }); return toastS("Mesa " + p.mesa + " (" + p.garcom + "): pedido enviado para a impressora"); } let a = p; try { a = JSON.parse(localStorage.getItem("demo_pedidos_" + LOJA_ID) || "[]").find(x => x.id === p.id) || p; } catch (e) {} if (a.status !== "recebido") return; await DB.status(p.id, "preparo"); filaImprime({ ...p, status: "preparo" }); toastS("Mesa " + p.mesa + " (" + p.garcom + "): pedido enviado para a impressora"); };
  try { await (navigator.locks ? navigator.locks.request("garcom_" + p.id, faz) : faz()); } catch (e) { INDO.delete(p.id); } finally { ACEITE_AQUI.delete(p.id); } }
{ const p1 = window.posDesenha; window.posDesenha = () => { p1 && p1(); PED.filter(p => p.garcomId && p.modo === "mesa" && p.status === "recebido" && !INDO.has(p.id)).forEach(p => setTimeout(direto, 0, p)); }; }

setTimeout(() => { PED.length && window.posDesenha(); }, 1500);   /* pedidos que chegaram com o painel fechado */
if (G.online) $("#bAuto").addEventListener("click", () => setTimeout(() => AUTO && window.posDesenha(), 0));   /* ligou a impressão automática: solta o que estava esperando */

/* ---------- cadastro ---------- */
const pv = () => { $("#grcPv").innerHTML = avMoto({ nome: $("#grcNome").value.trim() || "?", foto: ED.foto }); $("#grcTira").style.display = ED.foto ? "" : "none"; };
function abreG(g) { ED = { id: g ? g.id : "", foto: g && g.foto || "" }; $("#grcT").textContent = g ? "Editar garçom" : "Cadastrar garçom"; $("#grcNome").value = g ? g.nome : ""; $("#grcTel").value = g && g.tel ? fmtTel(g.tel) : ""; $("#grcErr").textContent = ""; $("#grcDel").style.display = g ? "" : "none"; pv(); $("#mGc").classList.add("on"); }
$("#grcNovo").onclick = () => abreG(); $("#grcTira").onclick = () => { ED.foto = ""; pv(); }; $("#grcNome").oninput = () => { if (!ED.foto) pv(); };
$("#grcFile").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { ED.foto = await fotoMoto(f); pv(); } catch (x) { $("#grcErr").textContent = "Não consegui abrir essa foto. Escolha outra (JPG ou PNG)."; } };
$("#grcSalva").onclick = async () => { const nome = $("#grcNome").value.trim(), er = t => { $("#grcErr").textContent = t; }; let t = $("#grcTel").value.replace(/\D/g, ""); if (t.startsWith("55") && t.length > 11) t = t.slice(2);
  if (!nome) return er("Digite o nome do garçom."); if (t.length < 10 || t.length > 11) return er("Digite o WhatsApp com DDD. Ele é a senha do garçom.");
  const l = G.listar(); if (l.some(g => g.id !== ED.id && nk(g.nome) === nk(nome))) return er("Já existe um garçom com esse nome. Coloque o sobrenome para não misturar as vendas.");
  const v = l.find(g => g.id === ED.id), n = { nome, tel: t, foto: ED.foto }, id = v ? v.id : "g" + Date.now().toString(36); const b = $("#grcSalva"), novoLink = G.online && v && v.tel !== t; if (b.disabled) return; er(""); b.disabled = true;
  try { await G.guardar({ id, ...n }); if (!v) ABRE = "id:" + id; } catch (e) { return er(G.online ? e.message : "A memória deste navegador está cheia. Salve sem a foto."); } finally { b.disabled = false; } desenhaG(); fechaM("mGc"); toastS(!v ? nome + " salvo. Agora envie o link" : novoLink ? nome + " salvo. Envie o link novo" : nome + " salvo"); };
$("#grcDel").onclick = async () => { const g = G.listar().find(x => x.id === ED.id); if (!g || !confirm(`Excluir ${g.nome} do cadastro? As vendas continuam salvas nos pedidos.`)) return; try { await G.excluir(g); } catch (e) { $("#grcErr").textContent = e.message; return; } fechaM("mGc"); };

/* ---------- receber a mesa: a mesa só é liberada com a forma de pagamento registrada ---------- */
let RM = "", RF = "", RH = ""; const daMesa = () => mapaMesas().get(RM) || [];
function abreR(k) { RM = k; RF = ""; RH = ""; $("#rgN").textContent = k; $("#rgR").value = ""; $("#rgE").textContent = ""; $("#rgV").value = G.resta(daMesa()).toFixed(2).replace(".", ","); desenhaR(); $("#mRecG").classList.add("on"); }
function desenhaR() { const ps = daMesa(), tot = c(ps.reduce((a, p) => a + (+p.total || 0), 0)), f = G.resta(ps), v = G.num($("#rgV").value), rec = G.num($("#rgR").value), din = RF === "Dinheiro", h = tot + "|" + f; if (!ps.length) return fechaM("mRecG");
  if (RH && RH !== h) { $("#rgV").value = f.toFixed(2).replace(".", ","); $("#rgR").value = ""; RH = h; return desenhaR(); } RH = h;
  $("#rgT").innerHTML = `<div class="grt"><span>Total da mesa</span><b>${R(tot)}</b></div><div class="grt f"><span>Falta pagar</span><b>${R(f)}</b></div>`; $("#rgF").style.display = f ? "" : "none";
  $$("[data-rgf]").forEach(b => { b.classList.toggle("on", b.dataset.rgf === RF); b.setAttribute("aria-pressed", b.dataset.rgf === RF); }); $("#rgR").style.display = $("#rgRl").style.display = din ? "" : "none";
  $("#rgOk").textContent = !f ? "Liberar a mesa" : !RF ? "Escolha a forma de pagamento" : v >= f ? `Receber ${R(f)} e liberar a mesa` : `Registrar ${R(v)} no ${RF.toLowerCase()}`; $("#rgOk").disabled = !!f && (!RF || !(v > 0) || v > f + 0.004 || (din && rec > 0 && rec < v));
  $("#rgE").textContent = f && v > f + 0.004 ? "O valor é maior do que falta pagar." : din && rec > 0 && rec < v ? "O dinheiro entregue é menor que o valor." : din && rec > v ? "" : ""; if (din && rec > v && v > 0) $("#rgT").innerHTML += `<div class="grt"><span>Troco</span><b>${R(rec - v)}</b></div>`;
  const m = {}; ps.forEach(p => (p.pagamentos || []).forEach(x => { const k = x.mesa ? x.t : "c" + x.t; (m[k] = m[k] || { ...x, v: 0 }).v += +x.v || 0; }));
  $("#rgL").innerHTML = Object.values(m).map(x => `<div class="grl"><span>${esc(x.fp)} · <b>${R(x.v)}</b><small>${hm(x.t)}${x.por ? " · recebido por " + esc(x.por) : ""}</small></span>${x.mesa ? `<button class="tb" data-rgd="${x.t}">Desfazer</button>` : ""}</div>`).join(""); }
$("#rgV").oninput = $("#rgR").oninput = desenhaR;
$("#rgOk").onclick = async () => { const b = $("#rgOk"), ps = daMesa(), f = G.resta(ps), v = Math.min(f, G.num($("#rgV").value)); b.disabled = true;
  try { if (f) await G.receber(ps, RF, v, G.num($("#rgR").value), { id: "caixa", nome: "caixa" }); if (G.resta(daMesa()) > 0.004) { RF = ""; desenhaR(); return; }
    const k = RM; fechaM("mRecG"); MESA_CF = daMesa().reduce((a, p) => a + (+p.total || 0), 0); await liberaMesa(k); } catch (e) { $("#rgE").textContent = e.message || ERRO(e); b.disabled = false; } };
/* o botão "Pagamento concluído" da mesa passa por aqui */
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("#mmLib"); if (b) { e.preventDefault(); e.stopImmediatePropagation(); abreR(MESA_AB); } }, true);
/* conta que já recebeu pela mesa continua pela mesa: o "Dividir conta" não sabe quais itens esse valor pagou */
{ const a0 = abreCalc; abreCalc = p => { if (p.modo === "mesa" && (p.pagamentos || []).some(x => x.mesa)) { if (p.mesaLib) return toastS("Esta conta já foi paga pela mesa"); return abreR(nMesa(p.mesa)); } a0(p); }; }

document.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.gcv) { VIS = d.gcv; try { localStorage.setItem("painel_garcons_ver", VIS); } catch (x) {} desenhaG(); }
  if (d.gcart != null) { ABRE = d.gcart; desenhaG(); scrollTo(0, 0); } if ("grcvolta" in d) { ABRE = null; desenhaG(); }
  if (d.gced) { const g = G.listar().find(x => x.id === d.gced); g && abreG(g); }
  if (d.grlink) { const g = G.listar().find(x => x.id === d.grlink); if (!g || !g.tel) return toastS("Cadastre o WhatsApp deste garçom primeiro");
    window.open("https://wa.me/55" + G.fone(g.tel) + "?text=" + encodeURIComponent("Olá, " + g.nome + "! Este é o seu acesso de garçom para anotar os pedidos:\n" + G.link(g) + "\n\nEntre com o seu nome (" + g.nome + "). A senha é este seu telefone, com DDD."), "_blank", "noopener"); }
  if (d.grcopia) { const k = G.link(G.listar().find(x => x.id === d.grcopia)); navigator.clipboard.writeText(k).then(() => toastS("Link copiado"), () => prompt("Copie o link:", k)); }
  if (d.rgf) { RF = d.rgf; desenhaR(); if (RF === "Dinheiro") $("#rgR").focus(); }
  if (d.rgd && confirm("Desfazer este pagamento? O valor volta a ficar em aberto.")) G.desfazer(daMesa(), +d.rgd).then(desenhaR, x => alert(ERRO(x))); });
})();
