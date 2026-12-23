/* =====================================================================
   GARÇONS · dados usados pelo painel (garcons.js) e pela tela do garçom (garcom.js)
   Demonstração: o cadastro fica neste navegador.
   Loja real: cada garçom tem um login no Firebase. A senha de verdade é a chave que vai no link + o telefone dele,
   então saber só o nome e o telefone não basta. Precisa das regras de firebase/regras-novas.rules no ar.
   ===================================================================== */
const GARCOM_LIGADO = true;   /* loja real: só mudar para true depois das regras novas publicadas */
const GARCOM_IMPRIME = false;  /* loja real: true = o pedido do garçom vai direto para a impressora, sem aceite · false = chega no painel como os outros */
window.GARCONS = (() => {
  "use strict";
  const K = "demo_garcons_" + LOJA_ID, KP = "demo_pedidos_" + LOJA_ID, subs = new Set(), c = v => Math.round((+v || 0) * 100) / 100;
  let bc = null, bp = null; const avisa = () => subs.forEach(f => f());
  try { bc = new BroadcastChannel(K); bc.onmessage = avisa; bp = new BroadcastChannel(KP); } catch (e) {}
  addEventListener("storage", e => { if (e.key === K) avisa(); });
  const listar = () => { try { const l = JSON.parse(localStorage.getItem(K) || "null"); if (Array.isArray(l)) return l; } catch (e) {} return [{ id: "gteste", nome: "Garçom Teste", tel: "92900000000", foto: "" }]; };
  const pago = p => c((p.pagamentos || []).reduce((a, x) => a + (+x.v || 0), 0));
  const falta = p => Math.max(0, c((+p.total || 0) - pago(p)));
  const atualizar = async (id, ch) => { if (DB.atualizar) return DB.atualizar(id, ch); if (DB.modo !== "demo") throw new Error("Só em demonstração");
    localStorage.setItem(KP, JSON.stringify(JSON.parse(localStorage.getItem(KP) || "[]").map(p => p.id === id ? { ...p, ...ch } : p))); bp && bp.postMessage(1); };
  const nomes = l => [...new Set(l.map(x => x.fp))].join(" + ");
  const norm = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ");
  const demo = DB.modo === "demo", online = DB.modo === "online" && GARCOM_LIGADO, KS = "garcom_nome_" + LOJA_ID, KE = "garcom_convite_" + LOJA_ID;
  /* reparte um valor entre os pedidos da mesa, do mais antigo para o mais novo */
  function reparte(ps, fp, valor, rec, quem, t) { let r = c(valor); const troco = fp === "Dinheiro" && rec > valor ? c(rec - valor) : 0, m = []; let tr = troco;
    if (!(r > 0) || r > c(ps.reduce((a, p) => a + falta(p), 0)) + 0.004) throw new Error("O valor é maior do que falta pagar.");
    ps.slice().sort((a, b) => a.criado - b.criado).forEach(p => { const v = c(Math.min(r, falta(p))); if (!(v > 0)) return; r = c(r - v);
      const l = [...(p.pagamentos || []), { v, fp, rec: fp === "Dinheiro" ? c(v + tr) : null, troco: fp === "Dinheiro" ? tr : null, itens: ["Conta da mesa"], idx: [], np: {}, t, mesa: true, por: quem.nome, porId: quem.id }]; tr = 0;
      const ch = { pagamentos: l }; if (c((+p.total || 0) - l.reduce((a, x) => a + (+x.v || 0), 0)) <= 0) ch.pag = nomes(l); m.push([p, ch]); });
    return { m, troco }; }
  function semPag(ps, t) { const m = []; ps.forEach(p => { const l = (p.pagamentos || []).filter(x => !(x.mesa && x.t === t)); if (l.length !== (p.pagamentos || []).length) m.push([p, { pagamentos: l, pag: "A pagar na mesa" }]); }); return m; }

  /* ---------- loja real ---------- */
  const CX = { app: null, lista: [], off: null };   /* app: o login do garçom fica separado do login do painel, mesmo no mesmo navegador */
  const loja = app => (app || firebase.app()).firestore().collection("lojas").doc(LOJA_ID);
  const erro = e => { const k = String(e && e.code || ""); if (!k) return e; return new Error(/credential|wrong-password|user-not-found|invalid-email/.test(k) ? "Nome ou telefone não confere com o cadastro da loja." : /too-many/.test(k) ? "Muitas tentativas. Espere alguns minutos e tente de novo." : /permission/.test(k) ? "A loja não liberou esta ação para o seu acesso." : /unavailable|network|deadline/.test(k) ? "Sem conexão. Confira a internet e tente de novo." : "Não deu certo. Tente de novo."); };
  const sorteia = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
  const conta = a => a + "@garcom.invalid", senha = (chave, tel) => chave + "." + tel;
  const comAuth = () => firebase.auth ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"; s.onload = ok; s.onerror = () => no(new Error("Sem conexão. Confira a internet e abra de novo.")); document.head.appendChild(s); });
  const convite = () => { try { return JSON.parse(localStorage.getItem(KE) || "null"); } catch (e) { return null; } };
  /* o link traz #e=acesso.chave: guarda no aparelho e tira do endereço */
  if (online && /[?&]garcom=1/.test(location.search)) { const m = location.hash.match(/^#e=([a-f0-9]+)\.([a-f0-9]+)$/); if (m) { try { localStorage.setItem(KE, JSON.stringify({ a: m[1], k: m[2] })); } catch (e) {} history.replaceState(null, "", location.pathname + location.search); } }
  /* faz algo numa conta de garçom sem mexer no login do painel */
  async function aParte(f) { const app = firebase.initializeApp(firebase.app().options, "garcom-cadastro-" + sorteia(4)); try { await app.auth().setPersistence(firebase.auth.Auth.Persistence.NONE); return await f(app.auth()); } finally { app.delete().catch(() => {}); } }
  const apagaConta = g => g && g.acesso ? aParte(async a => { const u = await a.signInWithEmailAndPassword(conta(g.acesso), senha(g.chave, g.tel)); await u.user.delete(); }).catch(() => {}) : null;   /* sem o documento em garconsAcesso ela já não entra */
  if (online && !/[?&]garcom=1/.test(location.search)) setTimeout(() => firebase.auth && firebase.auth().onAuthStateChanged(u => { CX.off && CX.off(); CX.off = null; CX.lista = []; avisa();
    if (u) CX.off = loja().collection("garcons").onSnapshot(q => { CX.lista = q.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")); avisa(); }, () => {}); }), 0);
  async function naTransacao(app, ps, faz) { const col = loja(app).collection("pedidos");
    return (app || firebase.app()).firestore().runTransaction(async tx => { const l = []; for (const p of ps) { const s = await tx.get(col.doc(p.id)); if (s.exists) l.push(s.data()); } const r = faz(l); r.m.forEach(([p, ch]) => tx.update(col.doc(p.id), ch)); return r; }); }

  return {
    FORMAS: ["Dinheiro", "Pix", "Débito", "Crédito"], pago, falta, atualizar, ativo: demo || online, online,
    listar: () => online ? CX.lista : listar(),
    /* cadastro feito pelo dono, no painel */
    async guardar(g) {
      if (!online) { const l = listar(), v = l.find(x => x.id === g.id); if (v) { Object.assign(v, g); delete v.pin; } else l.push(g); localStorage.setItem(K, JSON.stringify(l)); bc && bc.postMessage(1); return avisa(); }
      const v = CX.lista.find(x => x.id === g.id), b = loja().firestore.batch(), L = loja(); let n = { nome: g.nome, tel: g.tel, foto: g.foto || "" };
      /* garçom novo ou telefone trocado: acesso novo, e o link antigo para de funcionar */
      if (!v || !v.acesso || v.tel !== g.tel) { const acesso = sorteia(10), chave = sorteia(16);
        const uid = await aParte(async a => (await a.createUserWithEmailAndPassword(conta(acesso), senha(chave, g.tel))).user.uid).catch(e => { throw erro(e); });
        n = { ...n, acesso, chave, uid }; if (v && v.uid) b.delete(L.collection("garconsAcesso").doc(v.uid));
      } else n = { ...n, acesso: v.acesso, chave: v.chave, uid: v.uid };
      b.set(L.collection("garcons").doc(g.id), n); b.set(L.collection("garconsAcesso").doc(n.uid), { gid: g.id, nome: g.nome });
      try { await b.commit(); } catch (e) { if (!v || v.uid !== n.uid) apagaConta(n); throw erro(e); }
      if (v && v.uid !== n.uid) apagaConta(v); },
    async excluir(g) {
      if (!online) { localStorage.setItem(K, JSON.stringify(listar().filter(x => x.id !== g.id))); bc && bc.postMessage(1); return avisa(); }
      const b = loja().firestore.batch(), L = loja(); b.delete(L.collection("garcons").doc(g.id)); if (g.uid) b.delete(L.collection("garconsAcesso").doc(g.uid)); try { await b.commit(); } catch (e) { throw erro(e); } apagaConta(g); },
    /* tela do garçom: avisa quem está dentro (ou null) e troca o banco para o login dele */
    async sessao(f) {
      if (demo) return void this.ouvir(() => { let id = ""; try { id = localStorage.getItem(KS) || ""; } catch (e) {} f(listar().find(x => x.id === id) || null); });
      if (!online) return f(null); await comAuth(); CX.app = firebase.initializeApp(firebase.app().options, "garcom-" + LOJA_ID);
      const col = loja(CX.app).collection("pedidos"); let off = null;
      DB.criar = async p => { const r = col.doc(); await r.set({ ...p, id: r.id }); return r.id; };
      DB.status = (id, st) => col.doc(id).update({ status: st, ["hist." + st]: Date.now() });
      DB.ouvirHoje = (cb, er) => { const h = hojeISO(), o = ontemISO(), L = {}, us = [h, o].map(d => col.where("modo", "==", "mesa").where("dia", "==", d).onSnapshot(q => { L[d] = q.docs.map(x => x.data()); if (L[h] && L[o]) cb([...L[h], ...L[o].filter(p => !["entregue", "cancelado", "aplicada", "recusada"].includes(p.status))]); }, er)); return () => us.forEach(u => u()); };
      CX.app.auth().onAuthStateChanged(u => { off && off(); off = null; if (!u) return f(null);
        off = loja(CX.app).collection("garconsAcesso").doc(u.uid).onSnapshot(s => { if (s.exists) return f({ id: s.data().gid, nome: s.data().nome }); if (!s.metadata.fromCache) CX.app.auth().signOut(); }, () => CX.app.auth().signOut()); }); },
    async sair() { if (online) return CX.app && CX.app.auth().signOut(); try { localStorage.removeItem(KS); } catch (e) {} avisa(); },
    async entrar(nome, tel) { const t = this.fone(tel);
      if (!online) { const g = this.confere(nome, tel); if (!g) throw new Error("Nome ou telefone não confere com o cadastro. Neste teste, o cadastro só vale no mesmo navegador do painel."); try { localStorage.setItem(KS, g.id); } catch (e) {} return avisa(); }
      const v = convite(); if (!v) throw new Error("Abra esta tela pelo link que a loja enviou no seu WhatsApp."); if (!CX.app) throw new Error("Sem conexão. Confira a internet e abra de novo.");
      /* confere tudo num login à parte: só entra de verdade se o nome também bater */
      let ok = false; try { ok = await aParte(async a => { const u = await a.signInWithEmailAndPassword(conta(v.a), senha(v.k, t)); const s = await loja(a.app).collection("garconsAcesso").doc(u.user.uid).get(); const n = s.exists ? norm(s.data().nome) : ""; return !!n && (norm(nome) === n || norm(nome) === n.split(" ")[0]); }); } catch (e) { throw erro(e); }
      if (!ok) throw new Error("Nome ou telefone não confere com o cadastro da loja."); try { await CX.app.auth().signInWithEmailAndPassword(conta(v.a), senha(v.k, t)); } catch (e) { throw erro(e); } },
    /* pedido do garçom na loja real: só um aparelho do painel reserva e imprime */
    async reservar(id) { const d = loja().collection("pedidos").doc(id), t = Date.now(); return loja().firestore.runTransaction(async tx => { const s = await tx.get(d); if (!s.exists || s.data().status !== "recebido") return false; tx.update(d, { status: "preparo", "hist.preparo": t, "hist.impresso": t }); return true; }); },
    /* entrada do garçom: nome (inteiro, ou só o primeiro se não houver outro igual) + telefone com DDD */
    fone(v) { const t = String(v || "").replace(/\D/g, ""); return t.startsWith("55") && t.length > 11 ? t.slice(2) : t; },
    confere(nome, senha) { const n = norm, q = n(nome), l = listar(), t = this.fone(senha); if (!q || t.length < 10) return null;
      let a = l.filter(g => n(g.nome) === q); if (!a.length) a = l.filter(g => n(g.nome).split(" ")[0] === q); return a.length === 1 && this.fone(a[0].tel) === t ? a[0] : null; },
    link: g => new URL("garcom.html" + (window.UNID && UNID.atual ? "?u=" + UNID.atual.k : "") + (g && g.acesso ? "#e=" + g.acesso + "." + g.chave : ""), location.href).href,
    ouvir(f) { subs.add(f); f(); },
    num(v) { const x = parseFloat(String(v || "").replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(x) ? c(x) : 0; },
    resta: ps => c(ps.reduce((a, p) => a + falta(p), 0)),
    /* recebe um valor da mesa e reparte entre os pedidos dela, do mais antigo para o mais novo */
    async receber(ps, fp, valor, rec, quem) {
      const t = Date.now(); let r;
      /* loja real: relê a mesa no banco na hora de gravar, para dois aparelhos não receberem a mesma conta */
      if (online) { try { r = await naTransacao(CX.app, ps, l => reparte(l, fp, valor, rec, quem, t)); } catch (e) { throw erro(e); } r.m.forEach(([p, ch]) => { const x = ps.find(y => y.id === p.id); x && Object.assign(x, ch); }); return r.troco; }
      r = reparte(ps, fp, valor, rec, quem, t); for (const [p, ch] of r.m) { await atualizar(p.id, ch); Object.assign(p, ch); }
      return r.troco; },
    async desfazer(ps, t) { const m = online ? (await naTransacao(null, ps, l => ({ m: semPag(l, t) }))).m : semPag(ps, t);
      for (const [p, ch] of m) { if (!online) await atualizar(p.id, ch); const x = ps.find(y => y.id === p.id); x && Object.assign(x, ch); } }
  };
})();
