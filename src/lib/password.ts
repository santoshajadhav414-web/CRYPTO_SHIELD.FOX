export interface PasswordStrength {
  /** 0–4 */
  score: number;
  label: 'Too short' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  isValid: boolean;
}

const LABELS: PasswordStrength['label'][] = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

export function passwordStrength(password: string): PasswordStrength {
  if (password.length < 8) return { score: 0, label: 'Too short', isValid: false };

  let score = 1;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;

  const clamped = Math.min(score, 4);
  return { score: clamped, label: LABELS[clamped], isValid: true };
}
