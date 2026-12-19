import { E } from './errors';

// A short blocklist of the passwords people actually choose. The length rule does most of the work.
const COMMON = new Set(
  ('password,password1,password12,password123,12345678,123456789,1234567890,qwertyui,qwerty123,qwertyuiop,iloveyou,' +
    'admin123,welcome1,welcome123,abc12345,abcd1234,letmein1,monkey123,dragon123,football1,baseball1,sunshine1,' +
    'princess1,master123,login123,passw0rd,p@ssw0rd,changeme,11111111,00000000,87654321,123123123,seznik123,seznik1234,' +
    'a4printer,india123,india@123,pass@123,test1234').split(','),
);

export function checkPassword(pw: string, ...related: (string | null | undefined)[]): void {
  if (pw.length < 8) throw E.badRequest('Use at least 8 characters for the password');
  if (pw.length > 128) throw E.badRequest('The password is too long (128 characters at most)');
  const lower = pw.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(pw)) throw E.badRequest('That password is too common. Pick another one.');
  for (const r of related) {
    const part = (r ?? '').toLowerCase().split('@')[0];
    if (part.length >= 4 && lower.includes(part)) throw E.badRequest('The password must not contain your email or phone number');
  }
}
