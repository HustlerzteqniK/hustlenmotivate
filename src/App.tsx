/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { AccessibilityView } from './components/AccessibilityView';
import { DigitalWellbeingView } from './components/DigitalWellbeingView';
import { BatteryUsageView } from './components/BatteryUsageView';
import { AppManagerView } from './components/AppManagerView';
import { HomeServerView } from './components/HomeServerView';
import { SystemGuideModal } from './components/SystemGuideModal';
import { useFirebase } from './contexts/FirebaseContext';
import {
  deleteClonedRepo,
  deleteHashVerification,
  HashVerificationRecord,
  loadAppOverrides,
  loadClonedRepos,
  loadDeviceProfileConfig,
  loadHashVerifications,
  saveAppOverride,
  saveClonedRepo,
  saveDeviceProfileConfig,
  saveHashVerification,
  updateSelectedDeviceModel,
} from './services/firestoreService';
import { 
  INITIAL_APPS, 
  INITIAL_ACCESSIBILITY, 
  INITIAL_DIGITAL_WELLBEING, 
  INITIAL_BATTERY, 
  DEVICE_PROFILES,
  INITIAL_SERVER_STATE
} from './data/mockDeviceData';
import { 
  AppItem, 
  AccessibilitySettings, 
  DigitalWellbeingState, 
  BatteryState, 
  DeviceInfo, 
  AppBatteryRestriction,
  HomeServerState,
  GitRepo
} from './types/device';

