import React, { useState } from 'react';
import { 
  FileCheck, 
  Upload, 
  Copy, 
  Check, 
  ShieldCheck, 
  ShieldAlert, 
  Hash, 
  RefreshCw,
  FolderArchive,
  BookmarkPlus,
  Trash2,
  Cloud
} from 'lucide-react';
import { HashVerificationRecord } from '../services/firestoreService';

interface SampleFile {
  name: string;
  size: string;
  type: string;
  sha256: string;
  sha1: string;
}

const SAMPLE_FILES: SampleFile[] = [
  {
    name: 'android-home-server-v1.2.0.apk',
    size: '14.2 MB',
    type: 'application/vnd.android.package-archive',
    sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    sha1: '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12',
  },
  {
    name: 'kernel-dtb-unisoc-t606.img',
    size: '8.4 MB',
    type: 'application/octet-stream',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    sha1: 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
  },
  {
    name: 'lightweight-node-arm64.tar.gz',
    size: '22.8 MB',
    type: 'application/gzip',
    sha256: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
    sha1: '7110eda4d09e062aa5e4a390b0a572ac0d2c0220',
  },
];

interface HashVerifierCardProps {
  isSignedIn?: boolean;
  savedVerifications?: HashVerificationRecord[];
  onSaveVerification?: (record: Omit<HashVerificationRecord, 'id' | 'createdAtLabel'>) => Promise<void>;
  onDeleteVerification?: (id: string) => Promise<void>;
  onRequestSignIn?: () => void;
}

