import { useEffect, useRef, useState, type FormEvent } from 'react';
import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword, getAuth, GithubAuthProvider, onAuthStateChanged, reload,
  sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup,
  signOut, updateProfile, type User,
} from 'firebase/auth';
import { Appearance } from './Appearance';
import { AccentSetting } from './Accent';
import { McpSetup } from './McpSetup';
import { ArrowOut, Back, Coffee, Copy, Git, Mail, Person, Settings as SettingsIcon, SignOut, Terminal } from './Icons';
import './settings.css';

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const appId = import.meta.env.VITE_FIREBASE_APP_ID;
const auth = projectId && apiKey && appId ? getAuth(initializeApp({
  projectId, apiKey, appId,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || projectId + '.firebaseapp.com',
})) : undefined;
const coffeeOverride = import.meta.env.VITE_BUY_ME_A_COFFEE_URL ?? '';
const coffee = /^https:\/\/(?:www\.)?buymeacoffee\.com\/[\w-]+\/?$/.test(coffeeOverride)
  ? coffeeOverride : 'https://buymeacoffee.com/r69shabh';

function messageFor(error: unknown) {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
  switch (code) {
    case 'auth/invalid-credential': return 'Check your email and password.';
    case 'auth/weak-password': return 'Choose a stronger password.';
    case 'auth/email-already-in-use': return 'This email has an account. Sign in or reset your password.';
    case 'auth/account-exists-with-different-credential': return 'Sign in using the method you originally used for this email.';
    case 'auth/popup-blocked': return 'Allow the sign-in popup, then try again.';
    case 'auth/popup-closed-by-user': return 'The sign-in popup closed. Try again.';
    case 'auth/unauthorized-domain': return 'Sign-in is unavailable at this site address.';
    case 'auth/operation-not-allowed': return 'This sign-in method is awaiting setup.';
    case 'auth/too-many-requests': return 'Too many attempts. Try again later.';
    default: return 'Something went wrong. Try again.';
  }
}

