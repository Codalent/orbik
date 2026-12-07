# Orbik frontend

Next.js 16 App Router UI in plain JavaScript (React 19, SWR, Tailwind), talking to `../backend`.

## Routes

Nothing here is public-facing beyond sign-in, setup and invites, and `robots.txt` asks search
engines to stay out.

- Public: `/` redirects to `/login` on the server, which sends someone signed in on to their
  workspace (or to `/workspaces/new`) and shows anyone else the form. `/setup` claims a new install with the code the API prints; `/signup` creates an
  account when signup is open and is a **Request access** form when it is closed; `/invite/[token]`
  and `/join/[token]` accept an invite or an approved request; `/forgot-password` and
  `/reset-password/[token]` reset a password.
- Standalone: `/admin` and `/account/password` send someone with a workspace to Settings → Admin
  and Settings → Account, and are those pages for an account with no workspace yet; `/llm-calls` is the account's model-call log;
  `/oauth/consent` approves an AI client's request to read a workspace; `/workspaces/new` is the
  two-step name and URL form.
- In the workspace shell under `/workspaces/[id]`: `home`; `library`; `ask`; `markdown`, every
  crawled page as Markdown; `brand`; `agents` and the agent pages under it; `ai-calls`;
  `settings` (with `people`, `ai`, `ai-calls` and extension sections); and one catch-all for pages
  an extension adds.

## Layout

- `src/app`: routes. Workspace routes that read the route's ids pair `page.jsx`, a server component
  that exports `metadata` (a `"use client"` file cannot), with `view.jsx`, a client component that
  reads them with `useParams`, because awaiting `params` would render every request on the server.
- `src/components/<feature>`: UI by feature; `agents` holds what several agent pages share.
  `src/components/ui`: vendored shadcn-style primitives on Base UI (`components.json`).
- `src/lib/api`: one client (`client.js`) and a module per API area. The `…Path` functions build a
  read's URL and double as its SWR key. `src/lib/<feature>`: logic and hooks; `src/lib/format.js`.
- Forms use React Hook Form and Zod for immediate feedback. The API repeats every rule, because
  browser validation is a usability layer, not a trust boundary.

## Configuration and commands

Copy `.env.example` to `.env.local`. `NEXT_PUBLIC_API_BASE_URL` is the API's exact origin, embedded
at build time (default `http://localhost:4100`). Open the app on the host name it uses:
`http://localhost:3100` by default. The session cookie is host-only and `SameSite=Lax`, so it is
withheld from requests a page on `127.0.0.1` makes to `localhost`. The API's `FRONTEND_ORIGINS`
must list the origin you open.

A deployment may serve the web app and the API at two addresses, such as `https://orbik.example.com`
and `https://api.orbik.example.com`: build the web app with `NEXT_PUBLIC_API_BASE_URL` set to the
API's, make the web app's the first entry of the API's `FRONTEND_ORIGINS`, and set the API's
`PUBLIC_API_URL` to its own. Both must be on one site (the same registrable domain): the session
cookie belongs to the API's address and is `SameSite=Lax`, so a page on another site cannot send
it. The MCP address and Google's redirect URI are then on the API's address.

`ORBIK_API_URL` is where the web app's own server reaches the API, read at run time (unset,
`NEXT_PUBLIC_API_BASE_URL`). `/login` and `/signup` are rendered per request and read
`GET /v1/edition` from it, so everything that depends on the install is in their first HTML. With
neither set, or when the API does not answer within a second, the browser reads the edition itself.

```sh
pnpm dev     # next dev on 127.0.0.1:3100
pnpm lint    # eslint src
pnpm build   # next build --webpack
pnpm start   # next start on 127.0.0.1:3100
```

There are no automated tests: changes are verified against the running dev server, as described in
the repository's `CONTRIBUTING.md`.
