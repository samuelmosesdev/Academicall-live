/* Firebase public web configuration is supplied by the built application.
 * Never place a service-account key in this worker or in VITE_* variables. */
const configText = new URL(self.location.href).searchParams.get('config');
if (configText) {
  try {
    const config = JSON.parse(configText);
    if (config.apiKey && config.projectId && config.appId) {
      importScripts('https://www.gstatic.com/firebasejs/12.0.0/firebase-app-compat.js');
      importScripts('https://www.gstatic.com/firebasejs/12.0.0/firebase-messaging-compat.js');
      firebase.initializeApp(config);
      firebase.messaging().onBackgroundMessage(payload => {
        // Notification messages are displayed by FCM. Display data-only messages here.
        if (payload.notification) return;
        const data = payload.data || {};
        return self.registration.showNotification(data.title || 'Academicall', {
          body: data.body || '', icon: '/favicon.svg', badge: '/favicon.svg',
          tag: data.notificationId || data.classId || 'academicall', data,
        });
      });
    }
  } catch (error) { console.warn('Push configuration unavailable', error.message); }
}
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const link = event.notification.data?.link || '/notifications';
  const url = new URL(link, self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async windows => {
    const open = windows.find(w => new URL(w.url).origin === self.location.origin);
    if (open) { await open.navigate(url.href); return open.focus(); }
    return clients.openWindow(url.href);
  }));
});
