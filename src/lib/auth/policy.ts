const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isLibrarian(id: string, allowlist: string | undefined): boolean {
  const values = (allowlist ?? '').split(',').map(value => value.trim().toLowerCase());
  return values.every(value => uuid.test(value)) && values.includes(id.toLowerCase());
}

export function allowsOrigin(origin: string | null, configured: string | undefined): boolean {
  const allowed = (configured ?? '').split(',').map(value => value.trim());
  return origin !== null && allowed.every(value => {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && url.origin === value;
    } catch {
      return false;
    }
  }) && allowed.includes(origin);
}

export function safeReturnPath(path: FormDataEntryValue | null): string {
  if (typeof path !== 'string' || !/^\/(dashboard|books|borrowers|loans)(\/|\?|$)/.test(path)) return '/dashboard';
  if (/[%\\\u0000-\u001f]/.test(path)) return '/dashboard';
  const target = new URL(path, 'http://localhost');
  return /^\/(dashboard|books|borrowers|loans)(\/|$)/.test(target.pathname)
    ? target.pathname + target.search : '/dashboard';
}
