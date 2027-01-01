# portfolio

Kyle Chiem's portfolio / personal website. Created with Cursor agent, and honestly created with the purpose of having fun and making use of my Cursor plan.

## Getting Started

If for some reason you wanna run this locally, here are some instructions.

First install all the packages:

``` bash
npm install
```

Then run the development server:

``` bash
npm run dev
```

Finally, you can open up the local version of this website at [http://localhost:3000/](http://localhost:3000/).

The game and wallpaper have tests, which need Node 24 or newer:

``` bash
npm test
```

## Rationale

I've always loved hacker-themed personal websites. They always gave that feeling that I was accessing something more than just plain HTML or Javascript; something technically deep. I really wanted to create a website like this, but never had the time to. But thanks to Cursor, I was able to do so.

There's some pretty cool stuff already in this website, like a semi-working terminal, an OS like environment, and even a secret dev page (that only I can access don't you dare try guys). But to keep with the hacker theme, I'm always looking to add more stuff. It's actually much more motivating to work on an interesting website like this rather than a plain one-page website.

I also included room for blogging in this website. It's something I've wanted to do a bit more on since I've been working on some more interesting stuff recently. Thought blogging my work would help keep my understanding in check while also showing some cool stuff to all you guys!

## Architecture Overview

Here's an AI overview of the entire project, pretty complicated so I'll let Cursor break it down for y'all:

This is not a Next.js site that *looks* like an OS. It is a persistent client-side window manager that uses Next.js routes as a URL / metadata layer. The pages themselves render nothing.

### The core trick

Everything visible lives in `app/layout.tsx`. `DesktopShell` sits in the root layout, so it never unmounts when the URL changes. Windows, icon positions, and terminal history survive navigation.

The actual `app/*/page.tsx` files mostly `return null`. They exist so `/about`, `/blog/foo`, and `/404` are real URLs with real `<title>` tags. In the layout they are rendered as `<div hidden>{children}</div>` — Next still runs the route, you just never see the page component.

```
GET /about
  → layout paints the desktop (never unmounts)
  → page.tsx returns null (hidden)
  → DesktopProvider maps the pathname to the "about" window
  → AboutApp renders inside that window
```

`/desktop` is the empty desktop: icons only, no window forced open from the URL.

### Layers

**Wallpaper.** `SceneCanvas` is a full-viewport, pointer-events-none Three.js scene (grid, wire core, rain). Scanline and vignette overlays sit on top. None of this participates in routing. First paint is actually the CSS forest gradient; WebGL loads after hydration (`ssr: false`).

**App registry.** `lib/workspace.ts` is the process table. Each app has an id, href, title, size, whether it shows as a desktop icon, and whether it needs a privileged session (`dev`). Path → app is `appIdFromPathname`. `/blog/some-slug` becomes `blog:some-slug` if the post exists, otherwise `not-found`. `AppContent` is the launcher: given an id, it renders `BootApp`, `AboutApp`, etc.

**Window manager.** `DesktopProvider` is a reducer of `{ windows, order, hydrated }`. `order` is z-order; the last id is focused. Opening an already-open app just focuses it. `DesktopWindow` is the chrome (title bar, close, pointer-drag). On viewports ≤767px, windows go fullscreen and unfocused ones are hidden.

**Desktop icons.** `FileDesktop` is separate OS state: icon positions in `sessionStorage` (`portfolio.desktop.files.v1`). Click opens an app; drag uses collision resolution in `lib/desktop-icons.ts`. The `dev` icon only appears once the session is unlocked.

### URL as focus state

The address bar always reflects the **focused** app, even if several windows are open.

| Action | History |
| --- | --- |
| Open a **new** window | `router.push(href)` |
| Focus an already-open window | `history.replaceState` |
| Close the focused window | replace to the next top window, or `/desktop` |

Two ways in: window-manager APIs (icons, `cd`, 404 shortcuts) and Next.js `<Link>` (blog cards, terminal output). Links change the pathname; the provider’s pathname effect opens the matching window. Refreshing `/projects` reopens Projects and restores any other windows from `sessionStorage` (`portfolio.desktop.v1`).

### Boot terminal (`kcsh`)

`/` is the `boot` app: intro copy plus `components/home/Terminal.tsx`. The Unix layer is theater — `ls`, `cat`, `help`, boot logs are all client React. `cd experience` returns `{ type: "navigate", href }` and `openByHref` opens that window.

`sudo` with no args enters password mode (masked input, not stored in command history). `sudo anything` is an instant deny. Ctrl+C cancels the prompt.

### First paint vs boot animation

Your code starts in `RootLayout`. Next SSR’s the client tree, so the first pixels are CSS + a `boot` window at `(160, 56)` with the name header and a disabled `kc@root:~$` prompt (`skipping init… press esc`). `useEffect` has not run yet.

After hydration: icon layout restores, windows hydrate from sessionStorage, `/api/dev/session` is fetched, the terminal starts appending `BOOT_LINES` (~180ms), then the typewriter intro, then the prompt enables. Three.js fills in last.

### The APIs are real

The OS is fake. `app/api/*` is not. Next.js Route Handlers run on the server in the same process as the site — `fetch("/api/dev/unlock")` is a normal HTTP request to the same host.

| Endpoint | What it does |
| --- | --- |
| `POST /api/contact` | Validates the form, inserts into Supabase `form-response` |
| `POST /api/dev/unlock` | HMAC-compares the password to `DEV_SECRET`, sets httpOnly cookie `kc_root` |
| `GET /api/dev/session` | Reads that cookie, returns `{ unlocked }` |
| `GET /api/dev/messages` | 401 unless unlocked, then reads the inbox |
| `POST /api/dev/lock` | Clears the cookie |

Secrets (`DEV_SECRET`, Supabase keys) never ship to the client. The cookie value is `HMAC-SHA256(DEV_SECRET, "dev-session-v1")`, not the password itself. Unlocking sets client status to `unlocked` and `openByHref("/dev")`. While locked, visiting `/dev` opens the not-found window instead, and `app/dev/page.tsx` calls `notFound()` server-side.

Content for the public apps comes from `lib/profile.ts` and `lib/blog.ts`. The “OS” is presentation and navigation; data is still a normal Next.js app.

