/*
# Create crypto_activities table (multi-user, owner-scoped activity log)

1. New Tables
- `crypto_activities`
  - `id` (uuid, primary key, default gen_random_uuid())
  - `user_id` (uuid, not null, default auth.uid(), references auth.users(id) ON DELETE CASCADE)
  - `activity_type` (text, not null) — e.g. message_encrypt, message_decrypt, pbe_encrypt, pbe_decrypt, file_encrypt, file_decrypt, key_generate, tool_used
  - `algorithm` (text, not null) — e.g. AES-256-GCM, PBKDF2 + AES-256-GCM, SHA-256
  - `detail` (text, not null) — human-readable, NON-SENSITIVE operation metadata only (never plaintext, ciphertext, passwords, keys, salts, or IVs)
  - `bytes_processed` (bigint, not null, default 0)
  - `created_at` (timestamptz, default now())

2. Security
- Enable Row Level Security on `crypto_activities`.
- Grant SELECT and INSERT to `authenticated` only (no anon access, no UPDATE, no DELETE, no service_role needs).
- SELECT policy: authenticated users can read only rows where auth.uid() = user_id.
- INSERT policy: authenticated users can insert only rows where auth.uid() = user_id (satisfied automatically via the column default when the client omits user_id).
- No UPDATE or DELETE policies exist, so client-side updates and deletes are impossible.

3. Performance
- Index on (user_id, created_at DESC) to support the dashboard query: latest 500 activities per user ordered newest first.

4. Important Notes
- The application NEVER stores cryptographic material in this table. Only operation metadata (type, algorithm name, short human-readable detail) and byte counts are persisted.
- Column-restricted INSERT is not needed because every column is legitimate app-written metadata; ownership is enforced by RLS and the auth.uid() default.
*/

CREATE TABLE IF NOT EXISTS crypto_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  algorithm text NOT NULL,
  detail text NOT NULL,
  bytes_processed bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE crypto_activities ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON crypto_activities TO authenticated;

DROP POLICY IF EXISTS "select_own_crypto_activities" ON crypto_activities;
CREATE POLICY "select_own_crypto_activities"
ON crypto_activities FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_crypto_activities" ON crypto_activities;
CREATE POLICY "insert_own_crypto_activities"
ON crypto_activities FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS crypto_activities_user_created_idx
ON crypto_activities (user_id, created_at DESC);
