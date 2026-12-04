import { useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Loader2 } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { encryptMessage, decryptMessage, ALGO_MESSAGE } from '@/lib/crypto';

type Mode = 'encrypt' | 'decrypt';

export default function MessageTool() {
  const { addActivity } = useApp();
  const [mode, setMode] = useState<Mode>('encrypt');
  const [text, setText] = useState('');
  const [key, setKey] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleEncrypt = async () => {
    setError('');
    setBusy(true);
    try {
      const { payload, keyBase64 } = await encryptMessage(text);
      setOutput(payload);
      setKey(keyBase64);
      await addActivity({
        activity_type: 'message_encrypt',
        algorithm: ALGO_MESSAGE,
        detail: 'Encrypted a text message',
        bytes_processed: text.length,
      });
    } catch {
      setError('Encryption failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleDecrypt = async () => {
    setError('');
    if (!key.trim()) {
      setError('Paste the key you received with the message.');
      return;
    }
    setBusy(true);
    try {
      const plaintext = await decryptMessage(text.trim(), key.trim());
      setOutput(plaintext);
      await addActivity({
        activity_type: 'message_decrypt',
        algorithm: ALGO_MESSAGE,
        detail: 'Decrypted a text message',
        bytes_processed: text.length,
      });
    } catch {
      setError('Decryption failed — the message or key may be invalid or corrupted.');
    } finally {
      setBusy(false);
    }
  };

  const disabled = busy || text.trim().length === 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">Message Vault</h1>
        <p className="mt-1 text-sm text-slate-400">
          AES-256-GCM encryption, entirely in your browser. Encrypting produces a key — share it
          only over a channel you trust.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-slate-950/60 p-1">
        {(['encrypt', 'decrypt'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={mode === tab}
            onClick={() => {
              setMode(tab);
              setOutput('');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium capitalize transition-colors ${
              mode === tab
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab === 'encrypt' ? (
              <ArrowUpFromLine className="h-4 w-4" />
            ) : (
              <ArrowDownToLine className="h-4 w-4" />
            )}
            {tab}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur">
        <label htmlFor="message-input" className="mb-1.5 block text-sm font-medium text-slate-200">
          {mode === 'encrypt' ? 'Message to encrypt' : 'Encrypted message (base64)'}
        </label>
        <textarea
          id="message-input"
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
          placeholder={mode === 'encrypt' ? 'Type your secret message…' : 'Paste encrypted payload…'}
        />

        {mode === 'decrypt' && (
          <>
            <label htmlFor="message-key" className="mb-1.5 mt-4 block text-sm font-medium text-slate-200">
              Decryption key
            </label>
            <input
              id="message-key"
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3.5 py-2.5 font-mono text-xs text-slate-100 focus:border-cyan-500/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
              placeholder="Paste the base64 key…"
            />
          </>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={mode === 'encrypt' ? handleEncrypt : handleDecrypt}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === 'encrypt' ? 'Encrypt message' : 'Decrypt message'}
        </button>
      </div>

      {output && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-5 backdrop-blur">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-emerald-300">Result</h2>
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(output)}
              className="rounded-md px-2 py-1 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/10"
            >
              Copy
            </button>
          </div>
          {mode === 'encrypt' && (
            <div className="mb-3 rounded-lg border border-white/10 bg-slate-950/60 p-3">
              <p className="mb-1 text-xs font-medium text-slate-400">Key (keep this!)</p>
              <p className="break-all font-mono text-xs text-cyan-300">{key}</p>
            </div>
          )}
          <p className="break-all whitespace-pre-wrap font-mono text-xs text-slate-100">{output}</p>
        </div>
      )}
    </div>
  );
}
