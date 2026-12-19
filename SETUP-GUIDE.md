# Setup guide (about 20 minutes, one time)

You need two free accounts: GitHub (hosts the app) and Firebase (syncs your data between devices).
Replace `YOURNAME` below with your GitHub username.

## Part 1: Put the app online with GitHub

1. Go to github.com and choose Sign up. Make a free account.
2. Click the + at the top right, then New repository.
3. Name it `life`. Choose Public. Click Create repository.
   (Public means the app files are visible, never your entries. Your entries live in Firebase behind your login.)
4. Click "uploading an existing file". Drag in every file and the `fonts` folder from this folder. Click Commit changes.
5. Go to Settings, then Pages. Under Branch choose `main` and `/ (root)`. Click Save.
6. Wait about 1 minute. Your app is at `https://YOURNAME.github.io/life/`.

## Part 2: Turn on sync with Firebase

1. Go to console.firebase.google.com and sign in with a Google account.
2. Click Create a project. Name it `life`. Turn Google Analytics off. Click Create.
3. Left menu: Build, then Authentication. Click Get started. Choose Email/Password, switch it on, Save.
4. Still in Authentication, open Settings, then Authorized domains. Click Add domain and type `YOURNAME.github.io`.
5. Left menu: Build, then Firestore Database. Click Create database. Pick the region closest to you (for Australia: `australia-southeast1`). Choose production mode. Click Create.
6. In Firestore open the Rules tab. Replace everything with the contents of `firestore.rules`. Click Publish.
7. Click the gear icon (top left), then Project settings. Scroll to Your apps and click the web icon `</>`. Name it `life`. Click Register app.
8. You will see a block of text starting `const firebaseConfig = {`. Copy the part inside the curly brackets.

## Part 3: Connect the app to Firebase

Option A (easiest): paste that block into this chat and I will update `firebase-config.js` for you. Then upload the new file to GitHub.

Option B: on GitHub open `firebase-config.js`, click the pencil icon, replace `null` with your settings in curly brackets like this, then Commit changes:

```
window.FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  appId: "..."
};
```

## Part 4: Use it

1. Open `https://YOURNAME.github.io/life/` on your phone.
2. Go to Settings, then Sync. Choose Create account with an email and password.
3. On your other devices, open the same link and choose Sign in with the same email and password.
4. Install it:
   - iPhone or iPad: open the link in Safari, tap Share, then Add to Home Screen.
   - Android: open in Chrome, tap the menu, then Install app.
   - PC: in Chrome or Edge, click the Install icon in the address bar.

## Changing the app later

- Colours, fonts, name, photo and which sections show: Settings inside the app.
- Anything else: ask Claude or another AI. To update the app, edit the file on GitHub (pencil icon) or upload the new file. Your entries are not affected.
- Use Settings, then Download backup now and then as an extra copy.
