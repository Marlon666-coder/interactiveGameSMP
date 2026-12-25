/** Aturan nama pemain. Sama dengan private.clean_username dan private.blocked_words di database. */
export const USERNAME_RULE = 'Nama terdiri dari 3–16 huruf, angka, atau garis bawah, dan diawali huruf.';
const ANYWHERE = ['anjing', 'babi', 'bangsat', 'bajingan', 'kontol', 'memek', 'ngentot', 'entot', 'jancok', 'jancuk', 'goblok', 'tolol', 'pepek', 'pelacur', 'lonte', 'bokep', 'porno', 'kampret', 'fuck', 'bitch', 'pussy', 'nigger', 'nigga', 'whore', 'slut', 'hitler', 'admin', 'moderator', 'mathverse'];
/** Hanya ditolak kalau menjadi seluruh nama, supaya nama seperti Basuki atau Nazira tetap boleh. */
const WHOLE = ['asu', 'setan', 'perek', 'titit', 'dick', 'shit', 'nazi', 'porn'];
const DIGITS: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', _: '' };

export function usernameProblem(name: string): 'USERNAME_INVALID' | 'USERNAME_BLOCKED' | null {
  const v = name.trim();
  if (!/^[A-Za-z][A-Za-z0-9_]{2,15}$/.test(v)) return 'USERNAME_INVALID';
  const plain = v.toLowerCase().replace(/[013457_]/g, (c) => DIGITS[c] ?? '');
  if (ANYWHERE.some((w) => plain.includes(w)) || WHOLE.includes(plain.replace(/[^a-z]/g, ''))) return 'USERNAME_BLOCKED';
  return null;
}
