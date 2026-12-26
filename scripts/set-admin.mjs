/**
 * One-time local script to grant the Firebase `admin: true` custom claim.
 *
 * NOT imported by the Vite frontend. Run locally with Node.js only.
 *
 * Prerequisites:
 *   1. Download a Firebase service account JSON from:
 *      Firebase Console -> Project Settings -> Service accounts -> Generate new private key
 *   2. Save it in the project root as `serviceAccountKey.json`.
 *      (`serviceAccountKey.json` and `*-firebase-adminsdk-*.json` are gitignored — NEVER commit them.)
 *   3. Install firebase-admin temporarily if not installed:
 *      npm install --no-save firebase-admin
 *
 * Usage:
 *   node scripts/set-admin.mjs shadabfahim730@gmail.com
 *   # or:
 *   ADMIN_EMAIL=shadabfahim730@gmail.com node scripts/set-admin.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const targetEmail = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim();

if (!targetEmail) {
  console.error(
    'Usage: node scripts/set-admin.mjs <user-email>\nExample: node scripts/set-admin.mjs shadabfahim730@gmail.com'
  );
  process.exit(1);
}

const serviceAccountPath =
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  path.join(rootDir, 'serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error(
    `Missing service account key at: ${serviceAccountPath}\n` +
      'Download it from Firebase Console -> Project Settings -> Service accounts -> Generate new private key.'
  );
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!getApps().length) {
  initializeApp({
    credential: cert(serviceAccount),
  });
}

async function main() {
  const auth = getAuth();
  const user = await auth.getUserByEmail(targetEmail);
  const existingClaims = user.customClaims || {};

  await auth.setCustomUserClaims(user.uid, {
    ...existingClaims,
    admin: true,
  });

  console.log(
    `Successfully granted { admin: true } custom claim to ${targetEmail} (uid: ${user.uid}).`
  );
  console.log(
    'Have the user click "Refresh Token" in the app or sign out and back in for the new claim to take effect.'
  );
}

main().catch((err) => {
  console.error('Failed to set admin custom claim:', err);
  process.exit(1);
});
