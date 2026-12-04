import { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { encryptWithPassword, decryptWithPassword, ALGO_PBE } from '@/lib/crypto';
import { passwordStrength } from '@/lib/password';

type Mode = 'encrypt' | 'decrypt';

export default function PasswordTool() {
  const { addActivity } = useApp();
  const [mode, setMode] = useState<Mode>('encrypt');
  const [text, setText] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const strength = passwordStrength(password);

  const handleSubmit = async () => {
    setError('');
    if (mode === 'encrypt' && !strength.isValid) {
      setError('Use a password of at least 8 characters.');
      return;
    }
    if (text.trim().length === 0) {
      setError('Enter the text to process.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'encrypt') {
        const payload = await encryptWithPassword(text, password);
        setOutput(payload);
        await addActivity({
          activity_type: 'pbe_encrypt',
          algorithm: ALGO_PBE,
          detail: 'Encrypted text with a password',
          bytes_processed: text.length,
        });
      } else {
        const plaintext = await decryptWithPassword(text.trim(), password);
        setOutput(plaintext);
        await addActivity({
          activity_type: 'pbe_decrypt',
          algorithm: ALGO_PBE,
          detail: 'Decrypted text with a password',
          bytes_processed: text.length,
        });
      }
    } catch {
      setError('Decryption failed — wrong password or corrupted payload.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">Password Vault</h1>
        <p className="mt-1 text-sm text-slate-400">
          PBKDF2 (310,000 iterations) derives the key from your password locally. The password is
          never stored or transmitted.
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
            className={`rounded-lg py-2 text-sm font-medium capitalize transition-colors ${
              mode === tab
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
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
        <label htmlFor="pbe-input" className="mb-1.5 block text-sm font-medium text-slate-200">
          {mode === 'encrypt' ? 'Message to encrypt' : 'Encrypted message (base64)'}
        </label>
        <textarea
          id="pbe-input"
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
          placeholder={mode === 'encrypt' ? 'Type your secret message…' : 'Paste encrypted payload…'}
        />

        <div className="relative">
          <label htmlFor="pbe-password" className="mb-1.5 mt-4 block text-sm font-medium text-slate-200">
            Password
          </label>
          <input
            id="pbe-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3.5 py-2.5 pr-10 text-sm text-slate-100 focus:border-cyan-500/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
            placeholder="At least 8 characters"
          />
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-10 text-slate-400 transition-colors hover:text-slate-200"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {mode === 'encrypt' && password.length > 0 && (
          <div className="mt-2">
            <div className="flex gap-1" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full ${
                    i < strength.score
                      ? strength.score >= 3
                        ? 'bg-emerald-500'
                        : strength.score === 2
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
            <p className="mt-1 text-xs text-slate-400">Strength: {strength.label}</p>
          </div>
        )}

        <button
          type="button"
          disabled={busy || text.trim().length === 0 || password.length === 0}
          onClick={handleSubmit}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === 'encrypt' ? 'Encrypt with password' : 'Decrypt with password'}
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
          <p className="break-all whitespace-pre-wrap font-mono text-xs text-slate-100">{output}</p>
        </div>
      )}
    </div>
  );
}
