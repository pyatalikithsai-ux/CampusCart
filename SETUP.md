# CampusCart — Setup Guide
## How to run this app on your laptop in 4 steps

---

## STEP 1 — Install tools on your laptop (one time only)

Open your laptop terminal and run these commands one by one:

```bash
# Install Node.js first — download from https://nodejs.org (LTS version)

# Then install Expo CLI
npm install -g expo-cli

# Verify installation
node --version    # should show v18 or higher
npm --version     # should show 9 or higher
```

---

## STEP 2 — Set up Firebase (one time only)

1. Go to https://console.firebase.google.com
2. Click "Create a project" → name it "CampusCart"
3. Click the **</>** (Web) icon to add a web app
4. Copy the firebaseConfig object shown
5. Open `src/firebase/config.js` and paste your values

Then enable these Firebase services:
- **Authentication** → Sign-in method → Email/Password → Enable
- **Firestore Database** → Create database → Start in test mode
- **Cloud Messaging** → Already enabled by default

---

## STEP 3 — Install and run

```bash
# Navigate to the project folder
cd CampusCart

# Install all packages
npm install

# Start the app in browser (easiest for testing on laptop)
npx expo start --web

# OR start for Android emulator
npx expo start --android

# OR scan QR code with Expo Go app on your phone
npx expo start
```

---

## STEP 4 — Set your college canteen coordinates

Open `src/utils/gps.js` and update these values:

```javascript
export const CAMPUS_ZONES = [
  {
    id: 'canteen',
    name: 'Main Canteen',
    lat: 17.4486,   // 🔴 YOUR canteen latitude
    lng: 78.3908,   // 🔴 YOUR canteen longitude
    radius: 100,
  },
  {
    id: 'store',
    name: 'Stationery Store',
    lat: 17.4490,   // 🔴 YOUR store latitude
    lng: 78.3912,   // 🔴 YOUR store longitude
    radius: 80,
  },
];
```

**How to find coordinates:**
- Open Google Maps on your laptop
- Go to your college canteen
- Right click → "What's here?"
- Copy the lat/lng numbers shown

---

## PROJECT STRUCTURE

```
CampusCart/
├── App.js                    ← Main entry, auth + navigation
├── package.json              ← All dependencies
└── src/
    ├── firebase/
    │   ├── config.js         ← Firebase setup (add your keys here)
    │   └── db.js             ← All database operations
    ├── screens/
    │   ├── AuthScreen.js     ← Login + Signup
    │   ├── HomeScreen.js     ← Home, live runners
    │   ├── PlaceOrderScreen.js ← Place an order
    │   └── RunnerScreen.js   ← Runner flow, go live
    └── utils/
        ├── theme.js          ← Colors, fonts, styles
        └── gps.js            ← Geofencing logic
```

---

## WHAT'S BUILT (Phase 1 MVP)

✅ Login & Signup with Firebase Auth
✅ Real-time live runner detection
✅ Place order to a specific runner
✅ Runner go live with GPS detection
✅ Accept/decline orders
✅ Mark as delivered
✅ Light blue & white theme throughout
✅ Bottom tab navigation

## WHAT TO BUILD NEXT (Phase 2)

⬜ Order tracking screen with live status
⬜ In-app chat between orderer and runner
⬜ Rating screen after delivery
⬜ Order history screen
⬜ Push notifications (FCM)
⬜ Razorpay UPI payment integration
⬜ Runner earnings tracker

---

## COMMON ERRORS & FIXES

**"Cannot find module firebase"**
→ Run `npm install` again

**"Expo command not found"**
→ Run `npm install -g expo-cli` again

**"Location permission denied"**
→ On emulator: Extended Controls → Location → set a fake location

**Firebase "permission denied"**
→ In Firestore → Rules → change to `allow read, write: if true;` for testing

---

## TESTING GPS ON LAPTOP (without phone)

In Android Emulator:
1. Click the 3-dot menu (⋮) on emulator
2. Go to "Location"
3. Enter your canteen's lat/lng
4. Click "Send" — the app will think you're at the canteen!

---

Built with ❤️ using React Native + Expo + Firebase