export default function App() {
  const { user, authReady, authError, isSigningIn, signInWithGoogle, logout, clearAuthError } = useFirebase();

  const [activeTab, setActiveTab] = useState<'accessibility' | 'wellbeing' | 'battery' | 'apps' | 'server'>('server');
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const [devices] = useState<DeviceInfo[]>(DEVICE_PROFILES);
  const [selectedDevice, setSelectedDevice] = useState<DeviceInfo>(DEVICE_PROFILES[0]);

  // Core OS State
  const [apps, setApps] = useState<AppItem[]>(INITIAL_APPS);
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(INITIAL_ACCESSIBILITY);
  const [wellbeing, setWellbeing] = useState<DigitalWellbeingState>(INITIAL_DIGITAL_WELLBEING);
  const [battery, setBattery] = useState<BatteryState>(INITIAL_BATTERY);
  const [serverState, setServerState] = useState<HomeServerState>(INITIAL_SERVER_STATE);
  const [savedVerifications, setSavedVerifications] = useState<HashVerificationRecord[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'synced'>('idle');
  const [isDocsOpen, setIsDocsOpen] = useState<boolean>(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  // Refs to prevent redundant Firestore writes during hydration
  const isHydratingRef = useRef<boolean>(false);
  const configDirtyRef = useRef<boolean>(false);

  // Sync dark class on <html>
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Load persisted data from Firestore when authenticated
  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      setApps(INITIAL_APPS);
      setAccessibility(INITIAL_ACCESSIBILITY);
      setWellbeing(INITIAL_DIGITAL_WELLBEING);
      setBattery(INITIAL_BATTERY);
      setServerState(INITIAL_SERVER_STATE);
      setSavedVerifications([]);
      setSyncStatus('idle');
      configDirtyRef.current = false;
      return;
    }

    let cancelled = false;
    isHydratingRef.current = true;

    async function hydrateUserData(uid: string, modelName: string) {
      try {
        const [deviceConfig, appOverrides, repos, verifications] = await Promise.all([
          loadDeviceProfileConfig(uid, modelName),
          loadAppOverrides(uid),
          loadClonedRepos(uid),
          loadHashVerifications(uid),
        ]);

        if (cancelled) return;

        if (deviceConfig) {
          setAccessibility(deviceConfig.accessibility);
          setWellbeing((prev) => ({ ...prev, ...deviceConfig.wellbeing }));
          setBattery((prev) => ({ ...prev, ...deviceConfig.battery }));
          setServerState((prev) => ({
            ...prev,
            ...deviceConfig.homeServer,
            clonedRepos: repos.length > 0 ? repos : prev.clonedRepos,
          }));
        } else {
          setAccessibility(INITIAL_ACCESSIBILITY);
          setWellbeing(INITIAL_DIGITAL_WELLBEING);
          setBattery(INITIAL_BATTERY);
          setServerState(() => ({
            ...INITIAL_SERVER_STATE,
            clonedRepos: repos.length > 0 ? repos : INITIAL_SERVER_STATE.clonedRepos,
          }));
        }

        if (Object.keys(appOverrides).length > 0) {
          setApps(
            INITIAL_APPS.map((baseApp) =>
              appOverrides[baseApp.id] ? { ...baseApp, ...appOverrides[baseApp.id] } : baseApp
            )
          );
        } else {
          setApps(INITIAL_APPS);
        }

        setSavedVerifications(verifications);
        setSyncStatus('synced');
      } catch (err) {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        setTimeout(() => {
          isHydratingRef.current = false;
          configDirtyRef.current = false;
        }, 50);
      }
    }

    hydrateUserData(user.uid, selectedDevice.modelName);

    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid, selectedDevice.modelName]);

  // Debounced auto-save for device configuration changes (Accessibility, Wellbeing, Battery, Home Server prefs)
  useEffect(() => {
    if (!authReady || !user || isHydratingRef.current || !configDirtyRef.current) return;

    setSyncStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        await saveDeviceProfileConfig(
          user.uid,
          selectedDevice.modelName,
          accessibility,
          wellbeing,
          battery,
          serverState
        );
        configDirtyRef.current = false;
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('idle');
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [
    authReady,
    user,
    selectedDevice.modelName,
    accessibility,
    wellbeing,
    battery,
    serverState.httpPort,
    serverState.wakeLockActive,
    serverState.keepScreenDimmed,
    serverState.batteryOptimizationIgnored,
  ]);

  const handleSelectDevice = (device: DeviceInfo) => {
    setSelectedDevice(device);
    if (user) {
      updateSelectedDeviceModel(user.uid, device.modelName).catch(console.error);
    }
  };

  const handleUpdateAccessibility = (updater: (prev: AccessibilitySettings) => AccessibilitySettings) => {
    configDirtyRef.current = true;
    setAccessibility(updater);
  };

  const handleResetAccessibility = () => {
    configDirtyRef.current = true;
    setAccessibility(INITIAL_ACCESSIBILITY);
  };

  const handleUpdateWellbeing = (updater: (prev: DigitalWellbeingState) => DigitalWellbeingState) => {
    configDirtyRef.current = true;
    setWellbeing(updater);
  };

  const handleUpdateBattery = (updater: (prev: BatteryState) => BatteryState) => {
    configDirtyRef.current = true;
    setBattery(updater);
  };

  const handleUpdateServerState = (updater: (prev: HomeServerState) => HomeServerState) => {
    configDirtyRef.current = true;
    setServerState(updater);
  };

  const persistAppChange = (updatedApp: AppItem) => {
    if (!user) return;
    setSyncStatus('saving');
    saveAppOverride(user.uid, updatedApp)
      .then(() => setSyncStatus('synced'))
      .catch((err) => {
        setSyncStatus('idle');
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      });
  };

  // Handle App Force Stop
  const handleAppForceStop = (appId: string) => {
    const target = apps.find((a) => a.id === appId);
    if (!target) return;
    const newStatus: AppItem['status'] = target.status === 'stopped' ? 'active' : 'stopped';
    const updated: AppItem = {
      ...target,
      status: newStatus,
      backgroundMinutes: newStatus === 'stopped' ? 0 : target.backgroundMinutes,
    };
    setApps((prevApps) => prevApps.map((app) => (app.id === appId ? updated : app)));
    persistAppChange(updated);
  };

  // Handle App Disable / Enable
  const handleAppToggleDisable = (appId: string) => {
    const target = apps.find((a) => a.id === appId);
    if (!target) return;
    const newStatus: AppItem['status'] = target.status === 'disabled' ? 'active' : 'disabled';
    const updated: AppItem = {
      ...target,
      status: newStatus,
      backgroundMinutes: newStatus === 'disabled' ? 0 : target.backgroundMinutes,
    };
    setApps((prevApps) => prevApps.map((app) => (app.id === appId ? updated : app)));
    persistAppChange(updated);
  };

  // Clear App Cache
  const handleClearCache = (appId: string) => {
    const target = apps.find((a) => a.id === appId);
    if (!target) return;
    const updated: AppItem = { ...target, cacheMb: 0 };
    setApps((prevApps) => prevApps.map((app) => (app.id === appId ? updated : app)));
    persistAppChange(updated);
  };

  // Clear App User Data
  const handleClearData = (appId: string) => {
    const target = apps.find((a) => a.id === appId);
    if (!target) return;
    const updated: AppItem = { ...target, dataMb: 0, cacheMb: 0 };
    setApps((prevApps) => prevApps.map((app) => (app.id === appId ? updated : app)));
    persistAppChange(updated);
  };

  // Toggle App Permission
  const handleTogglePermission = (appId: string, permission: keyof AppItem['permissions']) => {
    const target = apps.find((a) => a.id === appId);
    if (!target) return;
    const updated: AppItem = {
      ...target,
      permissions: {
        ...target.permissions,
        [permission]: !target.permissions[permission],
      },
    };
    setApps((prevApps) => prevApps.map((app) => (app.id === appId ? updated : app)));
    persistAppChange(updated);
  };

  // Update App Timer (Digital Wellbeing)
  const handleUpdateAppTimer = (appId: string, timerMinutes: number) => {
    const target = apps.find((a) => a.id === appId);
    if (!target) return;
    const updated: AppItem = { ...target, dailyTimerMinutes: timerMinutes };
    setApps((prevApps) => prevApps.map((app) => (app.id === appId ? updated : app)));
    persistAppChange(updated);
  };

  // Update App Battery Restriction
  const handleUpdateAppBatteryRestriction = (appId: string, restriction: AppBatteryRestriction) => {
    const target = apps.find((a) => a.id === appId);
    if (!target) return;
    const updated: AppItem = { ...target, batteryRestriction: restriction };
    setApps((prevApps) => prevApps.map((app) => (app.id === appId ? updated : app)));
    persistAppChange(updated);
  };

  // Persist Cloned Repository
  const handleCloneRepo = async (repo: GitRepo) => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      await saveClonedRepo(user.uid, repo);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('idle');
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteRepo = async (repoId: string) => {
    setServerState((prev) => ({
      ...prev,
      clonedRepos: prev.clonedRepos.filter((r) => r.id !== repoId),
    }));
    if (user) {
      setSyncStatus('saving');
      try {
        await deleteClonedRepo(user.uid, repoId);
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('idle');
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  // Persist Hash Verification Record
  const handleSaveVerification = async (
    record: Omit<HashVerificationRecord, 'id' | 'createdAtLabel'>
  ) => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      const saved = await saveHashVerification(user.uid, record);
      setSavedVerifications((prev) => [saved, ...prev]);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('idle');
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteVerification = async (id: string) => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      await deleteHashVerification(user.uid, id);
      setSavedVerifications((prev) => prev.filter((item) => item.id !== id));
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('idle');
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors flex flex-col font-sans">
      {/* Top Bar Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDark={isDark}
        setIsDark={setIsDark}
        selectedDevice={selectedDevice}
        devices={devices}
        setSelectedDevice={handleSelectDevice}
        onOpenDocs={() => setIsDocsOpen(true)}
        user={user}
        authReady={authReady}
        isSigningIn={isSigningIn}
        syncStatus={syncStatus}
        onSignIn={signInWithGoogle}
        onSignOut={logout}
      />

      {/* Mobile Tab Navigation */}
      <div className="md:hidden px-4 py-2 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {[
            { id: 'server', label: 'Home Server' },
            { id: 'accessibility', label: 'Accessibility' },
            { id: 'wellbeing', label: 'Wellbeing' },
            { id: 'battery', label: 'Battery' },
            { id: 'apps', label: 'Apps' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {authError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-900 dark:text-rose-200 text-xs flex items-center justify-between gap-4">
            <span>Authentication error: {authError}</span>
            <button
              onClick={clearAuthError}
              className="text-xs font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'server' && (
          <HomeServerView
            device={selectedDevice}
            serverState={serverState}
            updateServerState={handleUpdateServerState}
            onCloneRepo={handleCloneRepo}
            onDeleteRepo={handleDeleteRepo}
            isSignedIn={Boolean(user)}
            savedVerifications={savedVerifications}
            onSaveVerification={handleSaveVerification}
            onDeleteVerification={handleDeleteVerification}
            onRequestSignIn={signInWithGoogle}
          />
        )}

        {activeTab === 'accessibility' && (
          <AccessibilityView
            settings={accessibility}
            updateSettings={handleUpdateAccessibility}
            resetDefaults={handleResetAccessibility}
          />
        )}

        {activeTab === 'wellbeing' && (
          <DigitalWellbeingView
            wellbeing={wellbeing}
            updateWellbeing={handleUpdateWellbeing}
            apps={apps}
            updateAppTimer={handleUpdateAppTimer}
          />
        )}

        {activeTab === 'battery' && (
          <BatteryUsageView
            battery={battery}
            updateBattery={handleUpdateBattery}
            apps={apps}
            updateAppBatteryRestriction={handleUpdateAppBatteryRestriction}
          />
        )}

        {activeTab === 'apps' && (
          <AppManagerView
            apps={apps}
            setApps={setApps}
            onAppForceStop={handleAppForceStop}
            onAppToggleDisable={handleAppToggleDisable}
            onClearCache={handleClearCache}
            onClearData={handleClearData}
            onTogglePermission={handleTogglePermission}
          />
        )}
      </main>

      {/* Clean quiet footer */}
      <footer className="mt-auto py-5 border-t border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {selectedDevice.modelName}
            </span>
            <span>·</span>
            <span className="font-mono">{selectedDevice.androidVersion}</span>
            <span>·</span>
            <span className="font-mono">Security: {selectedDevice.securityPatchLevel}</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsDocsOpen(true)}
              className="hover:text-neutral-900 dark:hover:text-neutral-200 transition-colors"
            >
              OS Lifecycle Specifications
            </button>
            <span>·</span>
            <span>Local Network: {selectedDevice.network.localIp}</span>
          </div>
        </div>
      </footer>

      {/* System Technical Architecture Modal */}
      <SystemGuideModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} />
    </div>
  );
}
