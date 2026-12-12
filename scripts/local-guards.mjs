export function localUrl(value, { label = 'URL', ports = [], protocols = ['http:'] } = {}) {
  if (!value) throw new Error(label + ' is required.');
  const url = new URL(value);
  if (!protocols.includes(url.protocol) || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !ports.includes(Number(url.port)) || url.search || url.hash) {
    throw new Error(label + ' must target a supported loopback port.');
  }
  if (url.protocol !== 'postgresql:' && (url.username || url.password || url.pathname !== '/')) {
    throw new Error(label + ' must be a loopback origin.');
  }
  return url;
}

export function localSupabase() {
  return localUrl(process.env.NEXT_PUBLIC_SUPABASE_URL, { label: 'NEXT_PUBLIC_SUPABASE_URL', ports: [54321, 55321] }).origin;
}

export function localDatabase() {
  if (process.env.LIBRARYHUB_LOCAL_DB_TEST !== '1') throw new Error('Set LIBRARYHUB_LOCAL_DB_TEST=1 for the isolated LibraryHub database.');
  const url = localUrl(process.env.LIBRARYHUB_TEST_DB_URL, {
    label: 'LIBRARYHUB_TEST_DB_URL', ports: [54322, 55322, 55432], protocols: ['postgresql:'],
  });
  if (!['/postgres', '/libraryhub_test'].includes(url.pathname)) throw new Error('Unexpected test database name.');
  return url.href;
}
