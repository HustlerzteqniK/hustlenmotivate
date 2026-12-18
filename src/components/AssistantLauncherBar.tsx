import React, { useState } from 'react';
import { Mic, Search, Sparkles, Check, ArrowRight, CornerDownLeft, Volume2, X } from 'lucide-react';

interface AssistantLauncherBarProps {
  onExecuteCommand: (command: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const AssistantLauncherBar: React.FC<AssistantLauncherBarProps> = ({
  onExecuteCommand,
  isOpen,
  onClose,
}) => {
  const [inputVal, setInputVal] = useState<string>('');
  const [assistantResponse, setAssistantResponse] = useState<string | null>(null);

  if (!isOpen) return null;

  const quickPrompts = [
    { label: 'Open Settings', command: 'open_settings' },
    { label: 'Open Battery Usage', command: 'open_battery' },
    { label: 'Open Accessibility', command: 'open_accessibility' },
    { label: 'Open Digital Wellbeing', command: 'open_wellbeing' },
    { label: 'Fix Settings App Issues', command: 'fix_settings' },
  ];

  const handleRun = (cmd: string, displayLabel?: string) => {
    const label = displayLabel || cmd;
    setAssistantResponse(`Opening: "${label}"...`);

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(`Opening ${label}`);
      utterance.rate = 1.1;
      window.speechSynthesis.speak(utterance);
    }

    setTimeout(() => {
      onExecuteCommand(cmd);
      setAssistantResponse(null);
      onClose();
    }, 700);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    const lower = inputVal.toLowerCase();
    if (lower.includes('battery')) {
      handleRun('open_battery', 'Battery Usage');
    } else if (lower.includes('access')) {
      handleRun('open_accessibility', 'Accessibility');
    } else if (lower.includes('wellbeing') || lower.includes('screen time')) {
      handleRun('open_wellbeing', 'Digital Wellbeing');
    } else if (lower.includes('fix') || lower.includes('issue') || lower.includes('clear')) {
      handleRun('fix_settings', 'Settings Recovery');
    } else {
      handleRun('open_settings', 'Settings Application');
    }
    setInputVal('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-5 space-y-4 animate-in fade-in duration-150">
        
        {/* Assistant Header */}
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse delay-75" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse delay-150" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse delay-200" />
            </div>
            <span className="text-xs font-bold tracking-tight text-neutral-800 dark:text-neutral-200 ml-1.5">
              Google Assistant & System Intent Simulator
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <form onSubmit={handleSubmit} className="relative">
          <Mic className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            autoFocus
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder='Say or type a command (e.g. "Open Settings", "Fix Settings Issues")...'
            className="w-full pl-10 pr-12 py-2.5 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-hidden focus:border-blue-500 transition-colors"
          />
          <button
            type="submit"
            className="absolute right-2 top-2 p-1.5 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 rounded-lg text-xs"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Assistant Response Status */}
        {assistantResponse && (
          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 rounded-xl text-xs text-blue-900 dark:text-blue-300 flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-blue-600 animate-pulse shrink-0" />
            <span className="font-mono">{assistantResponse}</span>
          </div>
        )}

        {/* Quick Voice Intent Prompts */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">
            Standard System Voice Intents:
          </div>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((p) => (
              <button
                key={p.command}
                type="button"
                onClick={() => handleRun(p.command, p.label)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors flex items-center gap-1.5"
              >
                <span>"{p.label}"</span>
                <ArrowRight className="w-3 h-3 text-neutral-400" />
              </button>
            ))}
          </div>
        </div>

        <div className="text-[11px] text-neutral-400 dark:text-neutral-500 pt-1 border-t border-neutral-100 dark:border-neutral-800">
          Note: On physical Android devices, Google Assistant requires the device to be authenticated/unlocked before launching system settings.
        </div>

      </div>
    </div>
  );
};
