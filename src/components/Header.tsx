import React from 'react';
import { Sun, Moon, Smartphone, HelpCircle, LogIn, LogOut, Cloud, Loader2 } from 'lucide-react';
import { User } from 'firebase/auth';
import { DeviceInfo } from '../types/device';

interface HeaderProps {
  activeTab: 'accessibility' | 'wellbeing' | 'battery' | 'apps' | 'server';
  setActiveTab: (tab: 'accessibility' | 'wellbeing' | 'battery' | 'apps' | 'server') => void;
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  selectedDevice: DeviceInfo;
  devices: DeviceInfo[];
  setSelectedDevice: (device: DeviceInfo) => void;
  onOpenDocs: () => void;
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  syncStatus: 'idle' | 'saving' | 'synced';
  onSignIn: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  isDark,
  setIsDark,
  selectedDevice,
  devices,
  setSelectedDevice,
  onOpenDocs,
  user,
  authReady,
  isSigningIn,
  syncStatus,
  onSignIn,
  onSignOut,
}) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-6 px-6 py-3.5 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 transition-colors">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm tracking-tight shadow-sm">
          A15
        </div>
        <span className="text-base font-bold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
          Android System Studio
        </span>
      </div>

      {/* Zone 2: Clean single-line navigation tabs */}
      <nav className="hidden md:flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg">
        <button
          onClick={() => setActiveTab('accessibility')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'accessibility'
              ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
          }`}
        >
          Accessibility
        </button>
        <button
          onClick={() => setActiveTab('wellbeing')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'wellbeing'
              ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
          }`}
        >
          Digital Wellbeing
        </button>
        <button
          onClick={() => setActiveTab('battery')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'battery'
              ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
          }`}
        >
          Battery Usage
        </button>
        <button
          onClick={() => setActiveTab('apps')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'apps'
              ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
          }`}
        >
          Apps & Force Stop
        </button>
        <button
          onClick={() => setActiveTab('server')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'server'
              ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
          }`}
        >
          Home Server & SysInfo
        </button>
      </nav>

      {/* Zone 3: Device Selector, Theme toggle, Cloud Sync Auth & OS Manual */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400">
          <Smartphone className="w-3.5 h-3.5" />
          <select
            value={selectedDevice.modelName}
            onChange={(e) => {
              const dev = devices.find((d) => d.modelName === e.target.value);
              if (dev) setSelectedDevice(dev);
            }}
            aria-label="Select device"
            className="bg-transparent border-none text-xs font-medium text-neutral-800 dark:text-neutral-200 focus:outline-hidden cursor-pointer"
          >
            {devices.map((d) => (
              <option key={d.modelName} value={d.modelName} className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100">
                {d.modelName}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setIsDark(!isDark)}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          title="Toggle Dark/Light Mode"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          onClick={onOpenDocs}
          title="OS Specs & Guide"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>OS Guide</span>
        </button>

        {authReady && (
          user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-neutral-200 dark:border-neutral-800">
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 max-w-[140px]">
                {syncStatus === 'saving' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 shrink-0" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                )}
                <span className="truncate font-medium">
                  {user.displayName || user.email}
                </span>
              </div>
              <button
                onClick={onSignOut}
                title="Sign out"
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onSignIn}
              disabled={isSigningIn}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-neutral-900 dark:bg-neutral-100 dark:text-neutral-900 rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {isSigningIn ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              <span>{isSigningIn ? 'Signing in...' : 'Sign in'}</span>
            </button>
          )
        )}
      </div>
    </header>
  );
};
