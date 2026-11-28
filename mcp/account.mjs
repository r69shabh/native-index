export function accountVerifier({ url, key, fetchUser = fetch } = {}) {
  let endpoint;
  try {
    const project = new URL(url);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(project.hostname);
    if ((project.protocol === 'https:' || (local && project.protocol === 'http:')) &&
        !project.username && !project.password && project.pathname === '/' && !project.search && !project.hash) {
      endpoint = new URL('/auth/v1/user', project);
    }
  } catch { /* Account access is disabled until a project is configured. */ }
  return async (token) => {
    if (!endpoint || !key || !token || token.length > 8192 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return false;
    try {
      const response = await fetchUser(endpoint, {
        headers: { apikey: key, Authorization: 'Bearer ' + token },
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return false;
      const user = await response.json();
      const providers = Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : [user.app_metadata?.provider];
      return Boolean(user.id && !user.is_anonymous &&
        (providers.includes('github') || (providers.includes('email') && user.email_confirmed_at)));
    } catch { return false; }
  };
}

export function verifyAccount(token = process.env.NATIVE_INDEX_ACCESS_TOKEN) {
  return accountVerifier({
    url: process.env.NATIVE_INDEX_SUPABASE_URL,
    key: process.env.NATIVE_INDEX_SUPABASE_PUBLISHABLE_KEY,
  })(token);
}
