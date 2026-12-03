// firebase-messaging-sw.js
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

// Must match your firebaseConfig in index.html
const firebaseConfig = {
    apiKey: "AIzaSyAK-hbd1QQbREBdI3sFHexX14TcyFalRyA",
    authDomain: "chub-equipment-maintenance.firebaseapp.com",
    projectId: "chub-equipment-maintenance",
    storageBucket: "chub-equipment-maintenance.firebasestorage.app",
    messagingSenderId: "680949913078",
    appId: "1:680949913078:web:f354a5b8ce2e6db4de23d7"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// This handles messages when the app is in the background (closed)
messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
        body: payload.notification.body,
        icon: './icon-192.png',
        badge: './icon-192.png',
        vibrate: [200, 100, 200, 100, 200, 100, 200], // WhatsApp style vibration
        data: payload.data
    };
    self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle click on the notification
self.addEventListener('notificationclick', function(event) {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then(windowClients => {
            for (var i = 0; i < windowClients.length; i++) {
                var client = windowClients[i];
                if (client.url.includes('index.html') && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow('./index.html');
            }
        })
    );
});