import { useEffect, useState, type FormEvent } from 'react';
import { createClient, type Session } from '@supabase/supabase-js';
import { Appearance } from './Appearance';
import { ArrowOut, Back, Coffee, Copy, Git, Mail, Person, Settings as SettingsIcon, SignOut, Terminal } from './Icons';
import './settings.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const auth = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }).auth : undefined;
const setup = 'https://github.com/r69shabh/native-index/blob/main/docs/mcp.md';
const coffee = /^https:\/\/(?:www\.)?buymeacoffee\.com\/[\w-]+\/?$/.test(import.meta.env.VITE_BUY_ME_A_COFFEE_URL ?? '') ?
  import.meta.env.VITE_BUY_ME_A_COFFEE_URL : undefined;

export function Settings() {
  const [session, setSession] = useState<Session | null>();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [display, setDisplay] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [mcpNotice, setMcpNotice] = useState('');

  useEffect(() => {
    document.title = 'Settings — Native Index';
    if (!auth) return;
    const { data } = auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (!next) setMcpNotice('');
      if (event !== 'TOKEN_REFRESHED') {
        const name = next?.user.user_metadata.display_name ?? next?.user.user_metadata.full_name;
        setDisplay(typeof name === 'string' ? name : '');
      }
      if (next && new URLSearchParams(location.search).has('code')) history.replaceState(null, '', '/settings');
    });
    const callbackError = new URLSearchParams(location.search).get('error_description');
    if (callbackError) setError('GitHub sign-in did not finish. Try again.');
    return () => data.subscription.unsubscribe();
  }, []);

  async function run(action: () => Promise<void>) {
    setPending(true);
    setNotice('');
    setError('');
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Something went wrong. Try again.'); }
    finally { setPending(false); }
  }

  function emailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth) return;
    const client = auth;
    void run(async () => {
      if (!sentTo) {
        const address = email.trim();
        const { error } = await client.signInWithOtp({ email: address, options: { shouldCreateUser: true } });
        if (error) throw error;
        setSentTo(address);
        setNotice('Check your email for the sign-in code.');
        return;
      }
      const { error } = await client.verifyOtp({ email: sentTo, token: code.trim(), type: 'email' });
      if (error) throw error;
      setSentTo('');
      setCode('');
      setNotice('Signed in.');
    });
  }

  return <>
    <header className="settings-header"><a className="brand" href="/"><img src="/mark.svg" alt="" />Native Index</a>
      <a className="text-button" href="/explore"><Back size={18} /> Explore</a></header>
    <main className="settings-main">
      <h1>Settings</h1>
      <section className="settings-section" aria-labelledby="account-title">
        <div className="settings-title"><Person size={22} /><h2 id="account-title">Account</h2></div>
        {!auth ? <p>Account access is awaiting setup.</p> : session === undefined ? <p role="status">Loading account…</p> : session ?
          <form className="settings-form" onSubmit={(event) => {
            event.preventDefault();
            void run(async () => {
              const { error } = await auth.updateUser({ data: { display_name: display.trim() } });
              if (error) throw error;
              setNotice('Profile saved.');
            });
          }}>
            <span className="settings-email">{session.user.email ?? 'GitHub account'}</span>
            <label>Display name<input autoComplete="nickname" value={display} maxLength={60} onChange={(event) => setDisplay(event.target.value)} /></label>
            <div className="settings-actions">
              <button className="primary-button" disabled={pending}>Save profile</button>
              <button type="button" className="text-button" disabled={pending} onClick={() => void run(async () => {
                const { error } = await auth.signOut({ scope: 'local' });
                if (error) throw error;
                setNotice('Signed out.');
              })}><SignOut size={17} /> Sign out</button>
            </div>
          </form> : <>
            <button className="secondary-button" disabled={pending} onClick={() => void run(async () => {
              const { error } = await auth.signInWithOAuth({ provider: 'github', options: { redirectTo: location.origin + '/settings' } });
              if (error) throw error;
            })}><Git size={19} /> Continue with GitHub</button>
            <form className="settings-form email-sign-in" onSubmit={emailSubmit}>
              {sentTo ? <label>Code sent to {sentTo}<input value={code} onChange={(event) => setCode(event.target.value)}
                autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" required autoFocus /></label> :
                <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>}
              <div className="settings-actions">
                <button className="primary-button" disabled={pending}><Mail size={17} /> {sentTo ? 'Verify code' : 'Continue with email'}</button>
                {sentTo && <button className="text-button" type="button" disabled={pending} onClick={() => {
                  setSentTo(''); setCode(''); setError(''); setNotice('');
                }}>Change email</button>}
              </div>
            </form>
          </>}
        {notice && <p role="status">{notice}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
      </section>
      <section className="settings-section settings-row" aria-labelledby="appearance-title">
        <div className="settings-title"><SettingsIcon size={22} /><h2 id="appearance-title">Appearance</h2></div><Appearance />
      </section>
      <section className="settings-section" aria-labelledby="mcp-title">
        <div className="settings-title"><Terminal size={22} /><h2 id="mcp-title">MCP access</h2></div>
        <p>{session ? 'Use a short-lived access token to connect your IDE.' : 'Sign in to connect your IDE.'}</p>
        <div className="settings-actions">
          {session && auth && <button className="secondary-button" disabled={pending} onClick={async () => {
            try {
              await navigator.clipboard.writeText(session.access_token);
              setMcpNotice('MCP token copied.');
            } catch { setMcpNotice('Clipboard access was unavailable.'); }
          }}><Copy size={18} /> Copy access token</button>}
          <a href={setup} className="text-button">MCP setup <ArrowOut size={17} /></a>
        </div>
        {mcpNotice && <p role="status">{mcpNotice}</p>}
      </section>
      <section className="settings-section settings-row" aria-labelledby="support-title">
        <div className="settings-title"><Coffee size={22} /><h2 id="support-title">Buy me a coffee</h2></div>
        {coffee ? <a className="secondary-button" href={coffee}>Support Native Index <ArrowOut size={17} /></a> : <span className="settings-meta">Link pending</span>}
      </section>
    </main>
  </>;
}
