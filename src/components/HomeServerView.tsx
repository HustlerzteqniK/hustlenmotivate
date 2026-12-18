import React, { useState } from 'react';
import { 
  Server, 
  Terminal, 
  GitBranch, 
  Wifi, 
  Cpu, 
  HardDrive, 
  Copy, 
  Check, 
  Play, 
  Square, 
  Activity, 
  Download, 
  ExternalLink,
  ShieldCheck,
  FolderGit2,
  RefreshCw,
  Zap,
  Globe,
  Trash2
} from 'lucide-react';
import { DeviceInfo, HomeServerState, GitRepo } from '../types/device';
import { HashVerifierCard } from './HashVerifierCard';
import { HashVerificationRecord } from '../services/firestoreService';

interface HomeServerViewProps {
  device: DeviceInfo;
  serverState: HomeServerState;
  updateServerState: (updater: (prev: HomeServerState) => HomeServerState) => void;
  onCloneRepo?: (repo: GitRepo) => Promise<void>;
  onDeleteRepo?: (repoId: string) => Promise<void>;
  isSignedIn?: boolean;
  savedVerifications?: HashVerificationRecord[];
  onSaveVerification?: (record: Omit<HashVerificationRecord, 'id' | 'createdAtLabel'>) => Promise<void>;
  onDeleteVerification?: (id: string) => Promise<void>;
  onRequestSignIn?: () => void;
}

