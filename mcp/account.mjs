export function accountVerifier({ projectId, key, fetchUser = fetch } = {}) {
  return async (token) => {
    if (!projectId || !key || !token || token.length > 8192 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return false;
    try {
      const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
      const provider = claims.firebase?.sign_in_provider;
      if (claims.aud !== projectId || claims.iss !== 'https://securetoken.google.com/' + projectId ||
          typeof claims.sub !== 'string' || !claims.sub || !Number.isFinite(claims.exp) ||
          claims.exp <= Date.now() / 1000 || !['password', 'github.com'].includes(provider)) return false;
      const endpoint = new URL('https://identitytoolkit.googleapis.com/v1/accounts:lookup');
      endpoint.searchParams.set('key', key);
      const response = await fetchUser(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return false;
      const { users } = await response.json();
      const user = users?.find((candidate) => candidate.localId === claims.sub);
      // Firebase validates the ID token above. Use the current account record for verification.
      return Boolean(user && !user.disabled && (provider === 'github.com' || user.emailVerified === true));
    } catch { return false; }
  };
}

export function verifyAccount(token = process.env.NATIVE_INDEX_ACCESS_TOKEN) {
  return accountVerifier({
    projectId: process.env.NATIVE_INDEX_FIREBASE_PROJECT_ID,
    key: process.env.NATIVE_INDEX_FIREBASE_API_KEY,
  })(token);
}
