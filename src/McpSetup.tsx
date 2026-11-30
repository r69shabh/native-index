import { useEffect, useRef, useState } from 'react';
import { ArrowOut, Close, Copy, Terminal } from './Icons';

const clients = [
  { id: 'codex', name: 'Codex', icon: 'codex.svg', file: '~/.codex/config.toml' },
  { id: 'claude', name: 'Claude Desktop', icon: 'claude.svg', file: 'claude_desktop_config.json' },
  { id: 'cursor', name: 'Cursor', icon: 'cursor.svg', file: '~/.cursor/mcp.json' },
  { id: 'vscode', name: 'VS Code', icon: 'vscode.png', file: '.vscode/mcp.json' },
] as const;

type Client = (typeof clients)[number];
type Server = 'design' | 'contribute';

const docs = 'https://github.com/r69shabh/native-index/blob/main/docs/mcp.md';

function configuration(client: Client, server: Server) {
  const name = server === 'design' ? 'native-index' : 'native-index-contribute';
  const folder = '/absolute/path/to/native-index';
  const command = '/absolute/path/to/node';
  const args = [folder + '/mcp/' + server + '.mjs'];
  const env = {
    NATIVE_INDEX_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID || '<Firebase project ID>',
    NATIVE_INDEX_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY || '<Firebase web API key>',
    NATIVE_INDEX_ACCESS_TOKEN: '<Paste a current access token>',
    NATIVE_INDEX_SITE_URL: window.location.origin,
    ...(server === 'contribute' ? { NATIVE_INDEX_WORKSPACE: folder } : {}),
  };
  if (client.id === 'codex') {
    return [
      '[mcp_servers.' + name + ']',
      'command = ' + JSON.stringify(command),
      'args = ' + JSON.stringify(args),
      '',
      '[mcp_servers.' + name + '.env]',
      ...Object.entries(env).map(([key, value]) => key + ' = ' + JSON.stringify(value)),
    ].join('\n');
  }
  const key = client.id === 'vscode' ? 'servers' : 'mcpServers';
  return JSON.stringify({
    [key]: { [name]: { ...(client.id === 'vscode' ? { type: 'stdio' } : {}), command, args, env } },
  }, null, 2);
}

export function McpSetup({ close, copyToken }: {
  close: () => void;
  copyToken?: () => Promise<string>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [client, setClient] = useState<Client>(clients[0]);
  const [server, setServer] = useState<Server>('design');
  const [notice, setNotice] = useState('');
  const config = configuration(client, server);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function copyConfig() {
    try {
      await navigator.clipboard.writeText(config);
      setNotice('Configuration copied.');
    } catch {
      setNotice('Clipboard unavailable. Select and copy the configuration below.');
    }
  }

  return <dialog ref={dialog} className="mcp-dialog" aria-labelledby="connect-title"
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <div className="mcp-dialog-head">
      <div><h2 id="connect-title">Connect Native Index</h2><p>Choose your client and the tools you want to use.</p></div>
      <button className="icon-button" aria-label="Close MCP setup" onClick={close}><Close /></button>
    </div>
    <div className="mcp-dialog-body">
      <div className="mcp-clients" role="group" aria-label="MCP client">
        {clients.map((option) => <button key={option.id} className="mcp-client" aria-pressed={option.id === client.id} onClick={() => { setClient(option); setNotice(''); }}>
          <span className="mcp-client-icon"><img src={'/clients/' + option.icon} alt="" width="24" height="24" /></span>
          <span>{option.name}</span>
        </button>)}
      </div>
      <div className="mcp-roles" role="group" aria-label="Native Index server">
        <button className="chip" aria-pressed={server === 'design'} onClick={() => { setServer('design'); setNotice(''); }}>Design references</button>
        <button className="chip" aria-pressed={server === 'contribute'} onClick={() => { setServer('contribute'); setNotice(''); }}>Contribute screens</button>
      </div>
      <p className="mcp-setup-copy">Clone Native Index and install its dependencies. Replace the Node and checkout paths, then merge this entry into <code>{client.file}</code> and restart {client.name}.</p>
      <div className="mcp-config">
        <div className="mcp-config-head"><span><Terminal size={17} /> {client.id === 'codex' ? 'TOML' : 'JSON'}</span>
          <button className="text-button" onClick={() => void copyConfig()}><Copy size={17} /> Copy configuration</button>
        </div>
        <pre tabIndex={0} aria-label="MCP configuration"><code>{config}</code></pre>
      </div>
      <p className="mcp-setup-copy">{copyToken ? 'Paste a current access token into your private configuration. Replace it when it expires.' : 'Sign in with GitHub or verify your email to copy an access token.'}</p>
      <div className="settings-actions mcp-dialog-actions">
        {copyToken && <button className="primary-button" onClick={() => void copyToken().then(setNotice)}><Copy size={17} /> Copy access token</button>}
        <a href={docs} className="text-button" target="_blank" rel="noreferrer">Full setup guide <ArrowOut size={17} /></a>
      </div>
      {notice && <p className="mcp-setup-copy" role="status">{notice}</p>}
    </div>
  </dialog>;
}
