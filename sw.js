/* Açaí Mania: só mostra a notificação "Saiu para entrega". Não guarda páginas nem arquivos. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const d = e.notification.data || {}, id = d.id || "", u = d.u || "", base = self.registration.scope;
  e.waitUntil((async () => {
    const abas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const aba = abas.find(c => c.url.startsWith(base) && !/painel|dono/.test(c.url) && (!u || c.url.includes("u=" + u)));
    if (aba) return aba.focus();
    return self.clients.openWindow(base + (id ? "?" + (u ? "u=" + u + "&" : "") + "pedido=" + encodeURIComponent(id) : ""));
  })());
});
