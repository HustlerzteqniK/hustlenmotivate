import React, { useState } from 'react';
import { 
  Eye, 
  Volume2, 
  Pointer, 
  Sliders, 
  Check, 
  Sparkles, 
  RotateCcw,
  VolumeX,
  AudioWaveform,
  Smartphone
} from 'lucide-react';
import { AccessibilitySettings, ColorCorrectionMode, TouchHoldDelay } from '../types/device';

interface AccessibilityViewProps {
  settings: AccessibilitySettings;
  updateSettings: (updater: (prev: AccessibilitySettings) => AccessibilitySettings) => void;
  resetDefaults: () => void;
}

export const AccessibilityView: React.FC<AccessibilityViewProps> = ({
  settings,
  updateSettings,
  resetDefaults,
}) => {
  const [talkbackLog, setTalkbackLog] = useState<string>('TalkBack ready. Tap any element to hear announcement.');
  const [touchHoldActive, setTouchHoldActive] = useState<boolean>(false);
  const [touchHoldSuccess, setTouchHoldSuccess] = useState<boolean>(false);
  const [touchTimer, setTouchTimer] = useState<number | null>(null);

  const speakAnnouncement = (text: string) => {
    setTalkbackLog(text);
    if (settings.talkBackEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = settings.talkBackSpeechRate;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const getColorFilterStyle = (mode: ColorCorrectionMode, inverted: boolean) => {
    let filter = '';
    if (inverted) filter += 'invert(1) hue-rotate(180deg) ';
    switch (mode) {
      case 'grayscale':
        filter += 'grayscale(100%)';
        break;
      case 'deuteranomaly':
        // Simulated green-blind filter matrix
        filter += 'sepia(30%) saturate(140%) hue-rotate(20deg)';
        break;
      case 'protanomaly':
        // Simulated red-blind filter
        filter += 'sepia(40%) saturate(120%) hue-rotate(-20deg)';
        break;
      case 'tritanomaly':
        // Simulated blue-blind filter
        filter += 'sepia(25%) saturate(180%) hue-rotate(180deg)';
        break;
      default:
        break;
    }
    return filter.trim() || undefined;
  };

  const getHoldDelayDuration = (delay: TouchHoldDelay) => {
    switch (delay) {
      case 'short': return 500;
      case 'medium': return 1000;
      case 'long': return 1500;
    }
  };

  const handleTouchDown = () => {
    setTouchHoldActive(true);
    setTouchHoldSuccess(false);
    const duration = getHoldDelayDuration(settings.touchHoldDelay);
    const timer = window.setTimeout(() => {
      setTouchHoldSuccess(true);
      speakAnnouncement(`Touch and hold triggered after ${duration}ms!`);
    }, duration);
    setTouchTimer(timer);
  };

  const handleTouchUp = () => {
    if (touchTimer) {
      clearTimeout(touchTimer);
      setTouchTimer(null);
    }
    setTouchHoldActive(false);
  };

  return (
    <div className="space-y-6">
      {/* Title & Description Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Android Accessibility Suite
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Configure assistive services, visual adaptations, auditory feedback, and interaction timing.
          </p>
        </div>
        <button
          onClick={resetDefaults}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors whitespace-nowrap self-start md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to Android Defaults</span>
        </button>
      </div>

      {/* Main Grid: Settings on Left, Live Interactive Phone Sandbox on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Grouped Settings Accordions / Cards */}
        <div className="lg:col-span-7 space-y-5">
          
          {/* Section 1: Screen Reader (TalkBack) */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    TalkBack Screen Reader
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Provides spoken feedback so you can use your device without looking at the screen.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.talkBackEnabled}
                aria-label="TalkBack Screen Reader switch"
                onClick={() => {
                  const nextState = !settings.talkBackEnabled;
                  updateSettings((prev) => ({ ...prev, talkBackEnabled: nextState }));
                  speakAnnouncement(nextState ? 'TalkBack on. Spoken feedback activated.' : 'TalkBack turned off.');
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  settings.talkBackEnabled ? 'bg-emerald-600' : 'bg-neutral-200 dark:bg-neutral-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                    settings.talkBackEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {settings.talkBackEnabled && (
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800/80 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400 font-medium">Speech Rate</span>
                  <span className="font-mono text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {settings.talkBackSpeechRate.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={settings.talkBackSpeechRate}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      talkBackSpeechRate: parseFloat(e.target.value),
                    }))
                  }
                  aria-label="Speech Rate"
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-900/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <AudioWaveform className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>TalkBack audio synthesizer active. Tap preview items to hear speech.</span>
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Display & Text */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Display Size and Text
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Control font scaling, high contrast rendering, and text weight.
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              {/* Font Scale Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400 font-medium">Font Size Scaling</span>
                  <span className="font-mono text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {Math.round(settings.fontScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.85"
                  max="1.35"
                  step="0.05"
                  value={settings.fontScale}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      fontScale: parseFloat(e.target.value),
                    }))
                  }
                  aria-label="Font Size Scaling"
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-neutral-400 dark:text-neutral-500 font-mono">
                  <span>85% (Small)</span>
                  <span>100% (Default)</span>
                  <span>135% (Largest)</span>
                </div>
              </div>

              {/* Bold Text Toggle */}
              <div className="flex items-center justify-between py-2 border-t border-neutral-100 dark:border-neutral-800/80">
                <div>
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Bold Text</div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Increases font weight for easier reading</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.boldText}
                  aria-label="Bold Text switch"
                  onClick={() => updateSettings((prev) => ({ ...prev, boldText: !prev.boldText }))}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                    settings.boldText ? 'bg-blue-600' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      settings.boldText ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* High Contrast Text Toggle */}
              <div className="flex items-center justify-between py-2 border-t border-neutral-100 dark:border-neutral-800/80">
                <div>
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">High Contrast Text</div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Fixes text color to black or white with contrast boundaries</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.highContrastText}
                  aria-label="High Contrast Text switch"
                  onClick={() => updateSettings((prev) => ({ ...prev, highContrastText: !prev.highContrastText }))}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                    settings.highContrastText ? 'bg-blue-600' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      settings.highContrastText ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Remove Animations Toggle */}
              <div className="flex items-center justify-between py-2 border-t border-neutral-100 dark:border-neutral-800/80">
                <div>
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Remove Animations</div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Prevents motion transitions for users sensitive to motion</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.removeAnimations}
                  aria-label="Remove Animations switch"
                  onClick={() => updateSettings((prev) => ({ ...prev, removeAnimations: !prev.removeAnimations }))}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                    settings.removeAnimations ? 'bg-blue-600' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      settings.removeAnimations ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Section 3: Color Correction & Inversion */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Color Correction & Inversion
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Adjust color balance for color vision deficiency or night reading.
                </p>
              </div>
            </div>

            {/* Correction Modes Segmented Buttons */}
            <div className="space-y-2 pt-1">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Color Correction Mode
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'off', label: 'Off (Standard)' },
                  { id: 'deuteranomaly', label: 'Deuteranomaly (Red-Green)' },
                  { id: 'protanomaly', label: 'Protanomaly (Red-Green)' },
                  { id: 'tritanomaly', label: 'Tritanomaly (Blue-Yellow)' },
                  { id: 'grayscale', label: 'Grayscale (Monochrome)' },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => updateSettings((prev) => ({ ...prev, colorCorrection: mode.id as ColorCorrectionMode }))}
                    className={`px-3 py-2 text-xs font-medium rounded-lg text-left transition-all border ${
                      settings.colorCorrection === mode.id
                        ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 text-purple-900 dark:text-purple-200 font-semibold'
                        : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="truncate">{mode.label}</span>
                      {settings.colorCorrection === mode.id && <Check className="w-3.5 h-3.5 text-purple-600 shrink-0 ml-1" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Invert Colors Toggle */}
            <div className="flex items-center justify-between py-2 border-t border-neutral-100 dark:border-neutral-800/80">
              <div>
                <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Color Inversion</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Inverts colors on display (useful with high contrast)</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.colorInversion}
                aria-label="Color Inversion switch"
                onClick={() => updateSettings((prev) => ({ ...prev, colorInversion: !prev.colorInversion }))}
                className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                  settings.colorInversion ? 'bg-purple-600' : 'bg-neutral-200 dark:bg-neutral-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                    settings.colorInversion ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Section 4: Interaction Controls & Timing */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Pointer className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Interaction Controls & Touch Timing
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Fine-tune hold delay, action timeouts, and haptic response.
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-1">
              <div>
                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400 block mb-2">
                  Touch & Hold Delay
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'short', label: 'Short (0.5s)' },
                    { id: 'medium', label: 'Medium (1.0s)' },
                    { id: 'long', label: 'Long (1.5s)' },
                  ].map((delay) => (
                    <button
                      key={delay.id}
                      onClick={() => updateSettings((prev) => ({ ...prev, touchHoldDelay: delay.id as TouchHoldDelay }))}
                      className={`px-3 py-2 text-xs font-medium rounded-lg text-center transition-all border ${
                        settings.touchHoldDelay === delay.id
                          ? 'border-amber-600 bg-amber-50/50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 font-semibold'
                          : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      {delay.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time to Take Action */}
              <div>
                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400 block mb-2">
                  Time to Take Action (Accessibility Timeout)
                </label>
                <select
                  value={settings.timeToActionSeconds}
                  onChange={(e) => updateSettings((prev) => ({ ...prev, timeToActionSeconds: parseInt(e.target.value) }))}
                  aria-label="Time to Take Action (Accessibility Timeout)"
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:border-amber-500"
                >
                  <option value={0}>Default (Standard Android dismiss)</option>
                  <option value={10}>10 seconds</option>
                  <option value={30}>30 seconds</option>
                  <option value={60}>1 minute</option>
                  <option value={120}>2 minutes</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 5: Audio & Captions */}
          <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <AudioWaveform className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Audio & Hearing Adaptations
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Mono channel routing, audio panning balance, and Live Caption.
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between py-1">
                <div>
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Mono Audio</div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Combines stereo channels into both speakers/earbuds</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.monoAudio}
                  aria-label="Mono Audio switch"
                  onClick={() => updateSettings((prev) => ({ ...prev, monoAudio: !prev.monoAudio }))}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                    settings.monoAudio ? 'bg-teal-600' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      settings.monoAudio ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400 font-medium">Left / Right Audio Balance</span>
                  <span className="font-mono text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {settings.audioBalance === 0 ? 'Center' : settings.audioBalance < 0 ? `L ${Math.abs(settings.audioBalance)}%` : `R ${settings.audioBalance}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  step="5"
                  value={settings.audioBalance}
                  onChange={(e) => updateSettings((prev) => ({ ...prev, audioBalance: parseInt(e.target.value) }))}
                  aria-label="Left / Right Audio Balance"
                  className="w-full accent-teal-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between py-1 border-t border-neutral-100 dark:border-neutral-800/80">
                <div>
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Live Caption</div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Automatically creates speech captions for media on device</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.liveCaption}
                  aria-label="Live Caption switch"
                  onClick={() => updateSettings((prev) => ({ ...prev, liveCaption: !prev.liveCaption }))}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                    settings.liveCaption ? 'bg-teal-600' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      settings.liveCaption ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Device Frame / Accessibility Tester */}
        <div className="lg:col-span-5 sticky top-20">
          <div className="p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                  Live System Sandbox
                </h3>
              </div>
              <span className="text-[11px] text-neutral-400 dark:text-neutral-500 font-mono">
                Real-time Rendering
              </span>
            </div>

            {/* Simulated Phone Screen with Active Filters */}
            <div 
              style={{
                filter: getColorFilterStyle(settings.colorCorrection, settings.colorInversion),
                fontSize: `${settings.fontScale * 100}%`,
              }}
              className={`rounded-2xl border-4 border-neutral-800 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-950 overflow-hidden shadow-inner p-4 space-y-4 transition-all duration-300 ${
                settings.boldText ? 'font-bold' : ''
              } ${settings.highContrastText ? 'outline-2 outline-neutral-900 dark:outline-white text-black dark:text-white' : ''}`}
            >
              {/* Phone Status Bar */}
              <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400 pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <span>09:41 AM</span>
                <div className="flex items-center gap-1.5">
                  {settings.talkBackEnabled && <Volume2 className="w-3.5 h-3.5 text-emerald-500" />}
                  <span>5G</span>
                  <span>78%</span>
                </div>
              </div>

              {/* TalkBack Speech Bubble (Visualizes audio feedback) */}
              <div className="p-2.5 rounded-lg bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs shadow-md">
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 dark:text-emerald-700 font-bold uppercase tracking-wider mb-1">
                  <Volume2 className="w-3 h-3" />
                  <span>TalkBack Announcement</span>
                </div>
                <div className="font-mono text-[11px] leading-tight">
                  "{talkbackLog}"
                </div>
              </div>

              {/* Sample Interactive UI Cards inside phone */}
              <div className="space-y-3">
                <div 
                  onClick={() => speakAnnouncement('Notification: 3 new messages from Work Team. Tap to open.')}
                  className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xs cursor-pointer hover:border-emerald-500 transition-colors"
                >
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    Incoming Message
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    "Meeting scheduled for 2:00 PM in Conference Room A."
                  </div>
                </div>

                {/* Touch & Hold Interactive Pad */}
                <div className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      Touch & Hold Calibration
                    </span>
                    <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                      {settings.touchHoldDelay.toUpperCase()} ({getHoldDelayDuration(settings.touchHoldDelay)}ms)
                    </span>
                  </div>

                  <button
                    onMouseDown={handleTouchDown}
                    onMouseUp={handleTouchUp}
                    onTouchStart={handleTouchDown}
                    onTouchEnd={handleTouchUp}
                    className={`w-full py-3 px-4 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 select-none ${
                      touchHoldSuccess
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : touchHoldActive
                        ? 'bg-amber-500 text-white animate-pulse'
                        : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-300 dark:hover:bg-neutral-700'
                    }`}
                  >
                    <Pointer className="w-4 h-4" />
                    <span>
                      {touchHoldSuccess
                        ? 'Triggered! (Action Recognized)'
                        : touchHoldActive
                        ? `Holding... (${getHoldDelayDuration(settings.touchHoldDelay)}ms)`
                        : 'Press & Hold to Test Delay'}
                    </span>
                  </button>
                </div>

                {/* Live Caption Mock Display */}
                {settings.liveCaption && (
                  <div className="p-2.5 rounded-lg bg-black/80 text-white text-[11px] font-sans border border-neutral-700 shadow-lg">
                    <div className="text-[9px] uppercase tracking-wider text-teal-400 font-bold mb-0.5">Live Caption</div>
                    "Automated real-time speech-to-text transcript playing..."
                  </div>
                )}
              </div>
            </div>

            {/* Diagnostics Summary */}
            <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-lg text-xs space-y-1.5 text-neutral-600 dark:text-neutral-400">
              <div className="flex justify-between">
                <span>Color Matrix:</span>
                <span className="font-mono text-neutral-900 dark:text-neutral-100 font-semibold capitalize">
                  {settings.colorCorrection}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Font Magnification:</span>
                <span className="font-mono text-neutral-900 dark:text-neutral-100 font-semibold">
                  {(settings.fontScale * 100).toFixed(0)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span>Inversion:</span>
                <span className="font-mono text-neutral-900 dark:text-neutral-100 font-semibold">
                  {settings.colorInversion ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
