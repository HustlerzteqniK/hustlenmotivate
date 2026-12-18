export type ColorCorrectionMode = 
  | 'off'
  | 'deuteranomaly' // Red-green (green-weak)
  | 'protanomaly'   // Red-green (red-weak)
  | 'tritanomaly'   // Blue-yellow
  | 'grayscale';

export type TouchHoldDelay = 'short' | 'medium' | 'long';
export type BatterySaverMode = 'off' | 'standard' | 'extreme';
export type AppBatteryRestriction = 'unrestricted' | 'optimized' | 'restricted';
export type AppStatus = 'active' | 'stopped' | 'disabled';

export interface AppItem {
  id: string;
  name: string;
  packageName: string;
  version: string;
  category: 'social' | 'media' | 'utility' | 'system' | 'productivity' | 'games';
  isSystemApp: boolean;
  canDisable: boolean;
  status: AppStatus;
  sizeMb: number;
  dataMb: number;
  cacheMb: number;
  batteryUsagePercent: number;
  batteryMah: number;
  foregroundMinutes: number;
  backgroundMinutes: number;
  batteryRestriction: AppBatteryRestriction;
  notificationsEnabled: boolean;
  permissions: {
    camera: boolean;
    microphone: boolean;
    location: boolean;
    storage: boolean;
    notifications: boolean;
    contacts: boolean;
  };
  dailyTimerMinutes?: number; // Digital Wellbeing daily timer (0 = none)
  iconBg: string;
  iconType: string;
}

export interface AccessibilitySettings {
  talkBackEnabled: boolean;
  talkBackSpeechRate: number; // 0.5 to 2.0
  fontScale: number; // 0.85 to 1.35
  displayScale: 'small' | 'default' | 'large' | 'largest';
  boldText: boolean;
  highContrastText: boolean;
  colorCorrection: ColorCorrectionMode;
  colorInversion: boolean;
  removeAnimations: boolean;
  largeMousePointer: boolean;
  touchHoldDelay: TouchHoldDelay;
  timeToActionSeconds: number; // 0 (default), 10, 30, 60, 120
  monoAudio: boolean;
  audioBalance: number; // -100 (left) to 100 (right), 0 is center
  liveCaption: boolean;
  soundAmplifier: boolean;
  vibrationHaptics: boolean;
}

export interface DigitalWellbeingState {
  totalScreenTimeMinutes: number;
  targetDailyMinutes: number;
  unlocksCount: number;
  notificationsReceived: number;
  bedtimeModeActive: boolean;
  bedtimeScheduleStart: string; // e.g. "22:00"
  bedtimeScheduleEnd: string;   // e.g. "07:00"
  bedtimeGrayscale: boolean;
  bedtimeDND: boolean;
  focusModeActive: boolean;
  focusModeDistractingAppIds: string[];
  focusModeTakeBreakMinutes: number;
  hourlyUsage: { hour: string; minutes: number }[];
}

export interface BatteryState {
  level: number; // 0 - 100
  isCharging: boolean;
  chargerType: 'usb' | 'fast_wired' | 'wireless' | null;
  estimatedRemainingHours: number;
  temperatureCelsius: number;
  voltageVolts: number;
  healthPercent: number;
  cycleCount: number;
  batterySaverMode: BatterySaverMode;
  adaptiveBattery: boolean;
  protectBatteryLimit: boolean; // cap at 80% or 85%
  screenOnTimeMinutes: number;
  lastChargedAgo: string;
  drainHistory: { time: string; level: number }[];
}

export interface GitRepo {
  id: string;
  name: string;
  url: string;
  branch: string;
  sizeMb: number;
  lastCommit: string;
  clonedAt: string;
}

export interface HomeServerState {
  isHttpServerRunning: boolean;
  httpPort: number;
  isFileShareRunning: boolean;
  fileSharePort: number;
  wakeLockActive: boolean;
  keepScreenDimmed: boolean;
  batteryOptimizationIgnored: boolean;
  requestsReceived: number;
  uptimeSeconds: number;
  recentLogs: { timestamp: string; method: string; path: string; status: number; clientIp: string }[];
  clonedRepos: GitRepo[];
}

export interface NetworkSysInfo {
  localIp: string;
  gateway: string;
  ssid: string;
  linkSpeedMbps: number;
  macAddress: string;
  dns: string;
}

export interface HardwareSysInfo {
  socModel: string;
  cpuCores: number;
  cpuClockGhz: string;
  cpuArchitecture: string;
  ramTotalGb: number;
  ramUsedGb: number;
  storageTotalGb: number;
  storageUsedGb: number;
  gpuRenderer: string;
  osBuild: string;
  securityPatch: string;
}

export interface DeviceInfo {
  modelName: string;
  androidVersion: string;
  securityPatchLevel: string;
  buildNumber: string;
  kernelVersion: string;
  hardware: HardwareSysInfo;
  network: NetworkSysInfo;
}