export const HashVerifierCard: React.FC<HashVerifierCardProps> = ({
  isSignedIn = false,
  savedVerifications = [],
  onSaveVerification,
  onDeleteVerification,
  onRequestSignIn,
}) => {
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<'SHA-256' | 'SHA-1' | 'SHA-512'>('SHA-256');
  const [fileName, setFileName] = useState<string>(SAMPLE_FILES[0].name);
  const [fileSize, setFileSize] = useState<string>(SAMPLE_FILES[0].size);
  const [computedHash, setComputedHash] = useState<string>(SAMPLE_FILES[0].sha256);
  const [expectedHash, setExpectedHash] = useState<string>('');
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  const computeFileHash = async (file: File, algo: 'SHA-256' | 'SHA-1' | 'SHA-512') => {
    setIsCalculating(true);
    setFileName(file.name);
    setFileSize(`${(file.size / (1024 * 1024)).toFixed(2)} MB`);

    try {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest(algo, buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      setComputedHash(hashHex);
    } catch (err) {
      console.error('Cryptographic hash calculation failed:', err);
      setComputedHash('Error calculating cryptographic digest');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      computeFileHash(e.target.files[0], selectedAlgorithm);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      computeFileHash(e.dataTransfer.files[0], selectedAlgorithm);
    }
  };

  const handleSelectSample = (sample: SampleFile) => {
    setFileName(sample.name);
    setFileSize(sample.size);
    if (selectedAlgorithm === 'SHA-256') {
      setComputedHash(sample.sha256);
    } else if (selectedAlgorithm === 'SHA-1') {
      setComputedHash(sample.sha1);
    } else {
      setComputedHash(`${sample.sha256}${sample.sha256}`);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(computedHash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isComparing = expectedHash.trim().length > 0;
  const isMatch = isComparing && expectedHash.trim().toLowerCase() === computedHash.toLowerCase();

  const handleSaveToCloud = async () => {
    if (!isSignedIn) {
      onRequestSignIn?.();
      return;
    }
    if (!onSaveVerification || isCalculating || computedHash.startsWith('Error')) return;

    setIsSaving(true);
    try {
      await onSaveVerification({
        fileName,
        fileSize,
        algorithm: selectedAlgorithm,
        computedHash,
        expectedHash: expectedHash.trim(),
        verifiedMatch: isMatch,
      });
      setSaveFeedback('Saved to cloud verification log');
      setTimeout(() => setSaveFeedback(null), 2500);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Cryptographic Hash & APK Integrity Verifier
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Calculate and verify SHA-256 checksums to authenticate APKs, binaries, and system archives.
            </p>
          </div>
        </div>

        {/* Algorithm Selector */}
        <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg text-xs self-start sm:self-auto">
          {(['SHA-256', 'SHA-1', 'SHA-512'] as const).map((algo) => (
            <button
              key={algo}
              onClick={() => {
                setSelectedAlgorithm(algo);
                const matchSample = SAMPLE_FILES.find((s) => s.name === fileName);
                if (matchSample) {
                  setComputedHash(
                    algo === 'SHA-256'
                      ? matchSample.sha256
                      : algo === 'SHA-1'
                      ? matchSample.sha1
                      : `${matchSample.sha256}${matchSample.sha256}`
                  );
                }
              }}
              className={`px-2.5 py-1 rounded-md font-mono text-[11px] font-medium transition-all ${
                selectedAlgorithm === algo
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {algo}
            </button>
          ))}
        </div>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all ${
          isDragOver
            ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
            : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-900/40'
        }`}
      >
        <input
          type="file"
          id="apk-hash-upload"
          onChange={handleFileUpload}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
          <Upload className="w-6 h-6 text-neutral-400" />
          <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
            Drop an APK, ZIP, or binary file here, or click to browse
          </div>
          <div className="text-[11px] text-neutral-500 font-mono">
            Processes 100% locally via browser Web Crypto API (no network upload)
          </div>
        </div>
      </div>

      {/* Preset Sample Quick Pickers */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">
          Or inspect repository package samples:
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_FILES.map((sample) => (
            <button
              key={sample.name}
              type="button"
              onClick={() => handleSelectSample(sample)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 border ${
                fileName === sample.name
                  ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-950 dark:text-emerald-200 font-semibold'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300'
              }`}
            >
              <FolderArchive className="w-3.5 h-3.5 text-neutral-400" />
              <span>{sample.name}</span>
              <span className="text-[10px] text-neutral-400">({sample.size})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Computed Hash Result Box */}
      <div className="p-4 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Hash className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              Computed {selectedAlgorithm} Digest
            </span>
            <span className="text-[11px] text-neutral-500 font-mono truncate">
              ({fileName} · {fileSize})
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSaveToCloud}
              disabled={isSaving || isCalculating}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              <BookmarkPlus className="w-3 h-3" />
              <span>{isSaving ? 'Saving...' : isSignedIn ? 'Save Record' : 'Sign in to Save'}</span>
            </button>
            <button
              type="button"
              onClick={copyToClipboard}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="p-2.5 bg-neutral-900 text-emerald-400 dark:bg-neutral-950 font-mono text-xs break-all rounded-lg select-all border border-neutral-800">
          {isCalculating ? (
            <div className="flex items-center gap-2 text-neutral-400">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Calculating cryptographic digest...</span>
            </div>
          ) : (
            computedHash
          )}
        </div>

        {saveFeedback && (
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
            <Cloud className="w-3.5 h-3.5" />
            <span>{saveFeedback}</span>
          </div>
        )}
      </div>

      {/* Expected Hash Comparison Box */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Compare with Expected Official Checksum:
          </label>
          {isComparing && (
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              {isMatch ? (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>MATCH: Integrity Verified</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <ShieldAlert className="w-4 h-4" />
                  <span>MISMATCH: Checksum does not match</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <input
            type="text"
            value={expectedHash}
            onChange={(e) => setExpectedHash(e.target.value)}
            placeholder="Paste expected SHA-256 hash from developer release / sha256sum file..."
            className={`w-full px-3 py-2 text-xs font-mono bg-white dark:bg-neutral-900 border rounded-lg placeholder-neutral-400 focus:outline-hidden transition-colors ${
              !isComparing
                ? 'border-neutral-200 dark:border-neutral-800 focus:border-emerald-500'
                : isMatch
                ? 'border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/20 text-emerald-950 dark:text-emerald-200'
                : 'border-rose-500 bg-rose-50/20 dark:bg-rose-950/20 text-rose-950 dark:text-rose-200'
            }`}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-neutral-400">
          <span>Linux CLI command: <code>sha256sum filename.apk</code></span>
          {isComparing && (
            <button
              onClick={() => setExpectedHash('')}
              className="text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 underline"
            >
              Clear comparison
            </button>
          )}
        </div>
      </div>

      {/* Saved Cloud Verification History */}
      {isSignedIn && (
        <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              <Cloud className="w-3.5 h-3.5 text-emerald-600" />
              <span>Saved Checksum Verification Log</span>
            </div>
            <span className="text-[11px] font-mono text-neutral-400">
              {savedVerifications.length} stored
            </span>
          </div>

          {savedVerifications.length === 0 ? (
            <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/30 text-xs text-neutral-500 text-center">
              No saved checksum records yet. Click "Save Record" above to archive a verification result.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
              {savedVerifications.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3 bg-white dark:bg-neutral-900 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        {rec.fileName}
                      </span>
                      <span className="text-[11px] font-mono text-neutral-400">
                        {rec.algorithm} · {rec.fileSize}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-neutral-500 truncate">
                      {rec.computedHash}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {rec.expectedHash ? (
                      <span
                        className={`text-[11px] font-semibold ${
                          rec.verifiedMatch
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {rec.verifiedMatch ? 'Verified Match' : 'Mismatch'}
                      </span>
                    ) : (
                      <span className="text-[11px] text-neutral-400">Recorded</span>
                    )}
                    {onDeleteVerification && (
                      <button
                        type="button"
                        onClick={() => onDeleteVerification(rec.id)}
                        aria-label={`Delete ${rec.fileName} verification record`}
                        className="p-1 text-neutral-400 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
