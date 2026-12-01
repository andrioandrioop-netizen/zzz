// Shows chat notifications and brings the chat back when tapped.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const id = e.notification.data && e.notification.data.chatId;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) {
      c.postMessage({ openChat: id });
      if ("focus" in c) return c.focus();
    }
    return self.clients.openWindow("./");
  }));
});
