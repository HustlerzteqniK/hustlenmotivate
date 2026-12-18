import React, { useState } from 'react';
import { 
  Hourglass, 
  Moon, 
  ShieldAlert, 
  Bell, 
  Lock, 
  CheckCircle2, 
  Clock, 
  Play, 
  Pause,
  AlertCircle,
  TrendingDown
} from 'lucide-react';
import { DigitalWellbeingState, AppItem } from '../types/device';

interface DigitalWellbeingViewProps {
  wellbeing: DigitalWellbeingState;
  updateWellbeing: (updater: (prev: DigitalWellbeingState) => DigitalWellbeingState) => void;
  apps: AppItem[];
  updateAppTimer: (appId: string, timerMinutes: number) => void;
}

export const DigitalWellbeingView: React.FC<DigitalWellbeingViewProps> = ({
  wellbeing,
  updateWellbeing,
  apps,
  updateAppTimer,
}) => {
  const [selectedAppId, setSelectedAppId] = useState<string>('youtube');
  const [breakTimer, setBreakTimer] = useState<number | null>(null);

  const formatHoursMinutes = (totalMinutes: number) => {
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (hours === 0) return `${mins}m`;
    return `${hours} hr ${mins} min`;
  };

  const distractingApps = apps.filter((app) => wellbeing.focusModeDistractingAppIds.includes(app.id));

  // Top apps sorted by usage minutes (foreground)
  const sortedApps = [...apps].sort((a, b) => b.foregroundMinutes - a.foregroundMinutes);
  const maxUsageMinutes = Math.max(...sortedApps.map((a) => a.foregroundMinutes), 1);

  // SVG circular chart math
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  let accumulatedAngle = 0;

  const appColors: Record<string, string> = {
    youtube: '#EF4444',
    chrome: '#3B82F6',
    instagram: '#EC4899',
    spotify: '#10B981',
    whatsapp: '#22C55E',
    maps: '#059669',
    camera: '#64748B',
    playservices: '#6366F1',
    androidsystem: '#0284C7',
    settings: '#475569',
  };

  const segments = sortedApps.slice(0, 5).map((app) => {
    const fraction = app.foregroundMinutes / wellbeing.totalScreenTimeMinutes;
    const strokeDasharray = `${fraction * circumference} ${circumference}`;
    const strokeDashoffset = -accumulatedAngle;
    accumulatedAngle += fraction * circumference;
    return {
      app,
      color: appColors[app.id] || '#94A3B8',
      strokeDasharray,
      strokeDashoffset,
      fraction,
    };
  });

  return (
    <div className="space-y-6">
      {/* Title & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Digital Wellbeing & Parental Controls
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Monitor daily screen time, set individual app limits, and schedule Focus or Bedtime modes.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto text-xs text-neutral-500 font-mono">
          <span>Target: {formatHoursMinutes(wellbeing.targetDailyMinutes)}</span>
        </div>
      </div>

      {/* Focus Mode Banner Alert if active */}
      {wellbeing.focusModeActive && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider">Focus Mode is Active</div>
              <div className="text-xs opacity-90">
                {distractingApps.length} distracting apps are currently paused and notifications are blocked.
              </div>
            </div>
          </div>
          <button
            onClick={() => updateWellbeing((prev) => ({ ...prev, focusModeActive: false }))}
            className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-medium hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0"
          >
            Turn off Focus Mode
          </button>
        </div>
      )}

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Metric 1: Total Screen Time */}
        <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Screen Time Today</div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
              {formatHoursMinutes(wellbeing.totalScreenTimeMinutes)}
            </span>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 pt-1">
            <TrendingDown className="w-3.5 h-3.5" />
            <span>12% less than yesterday</span>
          </div>
        </div>

        {/* Metric 2: Device Unlocks */}
        <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Unlocks</div>
          <div className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
            {wellbeing.unlocksCount}
          </div>
          <div className="text-[11px] text-neutral-400 dark:text-neutral-500 pt-1">
            Average: every 18 minutes
          </div>
        </div>

        {/* Metric 3: Notifications Received */}
        <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Notifications</div>
          <div className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
            {wellbeing.notificationsReceived}
          </div>
          <div className="text-[11px] text-neutral-400 dark:text-neutral-500 pt-1">
            Top source: WhatsApp (64 alerts)
          </div>
        </div>
      </div>

      {/* Main Breakdown: Circular Donut Chart & Hourly Bars on Left, Modes on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Col (7): Usage Chart & App Timers */}
        <div className="lg:col-span-7 space-y-5">
          {/* Circular Donut + Top Apps List */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-5">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              App Screen Time Breakdown
            </h2>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* SVG Donut Ring */}
              <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="14"
                    fill="transparent"
                    className="text-neutral-100 dark:text-neutral-800"
                  />
                  {segments.map((seg) => (
                    <circle
                      key={seg.app.id}
                      cx="80"
                      cy="80"
                      r={radius}
                      stroke={seg.color}
                      strokeWidth="14"
                      fill="transparent"
                      strokeDasharray={seg.strokeDasharray}
                      strokeDashoffset={seg.strokeDashoffset}
                      strokeLinecap="round"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-xs text-neutral-400 dark:text-neutral-500">Today</span>
                  <span className="text-base font-bold font-mono text-neutral-900 dark:text-neutral-100">
                    {formatHoursMinutes(wellbeing.totalScreenTimeMinutes)}
                  </span>
                </div>
              </div>

              {/* Top Apps Legend */}
              <div className="flex-1 w-full space-y-2.5">
                {sortedApps.slice(0, 5).map((app) => (
                  <div key={app.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: appColors[app.id] || '#94A3B8' }}
                        />
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                          {app.name}
                        </span>
                      </div>
                      <span className="font-mono text-neutral-600 dark:text-neutral-400 tabular-nums">
                        {formatHoursMinutes(app.foregroundMinutes)}
                      </span>
                    </div>
                    {/* Linear bar */}
                    <div className="w-full h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${(app.foregroundMinutes / maxUsageMinutes) * 100}%`,
                          backgroundColor: appColors[app.id] || '#94A3B8',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hourly Usage Bar Chart */}
            <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800/80">
              <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
                Hourly Activity Distribution
              </div>
              <div className="h-28 flex items-end justify-between gap-2 pt-2 px-1">
                {wellbeing.hourlyUsage.map((hourData) => {
                  const heightPercent = Math.min(100, Math.max(10, (hourData.minutes / 60) * 100));
                  return (
                    <div key={hourData.hour} className="flex-1 flex flex-col items-center gap-1.5 group">
                      <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-t-sm h-20 flex items-end">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className="w-full bg-emerald-500 dark:bg-emerald-600 rounded-t-sm transition-all group-hover:bg-emerald-400"
                        />
                      </div>
                      <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                        {hourData.hour}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* App Timers Management */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Hourglass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    App Timers (Usage Limits)
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    When the daily timer runs out, the app is paused and notifications are hidden for the rest of the day.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {apps.map((app) => {
                const isTimerSet = (app.dailyTimerMinutes || 0) > 0;
                const isOverLimit = isTimerSet && app.foregroundMinutes >= (app.dailyTimerMinutes || 0);

                return (
                  <div
                    key={app.id}
                    className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-7 h-7 rounded-md flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: app.iconBg }}
                      >
                        {app.name.charAt(0)}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                          {app.name}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                          Used: {formatHoursMinutes(app.foregroundMinutes)}
                          {isTimerSet && ` / Limit: ${formatHoursMinutes(app.dailyTimerMinutes || 0)}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isOverLimit ? (
                        <div className="flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                          <Lock className="w-3.5 h-3.5" />
                          <span>App Paused</span>
                        </div>
                      ) : null}

                      <select
                        value={app.dailyTimerMinutes || 0}
                        onChange={(e) => updateAppTimer(app.id, parseInt(e.target.value))}
                        aria-label={`Timer for ${app.name}`}
                        className="px-2 py-1 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md text-neutral-800 dark:text-neutral-200 focus:outline-hidden"
                      >
                        <option value={0}>No timer</option>
                        <option value={15}>15 mins</option>
                        <option value={30}>30 mins</option>
                        <option value={45}>45 mins</option>
                        <option value={60}>1 hour</option>
                        <option value={90}>1 hr 30 min</option>
                        <option value={120}>2 hours</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col (5): Bedtime Mode & Focus Mode Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* Focus Mode Panel */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Focus Mode
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Pause distracting apps and silence their notifications when you need to concentrate.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between py-2 border-y border-neutral-100 dark:border-neutral-800/80">
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Focus Mode Status
                </span>
                <button
                  onClick={() =>
                    updateWellbeing((prev) => ({
                      ...prev,
                      focusModeActive: !prev.focusModeActive,
                    }))
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    wellbeing.focusModeActive
                      ? 'bg-amber-600 text-white hover:bg-amber-700'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                  }`}
                >
                  {wellbeing.focusModeActive ? 'Turn Off Now' : 'Turn On Now'}
                </button>
              </div>

              {/* Distracting Apps Checklist */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Distracting Apps to Pause:
                </div>
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {apps.map((app) => {
                    const isSelected = wellbeing.focusModeDistractingAppIds.includes(app.id);
                    return (
                      <label
                        key={app.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer text-xs transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              updateWellbeing((prev) => {
                                const newIds = isSelected
                                  ? prev.focusModeDistractingAppIds.filter((id) => id !== app.id)
                                  : [...prev.focusModeDistractingAppIds, app.id];
                                return { ...prev, focusModeDistractingAppIds: newIds };
                              });
                            }}
                            className="rounded border-neutral-300 text-amber-600 focus:ring-amber-500"
                          />
                          <span className="text-neutral-900 dark:text-neutral-100 font-medium">
                            {app.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-neutral-400 font-mono">
                          {formatHoursMinutes(app.foregroundMinutes)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Take a Break Quick Button */}
              {wellbeing.focusModeActive && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 rounded-lg space-y-2">
                  <div className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Need a brief pause?
                  </div>
                  <div className="flex items-center gap-2">
                    {[5, 15, 30].map((mins) => (
                      <button
                        key={mins}
                        onClick={() => alert(`Temporary break granted for ${mins} minutes. Focus Mode will resume automatically.`)}
                        className="px-2.5 py-1 text-xs font-medium bg-white dark:bg-neutral-900 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 rounded-md hover:bg-amber-100 transition-colors"
                      >
                        Take {mins}m break
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bedtime Mode Panel */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <Moon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Bedtime Mode
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Silence calls, dim lighting, and convert screen to grayscale during sleep hours.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={wellbeing.bedtimeModeActive}
                aria-label="Bedtime Mode switch"
                onClick={() =>
                  updateWellbeing((prev) => ({
                    ...prev,
                    bedtimeModeActive: !prev.bedtimeModeActive,
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                  wellbeing.bedtimeModeActive ? 'bg-violet-600' : 'bg-neutral-200 dark:bg-neutral-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                    wellbeing.bedtimeModeActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-3 pt-2 text-xs">
              <div className="flex items-center justify-between py-2 border-t border-neutral-100 dark:border-neutral-800/80">
                <span className="text-neutral-600 dark:text-neutral-400 font-medium">Daily Schedule</span>
                <div className="flex items-center gap-1.5 font-mono text-neutral-900 dark:text-neutral-100">
                  <input
                    type="time"
                    value={wellbeing.bedtimeScheduleStart}
                    onChange={(e) => updateWellbeing((prev) => ({ ...prev, bedtimeScheduleStart: e.target.value }))}
                    aria-label="Bedtime Schedule Start Time"
                    className="bg-neutral-100 dark:bg-neutral-800 border-none rounded px-2 py-0.5 text-xs"
                  />
                  <span>to</span>
                  <input
                    type="time"
                    value={wellbeing.bedtimeScheduleEnd}
                    onChange={(e) => updateWellbeing((prev) => ({ ...prev, bedtimeScheduleEnd: e.target.value }))}
                    aria-label="Bedtime Schedule End Time"
                    className="bg-neutral-100 dark:bg-neutral-800 border-none rounded px-2 py-0.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">Grayscale during bedtime</div>
                  <div className="text-[11px] text-neutral-500">Removes colorful app cues to discourage late-night scrolling</div>
                </div>
                <input
                  type="checkbox"
                  checked={wellbeing.bedtimeGrayscale}
                  onChange={(e) => updateWellbeing((prev) => ({ ...prev, bedtimeGrayscale: e.target.checked }))}
                  aria-label="Grayscale during bedtime"
                  className="rounded border-neutral-300 text-violet-600"
                />
              </div>

              <div className="flex items-center justify-between py-1 border-t border-neutral-100 dark:border-neutral-800/80">
                <div>
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">Do Not Disturb for Bedtime</div>
                  <div className="text-[11px] text-neutral-500">Mutes notifications and ringtones except starred contacts</div>
                </div>
                <input
                  type="checkbox"
                  checked={wellbeing.bedtimeDND}
                  onChange={(e) => updateWellbeing((prev) => ({ ...prev, bedtimeDND: e.target.checked }))}
                  aria-label="Do Not Disturb for Bedtime"
                  className="rounded border-neutral-300 text-violet-600"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
