import { useRef, useState } from 'react';
import { Download, FileLock2, Loader2, Upload } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { encryptFile, decryptFile, ALGO_PBE } from '@/lib/crypto';

type Mode = 'encrypt' | 'decrypt';

export default function FileTool() {
  const { addActivity, pushToast } = useApp();
  const [mode, setMode] = useState<Mode>('encrypt');
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    setError('');
    if (!file) {
      setError('Choose a file first.');
      return;
    }
    if (password.length < 8) {
      setError('Use a password of at least 8 characters — there is no recovery option.');
      return;
    }
    setBusy(true);
    try {
      const processed =
        mode === 'encrypt' ? await encryptFile(file, password) : await decryptFile(file, password);
      setResult(processed);
      await addActivity({
        activity_type: mode === 'encrypt' ? 'file_encrypt' : 'file_decrypt',
        algorithm: ALGO_PBE,
        detail: `${mode === 'encrypt' ? 'Encrypted' : 'Decrypted'} file "${processed.name}"`,
        bytes_processed: file.size,
      });
      pushToast({ kind: 'success', message: 'File ready to download.' });
    } catch {
      setError('Decryption failed — wrong password or corrupted file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">File Shield</h1>
        <p className="mt-1 text-sm text-slate-400">
          Files are read and encrypted in your browser. They are never uploaded anywhere.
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
              setResult(null);
              setError('');
              setFile(null);
            }}
            className={`rounded-lg py-2 text-sm font-medium capitalize transition-colors ${
              mode === tab
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab} file
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-700 px-6 py-10 text-center transition-colors hover:border-cyan-500/50 hover:bg-cyan-500/5"
        >
          <FileLock2 className="h-8 w-8 text-cyan-400" />
          {file ? (
            <>
              <span className="max-w-full truncate text-sm font-medium text-slate-100">{file.name}</span>
              <span className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB — click to change</span>
            </>
          ) : (
            <>
              <span className="text-sm font-medium text-slate-200">
                {mode === 'encrypt' ? 'Choose a file to encrypt' : 'Choose a .cshield file to decrypt'}
              </span>
              <span className="text-xs text-slate-500">or drop it here — processed locally</span>
            </>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setResult(null);
            setError('');
          }}
        />

        <label htmlFor="file-password" className="mb-1.5 mt-4 block text-sm font-medium text-slate-200">
          Password
        </label>
        <input
          id="file-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 focus:border-cyan-500/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
          placeholder="At least 8 characters"
          autoComplete="new-password"
        />

        <button
          type="button"
          disabled={busy || !file || password.length === 0}
          onClick={handleSubmit}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {mode === 'encrypt' ? 'Encrypt file' : 'Decrypt file'}
        </button>
      </div>

      {result && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-5 backdrop-blur">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-emerald-300">Ready</h2>
            <p className="mt-0.5 truncate text-sm text-slate-200">{result.name}</p>
          </div>
          <a
            href={URL.createObjectURL(result.blob)}
            download={result.name}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 transition-colors hover:bg-emerald-400"
          >
            <Download className="h-4 w-4" /> Download
          </a>
        </div>
      )}
    </div>
  );
}
