# NIT DGP Resume Builder

An interactive, auto-paginated A4 CV studio built for **National Institute of Technology Durgapur** students. Edit directly on the page, customize fonts and per-line bullet symbols, save multiple role-specific resumes via Google Sign-In, and export crisp, print-ready PDFs in Light or Dark mode.

## Key Features

- **Direct On-Page Editing** — Click, type, bold (`Ctrl/Cmd+B`), and hyperlink (`Ctrl/Cmd+K`) directly on the A4 sheet with two-way sync to the editor drawer.
- **Auto-Paginated Multi-Page A4 Layout** — Pure `210mm × 297mm` sheets with reserved footer clearance and clean `@media print` isolation (zero clipping, zero hidden placeholder leakage).
- **Per-Line Bullet Styling** — Independent SVG/glyph bullets (`❖`, `•`, `★`, `◦`, `☑`, `▪`, `▸`, or none) per line.
- **Google Sign-In & Cloud Sync** — Verified Google authentication (`signInWithPopup`), multi-resume dashboard (`/dashboard`), and debounced Firestore auto-save with `localStorage` offline draft fallback.
- **Light & Dark Modes** — System-aware theme toggle persisted to `localStorage` and synced to user preferences when signed in. Print/PDF output always renders on pure white A4 paper.
- **Admin-Only Operations Shell** — Hidden `/admin` route secured via Firebase Custom Claims (`admin: true`) and read-only `app_metrics` Firestore rules.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS v4, Zustand, Lucide Icons, React Router v6
- **Backend / Auth / DB:** Firebase Authentication (Google provider), Cloud Firestore, optional GA4 Analytics

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` in the project root** with your Firebase Web App credentials:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id

   # Optional support link (not currently required by the UI)
   VITE_SUPPORT_URL=
   ```

3. **Publish Firestore Security Rules:**
   Copy [`firestore.rules`](./firestore.rules) into **Firebase Console → Firestore Database → Rules** and click **Publish**.

4. **Start the dev server:**
   ```bash
   npm run dev
   ```

5. **Run a production build:**
   ```bash
   npm run build
   ```

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Yes | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Yes | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Yes | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Yes | Firebase Web App ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Optional | Google Analytics 4 measurement ID |
| `VITE_SUPPORT_URL` | Optional | Optional external support URL |

> **Security note:** Never commit `.env`, `.env.*`, `serviceAccountKey*.json`, or `*-firebase-adminsdk-*.json`. All of these are ignored in `.gitignore`.

## Admin Custom Claim Setup (Local Only)

To grant a user the `admin: true` custom claim without exposing credentials:

1. Download a service account JSON key from **Firebase Console → Project Settings → Service accounts → Generate new private key** and save it locally as `serviceAccountKey.json` (gitignored).
2. Run:
   ```bash
   npm install --no-save firebase-admin
   node scripts/set-admin.mjs <user-email>
   ```
3. Sign out and back in (or click **Refresh Token** on `/admin`).

## Deploying to Vercel

1. Import this GitHub repository in **Vercel** (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
2. Add all required `VITE_FIREBASE_*` (and optional `VITE_SUPPORT_URL`) environment variables under **Project Settings → Environment Variables**.
3. Deploy the project. SPA routing rewrites are preconfigured in [`vercel.json`](./vercel.json) so direct visits to `/builder`, `/dashboard`, `/login`, and `/admin` resolve cleanly.
4. Open **Firebase Console → Authentication → Settings → Authorized domains** and add your Vercel domain (e.g., `your-app.vercel.app` and any custom domain) so Google Sign-In popups succeed in production.
