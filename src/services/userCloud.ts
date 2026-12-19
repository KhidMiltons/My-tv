import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DashboardPreferences, PictureMode, PowerMode, SoundMode } from '../types/dashboard';
import { clampNumber } from '../utils/dashboardState';

export interface CloudDashboardSettingsPayload {
  greetingName: string;
  wallpaperId: string;
  pictureMode: PictureMode;
  soundMode: SoundMode;
  brightness: number;
  volume: number;
  muted: boolean;
  eyeComfort: boolean;
  wifiEnabled: boolean;
  wifiNetworkName: string;
  bluetoothEnabled: boolean;
  bluetoothDeviceName: string;
  highContrast: boolean;
  largeText: boolean;
  clock24h: boolean;
  tempUnit: 'C' | 'F';
  cityId: string;
  tvLanguage: string;
  keyboardLayout: string;
  powerMode: PowerMode;
  autoStandbyMinutes: number;
  developerOptionsEnabled: boolean;
  vrr120HzEnabled: boolean;
  earcEnabled: boolean;
  privacyLocation: boolean;
  privacyUsageDiagnostics: boolean;
  privacyMicEnabled: boolean;
  closedCaptions: boolean;
  talkBackEnabled: boolean;
}

const PICTURE_MODES: PictureMode[] = ['Cinema', 'QLED Vivid', 'Game 120Hz', 'Sports'];
const SOUND_MODES: SoundMode[] = ['Dolby Atmos', 'Night', 'Clear Voice', 'Standard'];
const POWER_MODES: PowerMode[] = ['Low', 'Moderate', 'High'];

function clampStr(value: string, fallback: string, maxLen: number): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export function extractSettingsPayload(prefs: DashboardPreferences): CloudDashboardSettingsPayload {
  const hw = prefs.hardware;
  return {
    greetingName: clampStr(prefs.userGreetingName, 'Living Room', 40),
    wallpaperId: clampStr(prefs.wallpaper.activeId, 'car-supercar-night', 64),
    pictureMode: PICTURE_MODES.includes(hw.pictureMode) ? hw.pictureMode : 'Cinema',
    soundMode: SOUND_MODES.includes(hw.soundMode) ? hw.soundMode : 'Dolby Atmos',
    brightness: clampNumber(Math.round(hw.brightness), 15, 100),
    volume: clampNumber(Math.round(hw.volume), 0, 100),
    muted: Boolean(hw.muted),
    eyeComfort: Boolean(hw.eyeComfort),
    wifiEnabled: Boolean(hw.wifiEnabled),
    wifiNetworkName: clampStr(hw.wifiNetworkName, 'Kasongo Must go-5G', 64),
    bluetoothEnabled: Boolean(hw.bluetoothEnabled),
    bluetoothDeviceName: clampStr(hw.bluetoothDeviceName, 'Living Room Sound', 64),
    highContrast: Boolean(hw.highContrast),
    largeText: Boolean(hw.largeText),
    clock24h: Boolean(prefs.clock24h),
    tempUnit: prefs.tempUnit === 'F' ? 'F' : 'C',
    cityId: clampStr(prefs.cityId, 'nairobi', 40),
    tvLanguage: clampStr(hw.tvLanguage, 'English (US)', 40),
    keyboardLayout: clampStr(hw.keyboardLayout, 'T-IME', 40),
    powerMode: POWER_MODES.includes(hw.powerMode) ? hw.powerMode : 'Moderate',
    autoStandbyMinutes: clampNumber(Math.round(hw.autoStandbyMinutes), 0, 480),
    developerOptionsEnabled: Boolean(hw.developerOptionsEnabled),
    vrr120HzEnabled: Boolean(hw.vrr120HzEnabled),
    earcEnabled: Boolean(hw.earcEnabled),
    privacyLocation: Boolean(hw.privacyLocation),
    privacyUsageDiagnostics: Boolean(hw.privacyUsageDiagnostics),
    privacyMicEnabled: Boolean(hw.privacyMicEnabled),
    closedCaptions: Boolean(hw.closedCaptions),
    talkBackEnabled: Boolean(hw.talkBackEnabled),
  };
}

export async function loadCloudSettings(
  user: User,
): Promise<Partial<CloudDashboardSettingsPayload> | null> {
  const path = `users/${user.uid}/settings/dashboard`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'settings', 'dashboard'));
    if (!snap.exists()) return null;
    return snap.data() as Partial<CloudDashboardSettingsPayload>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudUserAndSettings(
  user: User,
  prefs: DashboardPreferences,
): Promise<void> {
  if (!user.emailVerified || !user.email) {
    return;
  }

  const uid = user.uid;
  const profileRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  const settingsRef = doc(db, 'users', uid, 'settings', 'dashboard');

  const safeDisplayName = clampStr(user.displayName || user.email.split('@')[0], 'Google TV User', 80);
  const safePhotoUrl =
    user.photoURL && user.photoURL.startsWith('https://') ? user.photoURL.slice(0, 500) : '';
  const safeEmail = user.email.trim().slice(0, 160);
  const payload = extractSettingsPayload(prefs);

  try {
    const [profileSnap, privateSnap, settingsSnap] = await Promise.all([
      getDoc(profileRef),
      getDoc(privateRef),
      getDoc(settingsRef),
    ]);

    const batch = writeBatch(db);

    if (!profileSnap.exists()) {
      batch.set(profileRef, {
        ownerId: uid,
        displayName: safeDisplayName,
        photoUrl: safePhotoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(profileRef, {
        displayName: safeDisplayName,
        photoUrl: safePhotoUrl,
        updatedAt: serverTimestamp(),
      });
    }

    if (!privateSnap.exists()) {
      batch.set(privateRef, {
        ownerId: uid,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(privateRef, {
        email: safeEmail,
        updatedAt: serverTimestamp(),
      });
    }

    if (!settingsSnap.exists()) {
      batch.set(settingsRef, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(settingsRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}
