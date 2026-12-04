import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Database,
  FileKey2,
  FileLock2,
  FileWarning,
  Hash,
  KeyRound,
  Lock,
  MessageSquareLock,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '@/context/app-context';
import { isSupabaseConfigured } from '@/lib/supabase';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const tools = [
  {
    to: '/tools/message',
    icon: MessageSquareLock,
    title: 'Message Vault',
    description: 'Encrypt and decrypt text with AES-256-GCM using a fresh random key.',
  },
  {
    to: '/tools/password',
    icon: Lock,
    title: 'Password Vault',
    description: 'Password-based encryption: PBKDF2 derives the key, never transmitted.',
  },
  {
    to: '/tools/file',
    icon: FileLock2,
    title: 'File Shield',
    description: 'Encrypt files in your browser with a password before download.',
  },
  {
    to: '/tools/hash',
    icon: Hash,
    title: 'SHA-256 Hash',
    description: 'Generate integrity fingerprints for any text instantly.',
  },
  {
    to: '/tools/keygen',
    icon: KeyRound,
    title: 'Key Forge',
    description: 'Generate cryptographically secure AES-256 keys locally.',
  },
];

export default function Dashboard() {
  const { user, stats, activities, remoteStorage } = useApp();

  const statCards = [
    { label: 'Total activities', value: String(stats.totalActivities), icon: ShieldCheck },
    { label: 'Data processed', value: formatBytes(stats.totalBytes), icon: Database },
    { label: 'Encryptions', value: String(stats.encryptCount), icon: ArrowUpFromLine },
    { label: 'Decryptions', value: String(stats.decryptCount), icon: ArrowDownToLine },
  ];

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold text-white">
          {user ? `Welcome, ${user.email.split('@')[0]}` : 'Welcome to CryptoShield'}
        </h1>
        <p className="mt-2 text-slate-400">
          All cryptographic operations run locally in your browser — nothing sensitive is ever
          uploaded.
        </p>
        {!remoteStorage && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <FileWarning className="mt-0.5 h-4 w-4 shrink-0" />
            {isSupabaseConfigured
              ? 'You are signed out, so activity is kept only in this browser. Sign in to sync it to the cloud.'
              : 'Cloud sync is not configured on this deployment — activity is stored in this browser only.'}
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur transition-colors hover:border-cyan-500/30"
          >
            <Icon className="mb-3 h-5 w-5 text-cyan-400" />
            <p className="text-2xl font-bold text-white">{value}</p>
            <p className="mt-0.5 text-xs text-slate-400">{label}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-white">Security tools</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map(({ to, icon: Icon, title, description }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-2xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-cyan-500/40 hover:shadow-lg hover:shadow-cyan-500/10"
            >
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 transition-colors group-hover:bg-cyan-500/20">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-semibold text-white">{title}</h3>
              <p className="mt-1 text-sm text-slate-400">{description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-white">Recent activity</h2>
        {activities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">
            <FileKey2 className="mx-auto mb-3 h-8 w-8 text-slate-600" />
            No activity yet. Use one of the tools above to get started.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 backdrop-blur">
            <ul className="divide-y divide-white/5">
              {activities.slice(0, 20).map((activity) => (
                <li
                  key={activity.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-100">
                      {activity.detail}
                      {activity.localOnly && (
                        <span className="ml-2 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                          local only
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {activity.algorithm} · {formatBytes(Number(activity.bytes_processed))}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-slate-500" dateTime={activity.created_at}>
                    {new Date(activity.created_at).toLocaleString()}
                  </time>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
