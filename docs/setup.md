# Set up Native Index on a free plan

## Accounts

1. Create a [Supabase Free](https://supabase.com/pricing) project. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` using the project URL and publishable key.
2. In [GitHub’s OAuth app settings](https://github.com/settings/developers), create an OAuth app. Use your Native Index site URL for its homepage and `https://<project-ref>.supabase.co/auth/v1/callback` for its authorization callback. Enable GitHub in [Supabase Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-github) using the GitHub client ID and secret. Store that secret in Supabase.
3. In Supabase Auth, enable the email provider, new user signups, and email confirmation. Disable anonymous sign-ins and leave other providers off. Put `{{ .Token }}` in the email code templates, including Magic Link and Confirm Signup when shown. Set the Auth Site URL and add the exact redirect URLs you use, such as `http://127.0.0.1:4173/settings` and `https://your-site.pages.dev/settings`.
4. Test email with a project team address. The [default Supabase mail service](https://supabase.com/docs/guides/auth/auth-smtp) delivers only to project team addresses. For public email signup, configure custom SMTP with a verified sender. Start with a free SMTP allowance if you already meet the provider’s sender requirements. GitHub signup can be the first public option if public email delivery is not ready.

No application database tables, paid APIs, or storage service are required for this setup. For a public website, a static host with a free tier and single-page app routing is enough for the code. One option is [Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/#single-page-application-spa-rendering) using its free subdomain, `npm run build`, and output directory `dist`. Review publication permissions for any locally collected publisher captures or logos before copying media to a public host.

## MCP

Set up your website account first, then go to Settings → MCP access and copy a current token. Both MCPs verify the token with the configured Supabase project. See [IDE setup](mcp.md) for the client environment and form support. This version uses short-lived session tokens. When the token expires, copy a new one and reload the MCP connection.

## Donations

Create your [Buy Me a Coffee](https://buymeacoffee.com/) page and check payout availability for your country. Set `VITE_BUY_ME_A_COFFEE_URL` to the full creator URL. Fill in `buy_me_a_coffee` in `.github/FUNDING.yml` with the same page’s slug and include that change on the default branch. The site settings link and repository Sponsor button can then use the same creator page. Creating a Buy Me a Coffee account is free. The platform and payment processors deduct fees from donations.
