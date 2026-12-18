import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AccessibilitySettings,
  AppItem,
  BatteryState,
  DigitalWellbeingState,
  GitRepo,
  HomeServerState,
} from '../types/device';

export interface HashVerificationRecord {
  id: string;
  fileName: string;
  fileSize: string;
  algorithm: 'SHA-256' | 'SHA-1' | 'SHA-512';
  computedHash: string;
  expectedHash: string;
  verifiedMatch: boolean;
  createdAtLabel?: string;
}

export interface PersistedDeviceConfig {
  modelName: string;
  accessibility: AccessibilitySettings;
  wellbeing: {
    targetDailyMinutes: number;
    bedtimeModeActive: boolean;
    bedtimeScheduleStart: string;
    bedtimeScheduleEnd: string;
    bedtimeGrayscale: boolean;
    bedtimeDND: boolean;
    focusModeActive: boolean;
    focusModeDistractingAppIds: string[];
    focusModeTakeBreakMinutes: number;
  };
  battery: {
    batterySaverMode: BatteryState['batterySaverMode'];
    adaptiveBattery: boolean;
    protectBatteryLimit: boolean;
  };
  homeServer: {
    httpPort: number;
    wakeLockActive: boolean;
    keepScreenDimmed: boolean;
    batteryOptimizationIgnored: boolean;
  };
}

