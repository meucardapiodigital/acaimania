/* =====================================================================
   GARÇONS · dados usados pelo painel (garcons.js) e pela tela do garçom (garcom.js)
   Só demonstração: o cadastro (nome e telefone, que é a senha) fica neste navegador. Numa loja real a senha NÃO pode ir
   para o banco assim: cada garçom precisa de um login próprio no Firebase.
   ===================================================================== */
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
  return {
    FORMAS: ["Dinheiro", "Pix", "Débito", "Crédito"], listar, pago, falta, atualizar,
    salvar(l) { localStorage.setItem(K, JSON.stringify(l)); bc && bc.postMessage(1); avisa(); },
    /* entrada do garçom: nome (inteiro, ou só o primeiro se não houver outro igual) + telefone com DDD */
    fone(v) { const t = String(v || "").replace(/\D/g, ""); return t.startsWith("55") && t.length > 11 ? t.slice(2) : t; },
    entrar(nome, senha) { const n = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " "), q = n(nome), l = listar(), t = this.fone(senha); if (!q || t.length < 10) return null;
      let a = l.filter(g => n(g.nome) === q); if (!a.length) a = l.filter(g => n(g.nome).split(" ")[0] === q); return a.length === 1 && this.fone(a[0].tel) === t ? a[0] : null; },
    link: () => new URL("garcom.html" + (window.UNID && UNID.atual ? "?u=" + UNID.atual.k : ""), location.href).href,
    ouvir(f) { subs.add(f); f(); },
    num(v) { const x = parseFloat(String(v || "").replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(x) ? c(x) : 0; },
    resta: ps => c(ps.reduce((a, p) => a + falta(p), 0)),
    /* recebe um valor da mesa e reparte entre os pedidos dela, do mais antigo para o mais novo */
    async receber(ps, fp, valor, rec, quem) {
      let r = c(valor); const t = Date.now(), troco = fp === "Dinheiro" && rec > valor ? c(rec - valor) : 0, m = []; let tr = troco;
      if (!(r > 0) || r > this.resta(ps) + 0.004) throw new Error("O valor é maior do que falta pagar.");
      ps.slice().sort((a, b) => a.criado - b.criado).forEach(p => { const v = c(Math.min(r, falta(p))); if (!(v > 0)) return; r = c(r - v);
        const l = [...(p.pagamentos || []), { v, fp, rec: fp === "Dinheiro" ? c(v + tr) : null, troco: fp === "Dinheiro" ? tr : null, itens: ["Conta da mesa"], idx: [], np: {}, t, mesa: true, por: quem.nome, porId: quem.id }]; tr = 0;
        const ch = { pagamentos: l }; if (c((+p.total || 0) - l.reduce((a, x) => a + (+x.v || 0), 0)) <= 0) ch.pag = nomes(l); m.push([p, ch]); });
      for (const [p, ch] of m) { await atualizar(p.id, ch); Object.assign(p, ch); }
      return troco; },
    async desfazer(ps, t) { for (const p of ps) { const l = (p.pagamentos || []).filter(x => !(x.mesa && x.t === t)); if (l.length === (p.pagamentos || []).length) continue;
      const ch = { pagamentos: l, pag: "A pagar na mesa" }; await atualizar(p.id, ch); Object.assign(p, ch); } }
  };
})();
