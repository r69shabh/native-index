# Set up Native Index on a free plan

## Run locally

Use Node.js 22.18 or newer. Clone the repository, install the dependencies, and start Vite.

```sh
git clone https://github.com/r69shabh/native-index.git
cd native-index
npm ci
npm run dev -- --port 4173
```

Open [the library](http://127.0.0.1:4173/explore). Browsing works without an account. The project can also build as a static site with `npm run build`.

### Restore publisher media

A fresh clone includes catalog metadata and approved contributed assets. With [Pillow](https://pillow.readthedocs.io/en/stable/installation/basic-installation.html) installed, run `python3 scripts/restore_catalog_screens.py boxlore ilay-for-reddit` to restore matching publisher images for those apps. Pass other app IDs to restore their images. Use `python3 scripts/collect_catalog_icons.py --restore` for publisher logos. Local device captures require their original files or a fresh capture.

On Vercel, set `VITE_USE_PUBLISHER_REFERENCES=1` to load reviewed images at their original publisher URLs. Add the public Vercel domain to Firebase Authentication’s authorized domains. Review the [media and attribution notes](../THIRD_PARTY.md) before serving additional assets.

## Accounts

1. Create a [Firebase Spark project](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) and [register a web app](https://firebase.google.com/docs/web/setup). Copy `.env.example` to `.env.local` and set the Firebase project ID, web API key, auth domain, and app ID from the Firebase SDK configuration.
2. Enable Firebase Authentication. Under Sign-in method, enable **Email/Password**. Native Index sends an email verification link at registration and requires a verified email to use MCP. Firebase sends verification and password-reset messages on Spark. Check the [email quotas](https://firebase.google.com/docs/auth/limits) before inviting users.
3. Create a dedicated app in [GitHub OAuth settings](https://github.com/settings/developers). Enter the homepage URL and the authorization callback shown for the GitHub provider in Firebase, typically `https://<project-id>.firebaseapp.com/__/auth/handler`. Enter the OAuth client ID and secret in [Firebase Authentication](https://firebase.google.com/docs/auth/web/github-auth). Keep the secret in Firebase.
4. Under Authentication → Settings → Authorized domains, add the production hostname and the hostname used for local development, such as `127.0.0.1`. Test GitHub sign-in and email verification from Settings.

Firebase Authentication on Spark uses no app database or paid API. A static host with single-page app routing is enough for the website. [Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart) can serve the `dist` directory from `npm run build` on the included Firebase subdomain. Add a SPA rewrite to `/index.html` when configuring hosting. Review publication permissions for imported captures and logos before uploading media.

## MCP

Sign in with GitHub or verify your email. In Settings → MCP access, copy a current Firebase ID token. Both MCPs check the token against the configured Firebase project. See [IDE setup](mcp.md) for the client environment and form support. Firebase ID tokens expire, so copy a fresh token and reload the client when required.

## Donations

Native Index links to [r69shabh on Buy Me a Coffee](https://buymeacoffee.com/r69shabh) in Settings and in `.github/FUNDING.yml`. Forks can set `VITE_BUY_ME_A_COFFEE_URL` and replace the creator slug in the funding file.