export function Settings() {
  const [user, setUser] = useState<User | null>();
  const [verified, setVerified] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [display, setDisplay] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [mcpNotice, setMcpNotice] = useState('');
  const [setupOpen, setSetupOpen] = useState(false);
  const setupTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.title = 'Settings — Native Index';
    if (!auth) return;
    let current = true;
    let activeUser: User | null;
    const unsubscribe = onAuthStateChanged(auth, (next) => {
      activeUser = next;
      setUser(next);
      setVerified(Boolean(next?.emailVerified));
      setDisplay(next?.displayName ?? '');
      if (!next) setMcpNotice('');
      if (next && !next.emailVerified) {
        void next.getIdTokenResult().then(({ signInProvider }) => {
          if (current && activeUser === next) setVerified(signInProvider === 'github.com');
        }).catch(() => {});
      }
    });
    return () => { current = false; unsubscribe(); };
  }, []);

  async function run(action: () => Promise<void>) {
    setPending(true);
    setNotice('');
    setError('');
    try { await action(); }
    catch (failure) { setError(messageFor(failure)); }
    finally { setPending(false); }
  }

  function emailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth) return;
    const client = auth;
    void run(async () => {
      const address = email.trim();
      if (creating) {
        const { user } = await createUserWithEmailAndPassword(client, address, password);
        setPassword('');
        await sendEmailVerification(user);
        setNotice('Check your email for a verification link.');
      } else {
        await signInWithEmailAndPassword(client, address, password);
        setPassword('');
      }
    });
  }

  async function copyToken() {
    if (!user || !verified) return 'Sign in with a verified account to copy a token.';
    try {
      await navigator.clipboard.writeText(await user.getIdToken());
      return 'MCP access token copied.';
    } catch { return 'Clipboard access was unavailable.'; }
  }

  return <>
    <header className="settings-header"><a className="brand" href="/"><img src="/mark.svg" alt="" />Native Index</a>
      <a className="text-button" href="/explore"><Back size={18} /> Explore</a></header>
    <main className="settings-main">
      <h1>Settings</h1>
      <div className="settings-grid">
        <section className="settings-section settings-account" aria-labelledby="account-title">
          <div className="settings-title"><Person size={22} /><h2 id="account-title">Account</h2></div>
          {!auth ? <p>Account access is awaiting setup.</p> : user === undefined ? <p role="status">Loading account…</p> : user ?
            <form className="settings-form" onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                await updateProfile(user, { displayName: display.trim() });
                setNotice('Profile saved.');
              });
            }}>
              <span className="settings-email">{user.email ?? 'GitHub account'}</span>
              <label>Display name<input autoComplete="nickname" value={display} maxLength={60} onChange={(event) => setDisplay(event.target.value)} /></label>
              <div className="settings-actions">
                <button className="primary-button" disabled={pending}>Save profile</button>
                <button type="button" className="text-button" disabled={pending} onClick={() => void run(async () => {
                  await signOut(auth);
                  setNotice('Signed out.');
                })}><SignOut size={17} /> Sign out</button>
              </div>
            </form> : <>
              <button className="secondary-button" disabled={pending} onClick={() => void run(async () => {
                await signInWithPopup(auth, new GithubAuthProvider());
              })}><Git size={19} /> Continue with GitHub</button>
              <form className="settings-form email-sign-in" onSubmit={emailSubmit}>
                <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
                <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)}
                  autoComplete={creating ? 'new-password' : 'current-password'} minLength={creating ? 6 : undefined} required /></label>
                <div className="settings-actions">
                  <button className="primary-button" disabled={pending}><Mail size={17} /> {creating ? 'Create account' : 'Sign in with email'}</button>
                  <button className="text-button" type="button" disabled={pending} onClick={() => {
                    setCreating(!creating); setError(''); setNotice('');
                  }}>{creating ? 'Sign in instead' : 'Create an account'}</button>
                  {!creating && <button className="text-button" type="button" disabled={pending || !email.trim()} onClick={() => void run(async () => {
                    try { await sendPasswordResetEmail(auth, email.trim()); }
                    catch (error) {
                      if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'auth/user-not-found') throw error;
                    }
                    setNotice('If an account matches, we’ll send a reset link.');
                  })}>Reset password</button>}
                </div>
              </form>
            </>}
          {user && !verified && <div className="settings-actions">
            <button className="secondary-button" disabled={pending} onClick={() => void run(async () => {
              await reload(user);
              setVerified(user.emailVerified);
              setNotice(user.emailVerified ? 'Email verified.' : 'Open the verification link in your email first.');
            })}>Check verification</button>
            <button className="text-button" disabled={pending} onClick={() => void run(async () => {
              await sendEmailVerification(user);
              setNotice('Verification link sent.');
            })}>Resend link</button>
          </div>}
          {notice && <p role="status">{notice}</p>}
          {error && <p className="account-error" role="alert">{error}</p>}
        </section>
        <section className="settings-section" aria-labelledby="mcp-title">
          <div className="settings-title"><Terminal size={22} /><h2 id="mcp-title">MCP access</h2></div>
          <p>Find references or contribute screens from your IDE.</p>
          <div className="settings-actions">
            <button ref={setupTrigger} className="primary-button" aria-haspopup="dialog" onClick={() => setSetupOpen(true)}><Terminal size={17} /> Set up MCP</button>
            {user && verified && <button className="secondary-button" disabled={pending} onClick={() => void copyToken().then(setMcpNotice)}><Copy size={18} /> Copy access token</button>}
          </div>
          {mcpNotice && <p role="status">{mcpNotice}</p>}
        </section>
        <section className="settings-section" aria-labelledby="appearance-title">
          <div className="settings-title"><SettingsIcon size={22} /><h2 id="appearance-title">Appearance</h2></div>
          <div className="settings-preferences">
            <div className="settings-row"><span>Theme</span><Appearance showLabel /></div>
            <div className="settings-row"><span>Accent color</span><AccentSetting /></div>
          </div>
          <p>Follow app picks an accent from its icon when available.</p>
        </section>
        <section className="settings-section settings-row" aria-labelledby="support-title">
          <div className="settings-title"><Coffee size={22} /><h2 id="support-title">Buy me a coffee</h2></div>
          <a className="secondary-button" href={coffee}>Support Native Index <ArrowOut size={17} /></a>
        </section>
      </div>
    </main>
    {setupOpen && <McpSetup close={() => {
      setSetupOpen(false);
      requestAnimationFrame(() => setupTrigger.current?.focus());
    }} copyToken={user && verified ? copyToken : undefined} />}
  </>;
}
