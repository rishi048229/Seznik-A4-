/** Checks on what a person typed, run before a request so most mistakes never leave the device. The server has the final say. */

/** E.164 (+91...). A bare 10-digit number is taken as Indian. */
export function normalizePhone(input: string, defaultCountry = '+91'): string | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;
  let e164: string;
  if (trimmed.startsWith('+')) e164 = `+${digits}`;
  else if (trimmed.startsWith('00')) e164 = `+${digits.slice(2)}`;
  else if (digits.length === 10) e164 = `${defaultCountry}${digits}`;
  else if (digits.length === 11 && digits.startsWith('0')) e164 = `${defaultCountry}${digits.slice(1)}`;
  else if (digits.length === 12 && digits.startsWith('91') && defaultCountry === '+91') e164 = `+${digits}`;
  else e164 = `+${digits}`;
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}

/** A mobile number we can send an SMS to: Indian numbers only. */
export function indianMobile(input: string): string | null {
  const phone = normalizePhone(input);
  return phone && /^\+91[6-9]\d{9}$/.test(phone) ? phone : null;
}

export function normalizeEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

/** Same rules the server enforces, apart from its list of very common passwords. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 128) return 'Use 128 characters at most.';
  return null;
}

export function maskPhone(phone: string): string {
  return phone.length > 6 ? `${phone.slice(0, 3)}••••${phone.slice(-3)}` : phone;
}

export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at < 2) return email;
  return `${email[0]}${'•'.repeat(Math.min(6, at - 1))}${email.slice(at)}`;
}
