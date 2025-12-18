# 📊 RICE Prioritisation Tool with Firebase

A collaborative roadmap and RICE prioritisation tool with user authentication, real-time sync, and project sharing via Firebase.

## ✨ Features

- **🔐 Firebase Authentication**
  - Email/Password sign up & login
  - Google sign-in
  - Password reset
  - User profile display
  
- **👥 Projects & Sharing**
  - Create shared projects
  - Invite team members by email
  - Real-time collaboration
  - Personal initiatives + shared projects

- **🏷️ Team Management**
  - Assign initiatives to teams
  - Filter by team across all views
  - Add/remove custom teams

- **📋 RICE Prioritisation**
  - Create, edit, delete initiatives
  - Auto-calculated RICE scores
  - Multiple views: List, Chart, Board, Timeline

- **📅 Timeline Planning**
  - Quarter start/end selection (Beginning/Mid/End of Q1-Q4)
  - Delivery dates (DD-MM-YYYY)
  - Drag & drop timeline adjustment

- **📥 Import/Export**
  - Excel import (.xlsx, .xls, .csv)
  - Download template
  - Export roadmap

---

## 🚀 Setup Instructions

### Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **Add project**
3. Name your project (e.g., "rice-tool")
4. Click through the setup
5. Click **Create project**

### Step 2: Enable Authentication

1. In Firebase Console, click **Authentication** (left sidebar)
2. Click **Get started**
3. Go to **Sign-in method** tab
4. Enable **Email/Password**
5. Enable **Google** (recommended)
   - Select a support email
   - Click **Save**

### Step 3: Create Firestore Database

1. Click **Firestore Database** (left sidebar)
2. Click **Create database**
3. Select **Start in test mode** (we'll secure it later)
4. Choose a location close to your users
5. Click **Enable**

### Step 4: Set Firestore Security Rules

1. In Firestore, click **Rules** tab
2. Replace with these rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Projects: owner has full access, invited users can read/write
    match /projects/{projectId} {
      allow read, write: if request.auth != null && (
        resource.data.ownerId == request.auth.uid ||
        request.auth.token.email in resource.data.invitedEmails
      );
      allow create: if request.auth != null;
    }
  }
}
```

3. Click **Publish**

### Step 5: Get Firebase Config

1. Click the **gear icon** ⚙️ → **Project settings**
2. Scroll down to **Your apps**
3. Click the **Web** icon (`</>`)
4. Register your app with a nickname
5. Copy the `firebaseConfig` object

### Step 6: Add Config to Your Project

1. Open `src/firebase.js`
2. Replace the placeholder values with your config:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

### Step 7: Deploy to Vercel

1. Push code to GitHub
2. Go to [Vercel](https://vercel.com)
3. Import your repo
4. Deploy!

**Important:** Add your Vercel domain to Firebase:
1. Firebase Console → Authentication → Settings
2. Add your domain to **Authorized domains**
   - `your-app.vercel.app`
   - `localhost` (for local dev)

---

## 🏃 Run Locally

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Open `http://localhost:5173`

---

## 📁 Project Structure

```
rice-tool-firebase/
├── src/
│   ├── main.jsx           # Entry point with AuthProvider
│   ├── firebase.js        # Firebase config
│   ├── firestoreService.js # Database operations
│   ├── AuthContext.jsx    # Authentication context & hooks
│   ├── AppWrapper.jsx     # Routes between Login and App
│   ├── Login.jsx          # Login/Signup component
│   └── App.jsx            # Main application
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## 👥 How Sharing Works

1. **Create a Project**: Click the dropdown (📁 My Initiatives) → "+ New Project"
2. **Share**: Click the green "Share" button → Enter collaborator's email
3. **Collaborate**: Invited users will see the project in their "Shared with Me" section
4. **Real-time Sync**: Changes sync instantly across all devices

---

## 🔒 Security Notes

- Firestore rules ensure users can only access their own data and shared projects
- Only project owners can invite/remove members and delete projects
- For production, consider:
  - Enabling email verification
  - Adding rate limiting
  - Monitoring usage in Firebase Console

---

## 🛠️ Tech Stack

- React 18
- Vite
- Firebase Auth
- Firebase Firestore
- XLSX (Excel import/export)

---

## 📄 License

MIT License
