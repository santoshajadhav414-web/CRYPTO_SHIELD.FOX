import { useState } from 'react';
import { Check, Copy, Hash, Loader2 } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { sha256Hex, ALGO_HASH } from '@/lib/crypto';

export default function HashTool() {
  const { addActivity, pushToast } = useApp();
  const [text, setText] = useState('');
  const [digest, setDigest] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleHash = async () => {
    setBusy(true);
    setCopied(false);
    try {
      const hex = await sha256Hex(text);
      setDigest(hex);
      await addActivity({
        activity_type: 'hash_generate',
        algorithm: ALGO_HASH,
        detail: 'Generated a SHA-256 fingerprint',
        bytes_processed: new TextEncoder().encode(text).length,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(digest);
      setCopied(true);
      pushToast({ kind: 'success', message: 'Hash copied to clipboard.' });
    } catch {
      pushToast({ kind: 'error', message: 'Could not access the clipboard.' });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">SHA-256 Hash</h1>
        <p className="mt-1 text-sm text-slate-400">
          Create a one-way fingerprint of any text to verify integrity. Hashing happens locally.
        </p>
      </header>

      <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur">
        <label htmlFor="hash-input" className="mb-1.5 block text-sm font-medium text-slate-200">
          Text to hash
        </label>
        <textarea
          id="hash-input"
          rows={5}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setDigest('');
          }}
          className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
          placeholder="Type or paste any text…"
        />

        <button
          type="button"
          disabled={busy || text.length === 0}
          onClick={handleHash}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hash className="h-4 w-4" />}
          Generate hash
        </button>
      </div>

      {digest && (
        <div className="animate-fade-up rounded-2xl border border-cyan-500/30 bg-slate-900/70 p-5 backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-4">
            <h2 className="text-sm font-medium text-slate-200">SHA-256 digest</h2>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="break-all rounded-lg bg-slate-950/60 px-3.5 py-2.5 font-mono text-xs text-cyan-200">
            {digest}
          </p>
        </div>
      )}
    </div>
  );
}
