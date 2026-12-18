import React, { useState } from 'react';
import { 
  Battery, 
  BatteryCharging, 
  Zap, 
  ShieldCheck, 
  Thermometer, 
  Activity, 
  Clock, 
  Cpu, 
  SlidersHorizontal,
  ChevronRight,
  Info,
  Check
} from 'lucide-react';
import { BatteryState, AppItem, AppBatteryRestriction, BatterySaverMode } from '../types/device';

interface BatteryUsageViewProps {
  battery: BatteryState;
  updateBattery: (updater: (prev: BatteryState) => BatteryState) => void;
  apps: AppItem[];
  updateAppBatteryRestriction: (appId: string, restriction: AppBatteryRestriction) => void;
}

export const BatteryUsageView: React.FC<BatteryUsageViewProps> = ({
  battery,
  updateBattery,
  apps,
  updateAppBatteryRestriction,
}) => {
  const [selectedAppModal, setSelectedAppModal] = useState<AppItem | null>(null);

  const toggleCharging = () => {
    updateBattery((prev) => {
      const nextCharging = !prev.isCharging;
      return {
        ...prev,
        isCharging: nextCharging,
        chargerType: nextCharging ? 'fast_wired' : null,
        level: nextCharging ? Math.min(100, prev.level + 2) : prev.level,
      };
    });
  };

  const getBatteryColorClass = (level: number) => {
    if (level <= 15) return 'text-rose-500 fill-rose-500';
    if (level <= 30) return 'text-amber-500 fill-amber-500';
    return 'text-emerald-500 fill-emerald-500';
  };

  // Sort apps by battery consumption
  const sortedApps = [...apps].sort((a, b) => b.batteryUsagePercent - a.batteryUsagePercent);

  // SVG battery discharge curve calculations
  const chartWidth = 560;
  const chartHeight = 160;
  const paddingX = 40;
  const paddingY = 25;
  const graphWidth = chartWidth - paddingX * 2;
  const graphHeight = chartHeight - paddingY * 2;

  const points = battery.drainHistory.map((d, index) => {
    const x = paddingX + (index / (battery.drainHistory.length - 1)) * graphWidth;
    const y = paddingY + (1 - d.level / 100) * graphHeight;
    return { x, y, ...d };
  });

  const pathD = points.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`, '');
  const areaD = `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`;

  return (
    <div className="space-y-6">
      {/* Title & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Battery Usage & Diagnostics
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Monitor discharge metrics, hardware health, and adjust background execution limits.
          </p>
        </div>
        <button
          onClick={toggleCharging}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all self-start md:self-auto ${
            battery.isCharging
              ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>{battery.isCharging ? 'Unplug Charger (25W Connected)' : 'Plug In Fast Charger'}</span>
        </button>
      </div>

      {/* Main Stats Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Card 1: Charge Level & Time Remaining */}
        <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Battery Level</span>
            {battery.isCharging ? (
              <BatteryCharging className="w-5 h-5 text-emerald-500 animate-pulse" />
            ) : (
              <Battery className={`w-5 h-5 ${getBatteryColorClass(battery.level)}`} />
            )}
          </div>
          <div className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
            {battery.level}%
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {battery.isCharging
              ? 'Rapidly charging · 42m until full'
              : `About ${battery.estimatedRemainingHours} hr remaining`}
          </div>
        </div>

        {/* Card 2: Screen On Time */}
        <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Screen on since charge</span>
            <Clock className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
            {Math.floor(battery.screenOnTimeMinutes / 60)}h {battery.screenOnTimeMinutes % 60}m
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Last full charge: {battery.lastChargedAgo}
          </div>
        </div>

        {/* Card 3: Battery Health */}
        <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Battery Health</span>
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
            {battery.healthPercent}%
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            Normal condition · {battery.cycleCount} charge cycles
          </div>
        </div>

        {/* Card 4: Hardware Telemetry */}
        <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Cell Temperature</span>
            <Thermometer className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
            {battery.temperatureCelsius}°C
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
            Voltage: {battery.voltageVolts} V (Li-ion 5000 mAh)
          </div>
        </div>
      </div>

      {/* Main Grid: Discharge Curve & Apps Drain Breakdown on Left, Battery Saver Suite on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Col (7): 24-hr Drain Chart & Granular Apps Drain */}
        <div className="lg:col-span-7 space-y-5">
          {/* Discharge Curve Chart */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  24-Hour Battery Discharge Curve
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Drain trajectory measured across active foreground and idle Doze cycles.
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                {battery.level}% Current
              </span>
            </div>

            {/* SVG Interactive Line Graph */}
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-44">
                {/* Horizontal gridlines */}
                {[100, 75, 50, 25, 0].map((lvl) => {
                  const y = paddingY + (1 - lvl / 100) * graphHeight;
                  return (
                    <g key={lvl}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={chartWidth - paddingX}
                        y2={y}
                        stroke="currentColor"
                        strokeDasharray="4 4"
                        className="text-neutral-200 dark:text-neutral-800"
                        strokeWidth="1"
                      />
                      <text
                        x={paddingX - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="text-[10px] fill-neutral-400 font-mono"
                      >
                        {lvl}%
                      </text>
                    </g>
                  );
                })}

                {/* Shaded Area */}
                <path
                  d={areaD}
                  fill="currentColor"
                  className="text-emerald-500/10 dark:text-emerald-500/15"
                />

                {/* Main Curve Line */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Data Points */}
                {points.map((p, idx) => (
                  <g key={idx}>
                    <circle cx={p.x} cy={p.y} r="4" className="fill-white dark:fill-neutral-900 stroke-emerald-600 stroke-2" />
                    <text
                      x={p.x}
                      y={chartHeight - 6}
                      textAnchor="middle"
                      className="text-[10px] fill-neutral-400 font-mono"
                    >
                      {p.time}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* App Power Consumption List */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  App Battery Consumption
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Power usage since last full charge. Tap any app to manage background execution restrictions.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {sortedApps.map((app) => (
                <div
                  key={app.id}
                  onClick={() => setSelectedAppModal(app)}
                  className="p-3 bg-neutral-50 dark:bg-neutral-800/40 hover:bg-neutral-100 dark:hover:bg-neutral-800/80 rounded-xl cursor-pointer transition-colors flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ backgroundColor: app.iconBg }}
                    >
                      {app.name.charAt(0)}
                    </div>
                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                          {app.name}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-500 uppercase">
                          {app.batteryRestriction}
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                        Screen: {app.foregroundMinutes}m · Background: {app.backgroundMinutes}m · {app.batteryMah} mAh
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
                        {app.batteryUsagePercent}%
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col (5): Battery Saver Modes & Health Management */}
        <div className="lg:col-span-5 space-y-5">
          {/* Battery Saver Modes */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Battery Saver
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Extends battery life by throttling network syncing, haptic feedback, and background tasks.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              {[
                {
                  id: 'off',
                  title: 'Off',
                  desc: 'Full hardware performance and unrestricted network background sync.',
                },
                {
                  id: 'standard',
                  title: 'Standard Battery Saver',
                  desc: 'Turns on Dark theme, restricts background activity, and turns off vibrations.',
                },
                {
                  id: 'extreme',
                  title: 'Extreme Battery Saver',
                  desc: 'Pauses all non-essential applications and slows CPU clock to maximize survival.',
                },
              ].map((mode) => (
                <button
                  key={mode.id}
                  onClick={() =>
                    updateBattery((prev) => ({
                      ...prev,
                      batterySaverMode: mode.id as BatterySaverMode,
                    }))
                  }
                  className={`w-full p-3 rounded-lg text-left transition-all border ${
                    battery.batterySaverMode === mode.id
                      ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{mode.title}</span>
                    {battery.batterySaverMode === mode.id && (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                    {mode.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Adaptive Battery & Protect Battery Switches */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Intelligent Power Management
            </h2>

            <div className="space-y-3 pt-1 text-xs">
              {/* Adaptive Battery */}
              <div className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800/80">
                <div className="pr-3">
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">Adaptive Battery</div>
                  <div className="text-[11px] text-neutral-500">Limits battery consumption for apps you rarely use using on-device heuristics</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={battery.adaptiveBattery}
                  aria-label="Adaptive Battery switch"
                  onClick={() => updateBattery((prev) => ({ ...prev, adaptiveBattery: !prev.adaptiveBattery }))}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                    battery.adaptiveBattery ? 'bg-emerald-600' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      battery.adaptiveBattery ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Protect Battery (80% Cap) */}
              <div className="flex items-center justify-between py-2">
                <div className="pr-3">
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">Protect Battery (80% Limit)</div>
                  <div className="text-[11px] text-neutral-500">Stops charging at 80% to extend maximum battery chemical longevity</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={battery.protectBatteryLimit}
                  aria-label="Protect Battery (80% Limit) switch"
                  onClick={() => updateBattery((prev) => ({ ...prev, protectBatteryLimit: !prev.protectBatteryLimit }))}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                    battery.protectBatteryLimit ? 'bg-emerald-600' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      battery.protectBatteryLimit ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* App Battery Restriction Modal */}
      {selectedAppModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                  style={{ backgroundColor: selectedAppModal.iconBg }}
                >
                  {selectedAppModal.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                    {selectedAppModal.name} Battery Usage
                  </h3>
                  <div className="text-xs text-neutral-500 font-mono">
                    {selectedAppModal.packageName}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              Manage how Android manages this app's background battery consumption:
            </p>

            <div className="space-y-2">
              {[
                {
                  id: 'unrestricted',
                  title: 'Unrestricted',
                  desc: 'Allow battery usage in background without any limits. May use more battery.',
                },
                {
                  id: 'optimized',
                  title: 'Optimized (Recommended)',
                  desc: 'Optimize based on your usage. Apps with high usage run freely; others are throttled.',
                },
                {
                  id: 'restricted',
                  title: 'Restricted',
                  desc: 'Restrict battery usage while in background. Apps may not work as intended or push notifications may be delayed.',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    updateAppBatteryRestriction(selectedAppModal.id, opt.id as AppBatteryRestriction);
                    setSelectedAppModal({ ...selectedAppModal, batteryRestriction: opt.id as AppBatteryRestriction });
                  }}
                  className={`w-full p-3 rounded-xl text-left border transition-all ${
                    selectedAppModal.batteryRestriction === opt.id
                      ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-950 dark:text-emerald-200 font-medium'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-300 hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{opt.title}</span>
                    {selectedAppModal.batteryRestriction === opt.id && (
                      <Check className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                    {opt.desc}
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedAppModal(null)}
                className="px-4 py-2 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 rounded-lg text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