export function slugifyDeviceId(modelName: string): string {
  return modelName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'default-device';
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export async function ensureUserProfile(user: User, selectedDeviceModel = 'Hisense Y82 Pro'): Promise<string | null> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    const displayName = (user.displayName || 'Android Studio User').slice(0, 100);
    const email = (user.email || 'user@example.com').slice(0, 254);
    const photoURL = user.photoURL ? user.photoURL.slice(0, 512) : undefined;

    if (!snap.exists()) {
      const createPayload: Record<string, unknown> = {
        uid: user.uid,
        email,
        displayName,
        selectedDeviceModel: selectedDeviceModel.slice(0, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) createPayload.photoURL = photoURL;
      await setDoc(userRef, createPayload);
      return selectedDeviceModel;
    } else {
      const existingData = snap.data();
      const updatePayload: Record<string, unknown> = {
        displayName,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) updatePayload.photoURL = photoURL;
      await updateDoc(userRef, updatePayload);
      return typeof existingData?.selectedDeviceModel === 'string'
        ? existingData.selectedDeviceModel
        : null;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateSelectedDeviceModel(uid: string, modelName: string): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      selectedDeviceModel: modelName.slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function sanitizeAccessibility(acc: AccessibilitySettings): AccessibilitySettings {
  return {
    talkBackEnabled: Boolean(acc.talkBackEnabled),
    talkBackSpeechRate: clamp(Number(acc.talkBackSpeechRate) || 1.0, 0.5, 2.0),
    fontScale: clamp(Number(acc.fontScale) || 1.0, 0.85, 1.35),
    displayScale: acc.displayScale || 'default',
    boldText: Boolean(acc.boldText),
    highContrastText: Boolean(acc.highContrastText),
    colorCorrection: acc.colorCorrection || 'off',
    colorInversion: Boolean(acc.colorInversion),
    removeAnimations: Boolean(acc.removeAnimations),
    largeMousePointer: Boolean(acc.largeMousePointer),
    touchHoldDelay: acc.touchHoldDelay || 'short',
    timeToActionSeconds: clamp(Number(acc.timeToActionSeconds) || 0, 0, 120),
    monoAudio: Boolean(acc.monoAudio),
    audioBalance: clamp(Number(acc.audioBalance) || 0, -100, 100),
    liveCaption: Boolean(acc.liveCaption),
    soundAmplifier: Boolean(acc.soundAmplifier),
    vibrationHaptics: Boolean(acc.vibrationHaptics),
  };
}

function sanitizeWellbeing(wb: DigitalWellbeingState): PersistedDeviceConfig['wellbeing'] {
  const start = /^\d{2}:\d{2}$/.test(wb.bedtimeScheduleStart) ? wb.bedtimeScheduleStart : '22:30';
  const end = /^\d{2}:\d{2}$/.test(wb.bedtimeScheduleEnd) ? wb.bedtimeScheduleEnd : '06:45';
  return {
    targetDailyMinutes: clamp(Number(wb.targetDailyMinutes) || 360, 15, 1440),
    bedtimeModeActive: Boolean(wb.bedtimeModeActive),
    bedtimeScheduleStart: start,
    bedtimeScheduleEnd: end,
    bedtimeGrayscale: Boolean(wb.bedtimeGrayscale),
    bedtimeDND: Boolean(wb.bedtimeDND),
    focusModeActive: Boolean(wb.focusModeActive),
    focusModeDistractingAppIds: (wb.focusModeDistractingAppIds || [])
      .filter((id) => typeof id === 'string')
      .slice(0, 20),
    focusModeTakeBreakMinutes: clamp(Number(wb.focusModeTakeBreakMinutes) || 15, 1, 120),
  };
}

export async function saveDeviceProfileConfig(
  uid: string,
  modelName: string,
  accessibility: AccessibilitySettings,
  wellbeing: DigitalWellbeingState,
  battery: BatteryState,
  homeServer: HomeServerState
): Promise<void> {
  const deviceId = slugifyDeviceId(modelName);
  const path = `users/${uid}/deviceProfiles/${deviceId}`;
  const docRef = doc(db, 'users', uid, 'deviceProfiles', deviceId);

  const sanitizedFields = {
    modelName: modelName.slice(0, 80),
    accessibility: sanitizeAccessibility(accessibility),
    wellbeing: sanitizeWellbeing(wellbeing),
    battery: {
      batterySaverMode: battery.batterySaverMode || 'off',
      adaptiveBattery: Boolean(battery.adaptiveBattery),
      protectBatteryLimit: Boolean(battery.protectBatteryLimit),
    },
    homeServer: {
      httpPort: clamp(Math.round(Number(homeServer.httpPort) || 8080), 1024, 65535),
      wakeLockActive: Boolean(homeServer.wakeLockActive),
      keepScreenDimmed: Boolean(homeServer.keepScreenDimmed),
      batteryOptimizationIgnored: Boolean(homeServer.batteryOptimizationIgnored),
    },
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        ownerId: uid,
        ...sanitizedFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        ...sanitizedFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadDeviceProfileConfig(
  uid: string,
  modelName: string
): Promise<PersistedDeviceConfig | null> {
  const deviceId = slugifyDeviceId(modelName);
  const path = `users/${uid}/deviceProfiles/${deviceId}`;
  const docRef = doc(db, 'users', uid, 'deviceProfiles', deviceId);

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return snap.data() as PersistedDeviceConfig;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAppOverride(uid: string, app: AppItem): Promise<void> {
  const safeAppId = app.id.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
  const path = `users/${uid}/appOverrides/${safeAppId}`;
  const docRef = doc(db, 'users', uid, 'appOverrides', safeAppId);

  const payloadFields = {
    status: app.status,
    dataMb: clamp(Number(app.dataMb) || 0, 0, 100000),
    cacheMb: clamp(Number(app.cacheMb) || 0, 0, 100000),
    batteryRestriction: app.batteryRestriction,
    dailyTimerMinutes: clamp(Number(app.dailyTimerMinutes) || 0, 0, 1440),
    permissions: {
      camera: Boolean(app.permissions.camera),
      microphone: Boolean(app.permissions.microphone),
      location: Boolean(app.permissions.location),
      storage: Boolean(app.permissions.storage),
      notifications: Boolean(app.permissions.notifications),
      contacts: Boolean(app.permissions.contacts),
    },
  };

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await setDoc(docRef, {
        ownerId: uid,
        appId: safeAppId,
        ...payloadFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        ...payloadFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadAppOverrides(uid: string): Promise<Record<string, Partial<AppItem>>> {
  const path = `users/${uid}/appOverrides`;
  try {
    const q = query(
      collection(db, 'users', uid, 'appOverrides'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const result: Record<string, Partial<AppItem>> = {};
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.appId) {
        result[data.appId] = {
          status: data.status,
          dataMb: data.dataMb,
          cacheMb: data.cacheMb,
          batteryRestriction: data.batteryRestriction,
          dailyTimerMinutes: data.dailyTimerMinutes,
          permissions: data.permissions,
        };
      }
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveClonedRepo(uid: string, repo: GitRepo): Promise<void> {
  const safeId = repo.id.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  const path = `users/${uid}/repositories/${safeId}`;
  const docRef = doc(db, 'users', uid, 'repositories', safeId);

  try {
    await setDoc(docRef, {
      ownerId: uid,
      name: repo.name.slice(0, 100),
      url: repo.url.slice(0, 300),
      branch: repo.branch.slice(0, 64),
      sizeMb: clamp(Number(repo.sizeMb) || 0, 0, 100000),
      lastCommit: repo.lastCommit.slice(0, 200),
      clonedAt: repo.clonedAt.slice(0, 64),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteClonedRepo(uid: string, repoId: string): Promise<void> {
  const safeId = repoId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  const path = `users/${uid}/repositories/${safeId}`;
  const docRef = doc(db, 'users', uid, 'repositories', safeId);

  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadClonedRepos(uid: string): Promise<GitRepo[]> {
  const path = `users/${uid}/repositories`;
  try {
    const q = query(
      collection(db, 'users', uid, 'repositories'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((docSnap) => {
        const data = docSnap.data();
        const createdAtMs = data.createdAt?.toMillis ? data.createdAt.toMillis() : 0;
        return {
          createdAtMs,
          repo: {
            id: docSnap.id,
            name: data.name,
            url: data.url,
            branch: data.branch,
            sizeMb: data.sizeMb,
            lastCommit: data.lastCommit,
            clonedAt: data.clonedAt,
          } as GitRepo,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .map((item) => item.repo);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHashVerification(
  uid: string,
  record: Omit<HashVerificationRecord, 'id' | 'createdAtLabel'>
): Promise<HashVerificationRecord> {
  const verificationId = `verify-${Date.now()}`;
  const path = `users/${uid}/hashVerifications/${verificationId}`;
  const docRef = doc(db, 'users', uid, 'hashVerifications', verificationId);

  const sanitized = {
    ownerId: uid,
    fileName: record.fileName.slice(0, 160),
    fileSize: record.fileSize.slice(0, 32),
    algorithm: record.algorithm,
    computedHash: record.computedHash.slice(0, 128),
    expectedHash: record.expectedHash.slice(0, 128),
    verifiedMatch: Boolean(record.verifiedMatch),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, sanitized);
    return {
      id: verificationId,
      fileName: sanitized.fileName,
      fileSize: sanitized.fileSize,
      algorithm: sanitized.algorithm,
      computedHash: sanitized.computedHash,
      expectedHash: sanitized.expectedHash,
      verifiedMatch: sanitized.verifiedMatch,
      createdAtLabel: 'Just now',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadHashVerifications(uid: string): Promise<HashVerificationRecord[]> {
  const path = `users/${uid}/hashVerifications`;
  try {
    const q = query(
      collection(db, 'users', uid, 'hashVerifications'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((docSnap) => {
        const data = docSnap.data();
        const createdAtDate = data.createdAt?.toDate ? data.createdAt.toDate() : null;
        const createdAtMs = data.createdAt?.toMillis ? data.createdAt.toMillis() : 0;
        return {
          createdAtMs,
          record: {
            id: docSnap.id,
            fileName: data.fileName,
            fileSize: data.fileSize,
            algorithm: data.algorithm,
            computedHash: data.computedHash,
            expectedHash: data.expectedHash,
            verifiedMatch: data.verifiedMatch,
            createdAtLabel: createdAtDate ? createdAtDate.toLocaleDateString() : 'Saved',
          } as HashVerificationRecord,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .map((item) => item.record);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteHashVerification(uid: string, verificationId: string): Promise<void> {
  const safeId = verificationId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  const path = `users/${uid}/hashVerifications/${safeId}`;
  const docRef = doc(db, 'users', uid, 'hashVerifications', safeId);

  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