export const HomeServerView: React.FC<HomeServerViewProps> = ({
  device,
  serverState,
  updateServerState,
  onCloneRepo,
  onDeleteRepo,
  isSignedIn = false,
  savedVerifications = [],
  onSaveVerification,
  onDeleteVerification,
  onRequestSignIn,
}) => {
  const [gitUrlInput, setGitUrlInput] = useState<string>('');
  const [isCloning, setIsCloning] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [testPath, setTestPath] = useState<string>('/api/status');
  const [pullNotice, setPullNotice] = useState<string | null>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const toggleHttpServer = () => {
    updateServerState((prev) => {
      const nextRunning = !prev.isHttpServerRunning;
      const newLog = nextRunning
        ? {
            timestamp: new Date().toLocaleTimeString(),
            method: 'SYSTEM',
            path: `Daemon started on ${device.network.localIp}:${prev.httpPort}`,
            status: 200,
            clientIp: '127.0.0.1',
          }
        : {
            timestamp: new Date().toLocaleTimeString(),
            method: 'SYSTEM',
            path: 'Daemon stopped (SIGTERM)',
            status: 0,
            clientIp: '127.0.0.1',
          };

      return {
        ...prev,
        isHttpServerRunning: nextRunning,
        recentLogs: [newLog, ...prev.recentLogs.slice(0, 7)],
      };
    });
  };

  const handleSimulateRequest = () => {
    if (!serverState.isHttpServerRunning) return;
    const methods = ['GET', 'POST', 'PUT'];
    const chosenMethod = methods[Math.floor(Math.random() * methods.length)];
    const clientIps = ['192.168.1.102', '192.168.1.108', '192.168.1.115', '192.168.1.140'];
    const chosenIp = clientIps[Math.floor(Math.random() * clientIps.length)];
    const statusCodes = [200, 200, 200, 201, 304];
    const chosenStatus = statusCodes[Math.floor(Math.random() * statusCodes.length)];

    updateServerState((prev) => ({
      ...prev,
      requestsReceived: prev.requestsReceived + 1,
      recentLogs: [
        {
          timestamp: new Date().toLocaleTimeString(),
          method: chosenMethod,
          path: testPath.startsWith('/') ? testPath : `/${testPath}`,
          status: chosenStatus,
          clientIp: chosenIp,
        },
        ...prev.recentLogs.slice(0, 8),
      ],
    }));
  };

  const handleGitClone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gitUrlInput.trim()) return;

    setIsCloning(true);
    setTimeout(async () => {
      const repoName = gitUrlInput.split('/').pop()?.replace('.git', '') || 'my-repository';
      const newRepo: GitRepo = {
        id: `repo-${Date.now()}`,
        name: repoName,
        url: gitUrlInput.trim(),
        branch: 'main',
        sizeMb: parseFloat((Math.random() * 20 + 4).toFixed(1)),
        lastCommit: 'Initial clone from remote origin',
        clonedAt: 'Just now',
      };

      updateServerState((prev) => ({
        ...prev,
        clonedRepos: [newRepo, ...prev.clonedRepos],
      }));
      if (onCloneRepo) {
        await onCloneRepo(newRepo);
      }
      setGitUrlInput('');
      setIsCloning(false);
    }, 900);
  };

  const serverUrl = `http://${device.network.localIp}:${serverState.httpPort}`;

  return (
    <div className="space-y-6">
      {/* Title & Description Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Hisense & Android Home Server Hub
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Turn your {device.modelName} into a dedicated temporary home server, manage HTTP daemons, inspect hardware sysinfo, and clone Git repos.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="text-xs font-mono px-2.5 py-1 bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-md">
            IP: {device.network.localIp}
          </span>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
            serverState.isHttpServerRunning 
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
          }`}>
            {serverState.isHttpServerRunning ? 'Server Active' : 'Server Idle'}
          </span>
        </div>
      </div>

      {/* Hardware SysInfo Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Metric 1: CPU Architecture & Cores */}
        <div className="p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-neutral-500 text-xs">
            <span>Processor (SoC)</span>
            <Cpu className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate">
            {device.hardware.socModel}
          </div>
          <div className="text-[11px] text-neutral-500 font-mono truncate">
            {device.hardware.cpuArchitecture} · {device.hardware.cpuCores} Cores
          </div>
        </div>

        {/* Metric 2: RAM Utilization */}
        <div className="p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-neutral-500 text-xs">
            <span>Memory (RAM)</span>
            <Activity className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono">
            {device.hardware.ramUsedGb.toFixed(1)} GB / {device.hardware.ramTotalGb.toFixed(1)} GB
          </div>
          <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-blue-600 h-full rounded-full"
              style={{ width: `${(device.hardware.ramUsedGb / device.hardware.ramTotalGb) * 100}%` }}
            />
          </div>
        </div>

        {/* Metric 3: Internal Flash Storage */}
        <div className="p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-neutral-500 text-xs">
            <span>Internal Storage</span>
            <HardDrive className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono">
            {device.hardware.storageUsedGb.toFixed(1)} GB / {device.hardware.storageTotalGb} GB
          </div>
          <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full"
              style={{ width: `${(device.hardware.storageUsedGb / device.hardware.storageTotalGb) * 100}%` }}
            />
          </div>
        </div>

        {/* Metric 4: Wi-Fi Link Speed */}
        <div className="p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-neutral-500 text-xs">
            <span>Local Network</span>
            <Wifi className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono">
            {device.network.linkSpeedMbps} Mbps
          </div>
          <div className="text-[11px] text-neutral-500 font-mono truncate">
            SSID: {device.network.ssid}
          </div>
        </div>
      </div>

      {/* Main Grid: Server Controls & Live Log on Left, Git Cloner & ADB Offline Config on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column (7): Server Daemon & Live Logs */}
        <div className="lg:col-span-7 space-y-5">
          
          {/* Server Daemon Control Card */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0 shadow-xs ${
                  serverState.isHttpServerRunning ? 'bg-emerald-600' : 'bg-neutral-700'
                }`}>
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    HTTP Web Server Daemon
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Serves web files and APIs across your home Wi-Fi directly from your phone.
                  </p>
                </div>
              </div>

              <button
                onClick={toggleHttpServer}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all self-start sm:self-auto ${
                  serverState.isHttpServerRunning
                    ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                }`}
              >
                {serverState.isHttpServerRunning ? (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    <span>Stop Server</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Start Home Server</span>
                  </>
                )}
              </button>
            </div>

            {/* Address Banner when server running */}
            {serverState.isHttpServerRunning && (
              <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="text-xs truncate">
                    <span className="text-neutral-500 dark:text-neutral-400">Local URL: </span>
                    <span className="font-mono font-bold text-emerald-950 dark:text-emerald-200">
                      {serverUrl}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => copyToClipboard(serverUrl)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white dark:bg-neutral-900 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-md hover:bg-emerald-100 transition-colors shrink-0"
                >
                  {copiedText === serverUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedText === serverUrl ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>
            )}

            {/* Server Settings: Port, Wake-Lock, Doze Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg space-y-1">
                <div className="text-neutral-500 font-medium">Listening Port</div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={serverState.httpPort}
                    disabled={serverState.isHttpServerRunning}
                    onChange={(e) =>
                      updateServerState((prev) => ({
                        ...prev,
                        httpPort: parseInt(e.target.value) || 8080,
                      }))
                    }
                    className="w-24 px-2 py-1 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded font-mono text-xs"
                  />
                  <span className="text-[11px] text-neutral-400">(Default: 8080)</span>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg flex items-center justify-between">
                <div>
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">CPU WakeLock</div>
                  <div className="text-[10px] text-neutral-500">Prevents Android CPU sleep when phone screen is off</div>
                </div>
                <input
                  type="checkbox"
                  checked={serverState.wakeLockActive}
                  onChange={(e) =>
                    updateServerState((prev) => ({ ...prev, wakeLockActive: e.target.checked }))
                  }
                  className="rounded text-emerald-600"
                />
              </div>

              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg flex items-center justify-between">
                <div>
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">Ignore Battery Optimization</div>
                  <div className="text-[10px] text-neutral-500">Whitelists server process from Android Doze deep sleep</div>
                </div>
                <input
                  type="checkbox"
                  checked={serverState.batteryOptimizationIgnored}
                  onChange={(e) =>
                    updateServerState((prev) => ({ ...prev, batteryOptimizationIgnored: e.target.checked }))
                  }
                  className="rounded text-emerald-600"
                />
              </div>

              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg flex items-center justify-between">
                <div>
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">Screen Dimmer Mode</div>
                  <div className="text-[10px] text-neutral-500">Dims screen to 1% to prevent OLED/IPS burn-in while running</div>
                </div>
                <input
                  type="checkbox"
                  checked={serverState.keepScreenDimmed}
                  onChange={(e) =>
                    updateServerState((prev) => ({ ...prev, keepScreenDimmed: e.target.checked }))
                  }
                  className="rounded text-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Real-time Server Request Logs & Simulation tester */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Access Log & Request Stream
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {serverState.requestsReceived} total requests processed.
                </p>
              </div>

              {serverState.isHttpServerRunning && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={testPath}
                    onChange={(e) => setTestPath(e.target.value)}
                    placeholder="/path"
                    className="w-28 px-2 py-1 text-xs bg-neutral-100 dark:bg-neutral-800 border-none rounded font-mono"
                  />
                  <button
                    onClick={handleSimulateRequest}
                    className="px-2.5 py-1 text-xs font-semibold bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 rounded-md hover:bg-neutral-800 transition-colors shrink-0"
                  >
                    Simulate Hit
                  </button>
                </div>
              )}
            </div>

            {/* Terminal Log Console */}
            <div className="p-3 bg-neutral-950 text-neutral-200 font-mono text-[11px] rounded-lg space-y-1.5 max-h-56 overflow-y-auto border border-neutral-800 shadow-inner">
              <div className="text-neutral-500 text-[10px] pb-1 border-b border-neutral-800">
                # /var/log/android_home_server.log (Listening on 0.0.0.0:{serverState.httpPort})
              </div>
              {serverState.recentLogs.map((log, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-neutral-500 shrink-0">{log.timestamp}</span>
                    <span className={`px-1 rounded text-[10px] font-bold shrink-0 ${
                      log.method === 'GET' ? 'bg-blue-900/60 text-blue-300' :
                      log.method === 'POST' ? 'bg-emerald-900/60 text-emerald-300' :
                      log.method === 'SYSTEM' ? 'bg-amber-900/60 text-amber-300' :
                      'bg-purple-900/60 text-purple-300'
                    }`}>
                      {log.method}
                    </span>
                    <span className="truncate text-neutral-300">{log.path}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-neutral-500 text-[10px]">{log.clientIp}</span>
                    <span className={`text-[10px] font-semibold ${
                      log.status === 200 || log.status === 201 ? 'text-emerald-400' :
                      log.status === 404 ? 'text-amber-400' : 'text-neutral-400'
                    }`}>
                      {log.status > 0 ? log.status : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (5): Git Clone Manager & Offline Server Setup Guide */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Git Clone Manager */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                <FolderGit2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Git Clone & Repository Hub
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Clone git repositories onto your Android device's local storage.
                </p>
              </div>
            </div>

            {/* Git Clone Form */}
            <form onSubmit={handleGitClone} className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  placeholder="https://github.com/user/project.git"
                  value={gitUrlInput}
                  onChange={(e) => setGitUrlInput(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-hidden focus:border-orange-500"
                />
                <button
                  type="submit"
                  disabled={isCloning || !gitUrlInput.trim()}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg text-white transition-colors flex items-center gap-1.5 shrink-0 ${
                    isCloning || !gitUrlInput.trim()
                      ? 'bg-neutral-400 cursor-not-allowed'
                      : 'bg-orange-600 hover:bg-orange-700 shadow-xs'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isCloning ? 'Cloning...' : 'git clone'}</span>
                </button>
              </div>
            </form>

            {/* Cloned Repos List */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Local Repositories (/sdcard/git/)
                </div>
                {pullNotice && (
                  <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                    {pullNotice}
                  </span>
                )}
              </div>
              {serverState.clonedRepos.map((repo) => (
                <div
                  key={repo.id}
                  className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-semibold text-neutral-900 dark:text-neutral-100">
                      <GitBranch className="w-3.5 h-3.5 text-orange-600" />
                      <span>{repo.name}</span>
                      <span className="text-[10px] text-neutral-400 font-mono">({repo.branch})</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-500">
                      {repo.sizeMb} MB
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-500 truncate font-mono">
                    "{repo.lastCommit}"
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-neutral-200/60 dark:border-neutral-800 text-[10px] text-neutral-400">
                    <span>Cloned: {repo.clonedAt}</span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          setPullNotice(`${repo.name}: Already up to date.`);
                          setTimeout(() => setPullNotice(null), 2500);
                        }}
                        className="text-orange-600 hover:underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>git pull</span>
                      </button>
                      {onDeleteRepo && (
                        <button
                          onClick={() => onDeleteRepo(repo.id)}
                          aria-label={`Remove ${repo.name}`}
                          className="text-neutral-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Android Offline Server Setup Guide & MaxROMs Reference */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center shrink-0">
                <Terminal className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Android Server Setup Commands (ADB / Termux)
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Essential commands to prevent your phone from sleeping while serving requests.
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1 text-xs">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-neutral-500">
                  <span>Keep CPU awake when charger is plugged:</span>
                  <button
                    onClick={() => copyToClipboard('adb shell svc power stayon-while-plugged-in true')}
                    className="text-emerald-600 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
                <div className="p-2 bg-neutral-900 text-neutral-200 font-mono text-[11px] rounded">
                  adb shell svc power stayon-while-plugged-in true
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-neutral-500">
                  <span>Install Node.js & Git in Termux:</span>
                  <button
                    onClick={() => copyToClipboard('pkg update && pkg install nodejs git python -y')}
                    className="text-emerald-600 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
                <div className="p-2 bg-neutral-900 text-neutral-200 font-mono text-[11px] rounded">
                  pkg update && pkg install nodejs git python -y
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-neutral-500">
                  <span>Acquire Android Termux WakeLock:</span>
                  <button
                    onClick={() => copyToClipboard('termux-wake-lock')}
                    className="text-emerald-600 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
                <div className="p-2 bg-neutral-900 text-neutral-200 font-mono text-[11px] rounded">
                  termux-wake-lock
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cryptographic SHA-256 APK & File Integrity Verification Hub */}
      <HashVerifierCard
        isSignedIn={isSignedIn}
        savedVerifications={savedVerifications}
        onSaveVerification={onSaveVerification}
        onDeleteVerification={onDeleteVerification}
        onRequestSignIn={onRequestSignIn}
      />
    </div>
  );
};
