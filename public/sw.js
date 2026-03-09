// Service Worker for AgentoxAI Dialer Push Notifications
self.addEventListener("push", (event) => {
    if (!event.data) return;

    let data;
    try {
        data = event.data.json();
    } catch {
        data = { title: "AgentoxAI", body: event.data.text() };
    }

    const title = data.title || "AgentoxAI Dialer";
    const options = {
        body: data.body || "You have a new notification",
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        tag: data.tag || "agentox-notification",
        renotify: true,
        requireInteraction: false,
        data: { url: data.url || "/" },
    };

    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const targetUrl = (event.notification.data && event.notification.data.url) || "/";
    event.waitUntil(
        clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
            // Focus existing window if open
            for (const client of windowClients) {
                if (client.url.includes(self.location.origin) && "focus" in client) {
                    return client.focus();
                }
            }
            // Otherwise open new window
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});

// Minimal install/activate — no caching, just push
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
