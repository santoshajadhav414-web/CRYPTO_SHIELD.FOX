import { useState } from 'react';
import { KeyRound, Loader2, RefreshCw } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { generateAesKey, exportKey, ALGO_MESSAGE } from '@/lib/crypto';

export default function KeyGenTool() {
  const { addActivity } = useApp();
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);

  const handleGenerate = async () => {
    setBusy(true);
    try {
      const aesKey = await generateAesKey();
      const exported = await exportKey(aesKey);
      setKey(exported);
      await addActivity({
        activity_type: 'key_generate',
        algorithm: ALGO_MESSAGE,
        detail: 'Generated a new AES-256 key',
        bytes_processed: 32,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">Key Forge</h1>
        <p className="mt-1 text-sm text-slate-400">
          Generate a cryptographically secure AES-256 key using your browser&apos;s random number
          generator. Keys are never transmitted.
        </p>
      </header>

      <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur">
        <button
          type="button"
          disabled={busy}
          onClick={handleGenerate}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : key ? (
            <RefreshCw className="h-4 w-4" />
          ) : (
            <KeyRound className="h-4 w-4" />
          )}
          {key ? 'Generate a new key' : 'Generate AES-256 key'}
        </button>
      </div>

      {key && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-5 backdrop-blur">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-emerald-300">
              Your key (base64) — store it somewhere safe
            </h2>
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(key)}
              className="rounded-md px-2 py-1 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/10"
            >
              Copy
            </button>
          </div>
          <p className="break-all font-mono text-xs text-slate-100">{key}</p>
        </div>
      )}
    </div>
  );
}
