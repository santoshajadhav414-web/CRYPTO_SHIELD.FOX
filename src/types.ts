export type ActivityType =
  | 'message_encrypt'
  | 'message_decrypt'
  | 'pbe_encrypt'
  | 'pbe_decrypt'
  | 'file_encrypt'
  | 'file_decrypt'
  | 'key_generate'
  | 'hash_generate'
  | 'tool_used';

export interface ActivityInput {
  activity_type: ActivityType;
  algorithm: string;
  detail: string;
  bytes_processed: number;
}

export interface Activity extends ActivityInput {
  id: string;
  user_id: string | null;
  created_at: string;
  /** True when the record only exists in this browser's storage. */
  localOnly?: boolean;
}

export interface Stats {
  totalActivities: number;
  totalBytes: number;
  encryptCount: number;
  decryptCount: number;
}

export interface SessionUser {
  id: string;
  email: string;
}

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastInput {
  kind: ToastKind;
  message: string;
}

export interface Toast extends ToastInput {
  id: string;
}
