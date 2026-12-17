// Firebase Configuration Example
// Copy this file to env.js and replace with your actual Firebase config
// Get these from Firebase Console > Project Settings > General > Your Apps > Web App

export const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};

// ============================================
// HOW TO GET YOUR FIREBASE CONFIG:
// ============================================
// 1. Go to https://console.firebase.google.com/
// 2. Create a new project or select existing one
// 3. Click the gear icon > Project Settings
// 4. Scroll down to "Your apps" section
// 5. Click the web icon (</>) to add a web app
// 6. Register your app with a nickname
// 7. Copy the firebaseConfig object values
// 8. Replace the placeholder values above
// ============================================
