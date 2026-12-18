import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Trash2, 
  AlertTriangle, 
  Shield, 
  Check, 
  X, 
  HardDrive, 
  Zap, 
  Bell, 
  Info,
  PowerOff,
  EyeOff,
  Eye,
  Play,
  RotateCcw
} from 'lucide-react';
import { AppItem, AppStatus } from '../types/device';

interface AppManagerViewProps {
  apps: AppItem[];
  setApps: React.Dispatch<React.SetStateAction<AppItem[]>>;
  onAppForceStop: (appId: string) => void;
  onAppToggleDisable: (appId: string) => void;
  onClearCache: (appId: string) => void;
  onClearData: (appId: string) => void;
  onTogglePermission: (appId: string, permission: keyof AppItem['permissions']) => void;
  onOpenApp?: (appId: string) => void;
  onOpenAssistant?: () => void;
}

export const AppManagerView: React.FC<AppManagerViewProps> = ({
  apps,
  setApps,
  onAppForceStop,
  onAppToggleDisable,
  onClearCache,
  onClearData,
  onTogglePermission,
  onOpenApp,
  onOpenAssistant,
}) => {
  const [appLaunchToast, setAppLaunchToast] = useState<string | null>(null);
  const [fixSuccessNotice, setFixSuccessNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<'all' | 'installed' | 'system' | 'disabled'>('all');
  const [sortBy, setSortBy] = useState<'size' | 'name' | 'battery' | 'screen'>('size');
  const [selectedApp, setSelectedApp] = useState<AppItem | null>(apps[0] || null);

  // Modal dialog states
  const [confirmForceStopApp, setConfirmForceStopApp] = useState<AppItem | null>(null);
  const [confirmDisableApp, setConfirmDisableApp] = useState<AppItem | null>(null);
  const [confirmClearDataApp, setConfirmClearDataApp] = useState<AppItem | null>(null);

  // Sync selectedApp when apps array changes
  const activeApp = apps.find((a) => a.id === selectedApp?.id) || apps[0];

  const filteredApps = apps
    .filter((app) => {
      const matchSearch =
        app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.packageName.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchSearch) return false;

      if (filterType === 'system') return app.isSystemApp;
      if (filterType === 'installed') return !app.isSystemApp;
      if (filterType === 'disabled') return app.status === 'disabled';
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'size') {
        const totalA = a.sizeMb + a.dataMb + a.cacheMb;
        const totalB = b.sizeMb + b.dataMb + b.cacheMb;
        return totalB - totalA;
      }
      if (sortBy === 'battery') return b.batteryUsagePercent - a.batteryUsagePercent;
      if (sortBy === 'screen') return b.foregroundMinutes - a.foregroundMinutes;
      return a.name.localeCompare(b.name);
    });

  const getStatusBadge = (status: AppStatus) => {
    switch (status) {
      case 'active':
        return <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">Running</span>;
      case 'stopped':
        return <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-semibold">Force Stopped</span>;
      case 'disabled':
        return <span className="text-[11px] font-mono text-rose-600 dark:text-rose-400 font-semibold">Disabled</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Description Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Android Application Manager
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Inspect installed packages, trigger process Force Stop (am force-stop), toggle app disable state, and control storage.
          </p>
        </div>
        <div className="text-xs font-mono text-neutral-500 self-start md:self-auto">
          {apps.length} Total Packages ({apps.filter((a) => a.isSystemApp).length} System · {apps.filter((a) => !a.isSystemApp).length} User)
        </div>
      </div>

      {/* Main Split Layout: Apps List on Left, Comprehensive App Info on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column (5): Search, Filters & App List */}
        <div className="lg:col-span-5 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search apps or package name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-hidden focus:border-emerald-500"
            />
          </div>

          {/* Filter Tabs & Sort Dropdown */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg text-xs">
              <button
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  filterType === 'all'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterType('installed')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  filterType === 'installed'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                Installed
              </button>
              <button
                onClick={() => setFilterType('system')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  filterType === 'system'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                System
              </button>
              <button
                onClick={() => setFilterType('disabled')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  filterType === 'disabled'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                Disabled
              </button>
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort apps by"
              className="text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg px-2.5 py-1.5 text-neutral-700 dark:text-neutral-300 focus:outline-hidden"
            >
              <option value="size">Sort: Size</option>
              <option value="name">Sort: Name</option>
              <option value="battery">Sort: Battery</option>
              <option value="screen">Sort: Screen Time</option>
            </select>
          </div>

          {/* App List Scrollable */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl divide-y divide-neutral-100 dark:divide-neutral-800 max-h-[640px] overflow-y-auto">
            {filteredApps.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500">
                No matching applications found.
              </div>
            ) : (
              filteredApps.map((app) => {
                const isSelected = activeApp?.id === app.id;
                const totalMb = app.sizeMb + app.dataMb + app.cacheMb;

                return (
                  <div
                    key={app.id}
                    onClick={() => setSelectedApp(app)}
                    className={`p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-xs"
                        style={{ backgroundColor: app.iconBg }}
                      >
                        {app.name.charAt(0)}
                      </div>
                      <div className="truncate">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                            {app.name}
                          </span>
                          {app.isSystemApp && (
                            <span className="text-[10px] text-neutral-400 font-mono">System</span>
                          )}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono truncate">
                          {app.packageName}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {getStatusBadge(app.status)}
                      <div className="text-[10px] font-mono text-neutral-400">
                        {totalMb > 1024 ? `${(totalMb / 1024).toFixed(1)} GB` : `${totalMb.toFixed(0)} MB`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column (7): Detailed App Info Screen (Authentic Android App Info) */}
        <div className="lg:col-span-7">
          {activeApp ? (
            <div className="p-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-6">
              
              {/* App Header Identity */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-neutral-800">
                <div className="flex items-center gap-4">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-sm"
                    style={{ backgroundColor: activeApp.iconBg }}
                  >
                    {activeApp.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                      {activeApp.name}
                    </h2>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono">
                      version {activeApp.version} · {activeApp.packageName}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      {getStatusBadge(activeApp.status)}
                      <span className="text-neutral-300 dark:text-neutral-700">·</span>
                      <span className="text-neutral-500 capitalize">{activeApp.category}</span>
                    </div>
                  </div>
                </div>

                {/* Primary OS Action Buttons: Open, Disable/Enable, Force Stop */}
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {/* Open App Button */}
                  <button
                    onClick={() => {
                      if (activeApp.status === 'stopped') {
                        onAppForceStop(activeApp.id);
                      } else if (activeApp.status === 'disabled') {
                        onAppToggleDisable(activeApp.id);
                      }
                      setAppLaunchToast(`ActivityManager: Starting intent for ${activeApp.name} (${activeApp.packageName})`);
                      setTimeout(() => setAppLaunchToast(null), 3000);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Open</span>
                  </button>
                  {/* Disable / Enable Button */}
                  {activeApp.isSystemApp ? (
                    activeApp.canDisable ? (
                      <button
                        onClick={() => {
                          if (activeApp.status === 'disabled') {
                            onAppToggleDisable(activeApp.id);
                          } else {
                            setConfirmDisableApp(activeApp);
                          }
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors border ${
                          activeApp.status === 'disabled'
                            ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                            : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                        }`}
                      >
                        {activeApp.status === 'disabled' ? 'Enable App' : 'Disable'}
                      </button>
                    ) : (
                      <span className="px-2.5 py-1.5 text-[11px] font-mono text-neutral-400 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                        Core System (Protected)
                      </span>
                    )
                  ) : (
                    <button
                      onClick={() => alert(`Uninstall simulation: ${activeApp.name} would be removed from /data/app`)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      Uninstall
                    </button>
                  )}

                  {/* Force Stop Button */}
                  <button
                    disabled={activeApp.status === 'stopped' || activeApp.status === 'disabled'}
                    onClick={() => setConfirmForceStopApp(activeApp)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      activeApp.status === 'stopped' || activeApp.status === 'disabled'
                        ? 'opacity-40 cursor-not-allowed bg-neutral-200 dark:bg-neutral-800 text-neutral-500'
                        : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    <PowerOff className="w-3.5 h-3.5" />
                    <span>Force Stop</span>
                  </button>
                </div>
              </div>

              {/* App Launch Notification Toast */}
              {appLaunchToast && (
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-950 dark:text-emerald-200 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Play className="w-4 h-4 text-emerald-600 animate-pulse shrink-0" />
                    <span className="font-mono">{appLaunchToast}</span>
                  </div>
                  <button
                    onClick={() => setAppLaunchToast(null)}
                    className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 text-xs"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Status Notice if Stopped or Disabled */}
              {activeApp.status === 'stopped' && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                    <span>Process has been killed (am force-stop). App is idle and not consuming memory or CPU.</span>
                  </div>
                  <button
                    onClick={() => onAppForceStop(activeApp.id)} // toggles back to active
                    className="px-2.5 py-1 bg-amber-600 text-white rounded text-[11px] font-medium hover:bg-amber-700 shrink-0 ml-2"
                  >
                    Resume App
                  </button>
                </div>
              )}

              {activeApp.status === 'disabled' && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-900 dark:text-rose-200 text-xs flex items-center gap-2">
                  <EyeOff className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>Package is disabled (pm disable-user). It is hidden from launcher and cannot run in background.</span>
                </div>
              )}

              {/* Storage & Cache Module */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                      Storage & Cache
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onClearCache(activeApp.id)}
                      className="px-2.5 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-md transition-colors"
                    >
                      Clear Cache
                    </button>
                    <button
                      onClick={() => setConfirmClearDataApp(activeApp)}
                      className="px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-md transition-colors"
                    >
                      Clear Storage
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl text-xs">
                  <div>
                    <div className="text-neutral-400 text-[10px]">App size</div>
                    <div className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                      {activeApp.sizeMb.toFixed(1)} MB
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-400 text-[10px]">User data</div>
                    <div className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                      {activeApp.dataMb.toFixed(1)} MB
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-400 text-[10px]">Cache</div>
                    <div className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                      {activeApp.cacheMb.toFixed(1)} MB
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-400 text-[10px]">Total</div>
                    <div className="font-mono font-bold text-neutral-900 dark:text-neutral-100">
                      {(activeApp.sizeMb + activeApp.dataMb + activeApp.cacheMb).toFixed(1)} MB
                    </div>
                  </div>
                </div>
              </div>

              {/* Permissions Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-blue-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                    App Permissions
                  </h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(activeApp.permissions) as (keyof AppItem['permissions'])[]).map((perm) => {
                    const granted = activeApp.permissions[perm];
                    return (
                      <button
                        key={perm}
                        onClick={() => onTogglePermission(activeApp.id, perm)}
                        className={`p-2.5 rounded-lg border text-left transition-all flex items-center justify-between text-xs ${
                          granted
                            ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 text-neutral-900 dark:text-neutral-100'
                            : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-400'
                        }`}
                      >
                        <span className="capitalize font-medium">{perm}</span>
                        {granted ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <X className="w-4 h-4 text-neutral-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Battery & Screen Time Profile */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                    Battery & Screen Runtime
                  </h3>
                </div>

                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-neutral-500">Foreground: </span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                      {activeApp.foregroundMinutes} min
                    </span>
                    <span className="text-neutral-400 mx-2">·</span>
                    <span className="text-neutral-500">Background: </span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                      {activeApp.backgroundMinutes} min
                    </span>
                  </div>
                  <div className="font-mono font-bold text-neutral-900 dark:text-neutral-100">
                    {activeApp.batteryUsagePercent}% ({activeApp.batteryMah} mAh)
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <div className="p-8 text-center text-neutral-400">Select an application from the list</div>
          )}
        </div>
      </div>

      {/* Force Stop Android Confirmation Modal */}
      {confirmForceStopApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              Force stop {confirmForceStopApp.name}?
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              If you force stop an app, it may misbehave. The process will be immediately killed from RAM and will not execute background sync until you reopen it.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmForceStopApp(null)}
                className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onAppForceStop(confirmForceStopApp.id);
                  setConfirmForceStopApp(null);
                }}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors"
              >
                Force Stop
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disable App Confirmation Modal */}
      {confirmDisableApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              Disable built-in app?
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              If you disable {confirmDisableApp.name}, Android and other applications may no longer work as intended. Its data will be hidden and the app will not appear on your home screen.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDisableApp(null)}
                className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onAppToggleDisable(confirmDisableApp.id);
                  setConfirmDisableApp(null);
                }}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors"
              >
                Disable app
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Data Confirmation Modal */}
      {confirmClearDataApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              Delete app data?
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              All of this app's data will be deleted permanently. This includes all files, settings, accounts, and databases for {confirmClearDataApp.name}.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmClearDataApp(null)}
                className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onClearData(confirmClearDataApp.id);
                  setConfirmClearDataApp(null);
                }}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors"
              >
                Delete Data
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
