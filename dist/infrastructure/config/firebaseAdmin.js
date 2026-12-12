import fs from 'fs';
import path from 'path';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
let adminApp = null;
let adminAuth = null;
try {
    if (!getApps().length) {
        const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
        const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
        const privateKey = process.env.FIREBASE_PRIVATE_KEY;
        const projectId = process.env.FIREBASE_PROJECT_ID || 'esports-team-manager-30e1e';
        let credentialsObj = null;
        if (serviceAccountEnv) {
            if (serviceAccountEnv.trim().startsWith('{')) {
                try {
                    credentialsObj = JSON.parse(serviceAccountEnv);
                }
                catch (e) {
                    console.warn('Failed to parse FIREBASE_SERVICE_ACCOUNT JSON:', e);
                }
            }
            else {
                const resolvedPath = path.resolve(process.cwd(), serviceAccountEnv);
                if (fs.existsSync(resolvedPath)) {
                    try {
                        credentialsObj = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
                    }
                    catch (e) {
                        console.warn(`Failed to read service account file from ${resolvedPath}:`, e);
                    }
                }
            }
        }
        else if (clientEmail && privateKey) {
            credentialsObj = {
                projectId,
                clientEmail,
                privateKey: privateKey.replace(/\\n/g, '\n'),
            };
        }
        else {
            // Look for a serviceAccountKey.json in backend directory or root
            const candidates = [
                path.resolve(process.cwd(), 'serviceAccountKey.json'),
                path.resolve(process.cwd(), '..', 'serviceAccountKey.json'),
            ];
            for (const cand of candidates) {
                if (fs.existsSync(cand)) {
                    try {
                        credentialsObj = JSON.parse(fs.readFileSync(cand, 'utf8'));
                        break;
                    }
                    catch (e) {
                        console.warn(`Failed to read ${cand}:`, e);
                    }
                }
            }
        }
        if (credentialsObj) {
            adminApp = initializeApp({
                credential: cert(credentialsObj),
                projectId: credentialsObj.project_id || projectId,
            });
            console.log('✅ Firebase Admin SDK initialized with Service Account credentials');
        }
        else {
            adminApp = initializeApp({ projectId });
            console.log('ℹ️ Firebase Admin SDK initialized with default project ID');
        }
    }
    else {
        adminApp = getApps()[0];
    }
    if (adminApp) {
        adminAuth = getAuth(adminApp);
    }
}
catch (error) {
    console.warn('⚠️ Firebase Admin SDK initialization warning:', error);
}
export { adminApp, adminAuth };
//# sourceMappingURL=firebaseAdmin.js.map