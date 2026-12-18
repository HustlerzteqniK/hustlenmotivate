import React from 'react';
import { X, BookOpen, Shield, Cpu, Battery, Server, Check } from 'lucide-react';

interface SystemGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SystemGuideModal: React.FC<SystemGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-2xl space-y-6 max-h-[85vh] overflow-y-auto my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                Android System Architecture & Operational Guide
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Official specifications of Process Lifecycles, AccessibilityServices, and Server operations.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Sections */}
        <div className="space-y-6 text-xs text-neutral-600 dark:text-neutral-300">
          
          {/* Section 1: Process Force Stop & Disable */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-neutral-900 dark:text-neutral-100 font-bold text-sm">
              <Shield className="w-4 h-4 text-rose-600" />
              <span>1. Application Lifecycle: Force Stop (`am force-stop`) vs Disable (`pm disable`)</span>
            </div>
            <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl space-y-2 leading-relaxed">
              <p>
                <strong>Force Stop:</strong> In Android, triggering Force Stop sends an OS-level signal via ActivityManagerService to immediately kill all Linux process IDs (PIDs) associated with the package. Furthermore, it sets the package's state flag to <code>FLAG_STOPPED</code>:
              </p>
              <ul className="list-disc list-inside space-y-1 text-neutral-500 dark:text-neutral-400 pl-1">
                <li>Cancels all pending <code>AlarmManager</code> timers and scheduled <code>JobScheduler</code> work.</li>
                <li>Dismisses all active status bar notifications posted by the app.</li>
                <li>Blocks the app from receiving any implicit broadcast intents (e.g., <code>BOOT_COMPLETED</code>, <code>CONNECTIVITY_CHANGE</code>) until the user explicitly opens the app again from the launcher.</li>
              </ul>
              <p className="pt-1">
                <strong>Disable / Enable:</strong> For pre-installed system apps, <code>pm disable-user</code> unregisters its components from the Android Package Manager Service (PMS). The APK remains on the read-only system partition (<code>/system/app</code>), but all launcher entries and background daemons are completely suppressed.
              </p>
            </div>
          </div>

          {/* Section 2: Accessibility Architecture */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-neutral-900 dark:text-neutral-100 font-bold text-sm">
              <Cpu className="w-4 h-4 text-emerald-600" />
              <span>2. Android Accessibility Framework (`AccessibilityService`)</span>
            </div>
            <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl space-y-2 leading-relaxed">
              <p>
                Android's accessibility engine operates through background services bound by the system. When enabled:
              </p>
              <ul className="list-disc list-inside space-y-1 text-neutral-500 dark:text-neutral-400 pl-1">
                <li><strong>TalkBack:</strong> Inspects the active window hierarchy, translates <code>AccessibilityNodeInfo</code> into synthesized speech, and listens for directional exploration gestures.</li>
                <li><strong>Color Correction & Matrix Filters:</strong> Configured via SurfaceFlinger shaders in the hardware composer, remapping color channels without altering the underlying RGB bitmap output of apps.</li>
                <li><strong>Touch & Hold Delays:</strong> Governed by the Android InputManager, dictating the duration in milliseconds required before an action converts from <code>ACTION_DOWN</code> to a Long Press callback.</li>
              </ul>
            </div>
          </div>

          {/* Section 3: Battery Optimization & Doze Mode */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-neutral-900 dark:text-neutral-100 font-bold text-sm">
              <Battery className="w-4 h-4 text-amber-500" />
              <span>3. Android Battery Optimization: Doze Mode & Standby Buckets</span>
            </div>
            <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl space-y-2 leading-relaxed">
              <p>
                Android manages battery drain through two coordinated mechanisms:
              </p>
              <ul className="list-disc list-inside space-y-1 text-neutral-500 dark:text-neutral-400 pl-1">
                <li><strong>Doze Mode:</strong> If a device is unplugged and stationary with screen off, the OS enters Doze, suspending network access and deferring jobs to periodic maintenance windows.</li>
                <li><strong>App Standby Buckets:</strong> Android 9+ places apps into <em>Active</em>, <em>Working Set</em>, <em>Frequent</em>, <em>Rare</em>, and <em>Restricted</em> buckets based on user engagement frequency.</li>
              </ul>
            </div>
          </div>

          {/* Section 4: Turning Android into a Home Server */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-neutral-900 dark:text-neutral-100 font-bold text-sm">
              <Server className="w-4 h-4 text-indigo-600" />
              <span>4. Android Headless Home Server Setup (Hisense Y82 Pro & ARM64)</span>
            </div>
            <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl space-y-2 leading-relaxed">
              <p>
                To run a reliable local server on an Android phone without unexpected shutdowns:
              </p>
              <ul className="list-disc list-inside space-y-1 text-neutral-500 dark:text-neutral-400 pl-1">
                <li><strong>Acquire WakeLock:</strong> Use <code>termux-wake-lock</code> or native Android foreground service notification with <code>PARTIAL_WAKE_LOCK</code> so the CPU does not sleep.</li>
                <li><strong>Disable Doze for Server App:</strong> Settings → Apps → Termux / Server App → Battery → <em>Unrestricted</em>.</li>
                <li><strong>Thermal Protection:</strong> Keep the device plugged into a standard 5V/1A or 5V/2A charger with battery protection limit enabled (capped at 80%) to prevent lithium-ion cell swelling.</li>
              </ul>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-4 border-t border-neutral-200 dark:border-neutral-800">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
          >
            Close Guide
          </button>
        </div>

      </div>
    </div>
  );
};
