// Firebase Messaging Service Worker
// This handles push notifications when the app is in the background or closed

importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

// Initialize Firebase in the service worker
firebase.initializeApp({
  apiKey: "AIzaSyBPPRxiYcs4wXMsE9W5YKXiM6p3RO3RK-Y",
  authDomain: "buzz-backend-353bb.firebaseapp.com",
  projectId: "buzz-backend-353bb",
  storageBucket: "buzz-backend-353bb.firebasestorage.app",
  messagingSenderId: "530605429864",
  appId: "1:530605429864:web:edf6bf9f4b69d24b6017dd"
});

const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message:', payload);
  
  const notificationTitle = payload.notification?.title || 'MedTodo Reminder';
  const notificationOptions = {
    body: payload.notification?.body || 'Time to take your medicine',
    icon: '/icon-192.png',
    badge: '/badge-72.png',
    tag: 'medication-reminder',
    requireInteraction: true,
    data: payload.data,
    actions: [
      {
        action: 'view',
        title: 'View Medicines'
      },
      {
        action: 'dismiss',
        title: 'Dismiss'
      }
    ]
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification click received:', event);
  
  event.notification.close();

  if (event.action === 'view' || !event.action) {
    // Open the app
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});
