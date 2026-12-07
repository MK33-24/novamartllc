self.addEventListener("push", (event) => {
  let data = { title: "Nova Mart", body: "You have an order update.", url: "/account" };
  try { data = { ...data, ...event.data.json() }; } catch (e) {}
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/brand/favicon.png",
      badge: "/brand/favicon.png",
      data: { url: data.url },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/account";
  event.waitUntil(clients.openWindow(url));
});
