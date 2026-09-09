# Content protocol

All career content lives in **`lib/profile.ts`**. Pages, desktop apps, and the home terminal render that file. Do not copy new jobs, projects, or skills into components.

| What | Source of truth | What reads it |
| --- | --- | --- |
| Identity, education, socials | `profile` | About, boot header, terminal (`whoami`, `cat about.txt`, `contact`), `EducationCard`, `SocialLinks`, home/about metadata |
| Work history | `workExperience` | Experience page/app, terminal `experience` |
| Projects | `projects` | Projects page/app (`total {n}` is automatic), terminal `projects` |
| Languages / technologies / concepts | `skills` | Skills page/app, terminal `skills` |
| Skill logos | `components/skills/SkillLogo.tsx` + `public/skills/` | Skills grid only |
| Skill website links | `lib/skill-links.ts` | Clickable language / technology cards |
| Blog posts | `lib/blog.ts` | Blog index, post windows, terminal `blog` |

You do **not** need to touch `ExperienceTimeline`, `ProjectDirectory`, `SkillGrid`, `ConceptChips`, or `components/home/commands.tsx`. They map the arrays as-is.

---

## Dates and voice

Use an em dash between dates: `May 2026 — Aug. 2026`. Ongoing roles/projects end in `Present`.

Abbreviate months the way the file already does: `Jan.` `Feb.` `Mar.` `Apr.` `May` `Jun.` `Jul.` `Aug.` `Sep.` `Oct.` `Nov.` `Dec.` Prefer `Sep.` over `Sept.`, and prefer `—` over `-`.

Bullets are first-person implied, past tense for finished work, present tense for current work. Lead with the action, name the stack, and quantify when you can. Match the density of neighboring entries (about 1–4 bullets).

---

## Experience

### Shape

```ts
{
  company: string;
  role: string;
  dates: string;
  location: string;
  tags: string[];   // 4–5 chips, Title Case
  bullets: string[];
}
```

`ExperienceTimeline` keys on `job.company`. Company names must be unique. A second tour at the same company needs a distinct `company` string (for example `"Amazon Web Services (return intern)"`) **or** a key change in `components/experience/ExperienceTimeline.tsx`.

The chrome title `job_01.log`, `job_02.log`, … is derived from array index. Insertion order is the visual order.

### Where to insert

`workExperience` is **reverse-chronological by start date** (newest start at index `0`). Slot the new object where that order says it belongs — not always at the top, and not at the bottom.

Concurrent / still-`Present` roles still sort by when they **started**. That is why HackPSU (`Aug. 2025 — Present`) sits below Adobe (`May 2026 — Aug. 2026`).

Examples:

- New internship starting after AWS → insert at index `0`.
- Role that started between Adobe and HackPSU → insert between those two objects.
- Older research / club work → insert further down among the 2025 entries.

Do **not** append and resort later. Place it correctly on the first commit.

### Updating a row in place

When a listing changes phase, edit the existing object. Do not add a duplicate.

| Phase | Typical edits |
| --- | --- |
| Offer accepted / incoming | Role like `Incoming …`, one bullet, dates `Mon. YYYY - Present` (or start–end if known) |
| Internship underway | Drop `Incoming`, present-tense bullets, keep `Present` |
| Internship finished | End date, past-tense bullets, keep the same array slot |

### After editing experience

1. Confirm the new card sits in the right timeline position on `/experience`.
2. Run `experience` in the home terminal — it prints company, role, dates, location, and tags (not bullets).
3. If the set of headline companies changed, update the hardcoded SEO string in `app/experience/page.tsx` (it currently names AWS, Adobe, and Penn State). Layout/home descriptions do **not** read `workExperience`.

Tags are freeform chips. They do **not** pull logos. If the role introduces a language or tool you want on the skills page, add it there separately (see below).

---

## Projects

### Shape

```ts
{
  name: string;       // unique; used as React key and to build ./slug
  dates: string;
  stack: string[];    // 3–4 chips, Title Case
  github?: string;    // omit the field if there is no public repo
  bullets: string[];
}
```

`ProjectCard` slugs the name (`Rubik’s Cube Simulator` → `./rubiks-cube-simulator`). Names must be unique. `github` is optional; the source link is hidden when it is missing.

The directory listing (`drwxr-xr-x 0000 …`) and `total N` on the projects app come from array index / `projects.length`. No extra counter to bump.

### Where to insert

`projects` is **reverse-chronological by start date**, newest start first — same rule as experience. Insert in that sequential slot.

Hackathon winners and “from scratch” builds are still ordered by start date, not by award. If two projects start in the same month, put the one you want featured higher.

### After editing projects

1. Confirm order and the `total` count on `/projects`.
2. Run `projects` in the home terminal — it prints name, dates, and stack.
3. `app/projects/page.tsx` metadata is generic (“systems, machine learning, mobile, and full-stack”). Update it only if the portfolio’s mix of work actually changed.

Stack chips are freeform. Add anything new and important to `skills` as well if it should appear on the skills page with a logo.

---

## Languages, technologies, concepts

`skills` has three arrays. Put the new string in **one** of them:

| Bucket | Meaning in this repo | UI |
| --- | --- | --- |
| `languages` | Things you write in (languages, plus Flutter as used here) | Logo grid |
| `technologies` | Frameworks, platforms, infra, tools | Logo grid |
| `concepts` | Ideas you ship with (no logo) | Chip row |

Order inside each array is display order. Put the new item next to related entries (languages roughly by prominence, technologies grouped by frontend / backend / ML / infra / tooling). Do not alphabetize unless you are reordering the whole list on purpose.

The label string is the identity. `"Next.js"` and `"NextJS"` are different skills. Reuse the exact spelling already used in experience `tags` / project `stack` when it refers to the same thing.

### Logos (languages and technologies only)

`SkillCard` renders `SkillLogo` with that exact name. If there is no mapping, the UI shows a one-letter placeholder — treat that as unfinished.

Check mappings in this order:

1. **simple-icons** (preferred) in `components/skills/SkillLogo.tsx`
2. **Local SVG** at `public/skills/<slug>.svg` (how Java and AWS are done)
3. **Special-case component** (only SQL uses a Lucide icon today — do not add more of these unless no mark exists)

**simple-icons**

Import the icon and add it to `simpleIcons` with the **same key** as the `skills` string:

```ts
import { siVuedotjs } from "simple-icons";

const simpleIcons: Record<string, SimpleIcon> = {
  // ...
  "Vue.js": siVuedotjs,
};
```

Dots in product names become `dot` in the export (`Next.js` → `siNextdotjs`, `Node.js` → `siNodedotjs`). Find the export:

```bash
node -e "const si = require('simple-icons'); console.log(Object.keys(si).filter(k => k.toLowerCase().includes('vue')))"
```

Or search [simpleicons.org](https://simpleicons.org/). `SkillLogo` recolors very dark / very light brand hexes to `var(--text)` so they stay visible on the dark theme.

**Local SVG**

Use this when simple-icons has no usable mark (or the mark is a wordmark that fails at 32×32).

1. Add `public/skills/<slug>.svg` (see `java.svg` / `aws.svg`).
2. Register it in `localLogos`:

```ts
const localLogos: Record<string, string> = {
  Java: "/skills/java.svg",
  AWS: "/skills/aws.svg",
  "New Tool": "/skills/new-tool.svg",
};
```

Keep the SVG compact; it renders at `h-8 w-8`.

**Concepts** skip `SkillLogo`. Add the string to `skills.concepts` only.

### Website links (languages and technologies only)

Every language and technology card links to an authoritative project,
documentation, or standards website in a new tab. Add its URL to
`lib/skill-links.ts` using the exact same label as the `skills` entry.

Prefer destinations in this order:

1. The project or language's official website
2. Official documentation maintained by the project
3. The governing standards body for standardized languages

Do not link to search results, third-party tutorials, or package mirrors.
`skillLinks` uses `satisfies Record<LinkedSkill, string>`, so TypeScript reports
any language or technology added to `lib/profile.ts` without a corresponding
link. Concepts remain non-clickable.

### After editing skills

1. Confirm the new card/chip on `/skills` in the right section, with the intended logo (not the letter fallback).
2. Open each new language / technology card and confirm it reaches the intended authoritative website.
3. Run `skills` in the home terminal — it dumps all three lists.

---

## Other fields that drift as your career changes

These are easy to forget because they are **not** derived from `workExperience` / `projects` / `skills`.

### `profile` in `lib/profile.ts`

| Field | Update when |
| --- | --- |
| `title` | Role branding changes (`Software Engineer`, intern, etc.) |
| `headline` | Year in school, school, or focus changes (`CS & Math junior` → senior, etc.) |
| `location` | You relocate, or you want the boot header to show intern city vs campus |
| `summary` | The bio no longer matches what you actually do |
| `education.dates` | Graduation window changes |
| `education.gpa` | You publish a new GPA (or stop showing it) |
| `education.coursework` | New relevant courses |
| `education.degree` / `school` | Major or college changes |
| `socials.*` | GitHub or LinkedIn URL changes |

`summary` / `headline` / `title` / `location` flow to the boot screen, about page, terminal intro, `whoami`, and `cat about.txt`. Coursework chips render on the about education card.

`EducationCard` chrome is hardcoded as `edu.log — penn-state`. Change that string in `components/about/EducationCard.tsx` if the school slug should change.

### Hardcoded metadata (does not read `profile`)

Keep these in sync when identity or headline companies change:

- `app/layout.tsx` — default title and the long description (`CS & Math junior at Penn State…`)
- `app/page.tsx` — home title (`Kyle Chiem — software engineer`)
- `app/experience/page.tsx` — company list in the description
- `app/projects/page.tsx` / `app/skills/page.tsx` / `app/blog/page.tsx` — only if the one-line pitch is stale
- `components/desktop/DesktopShell.tsx` — `sr-only` desktop heading

Home and about **descriptions** do use `profile.summary`. The root layout description does **not**.

### Blog

New posts go in `lib/blog.ts` (not Markdown files). Set `published: true` to show them. Dates are `YYYY-MM-DD`. The stub post in that file already describes the shape. Blog windows and the terminal `blog` command follow `getPublishedPosts()`.

---

## Checklist

Copy this when landing a change:

- [ ] Object inserted at the correct reverse-chronological start-date index (not blindly prepended/appended)
- [ ] Dates, bullets, and chip casing match neighboring entries
- [ ] Unique `company` (experience) or `name` (project)
- [ ] New advertised languages/technologies added to the correct `skills` array
- [ ] Matching logo in `SkillLogo.tsx` (simple-icons or `public/skills/`) — no letter placeholder
- [ ] Official website mapping in `lib/skill-links.ts` for every new language / technology
- [ ] New concepts added to `skills.concepts` if they are part of how you describe your work
- [ ] `profile.title` / `headline` / `summary` / `location` / education still accurate
- [ ] Hardcoded metadata in `app/layout.tsx`, `app/page.tsx`, and `app/experience/page.tsx` still accurate
- [ ] Spot-check `/experience`, `/projects`, `/skills`, and the matching terminal commands (`experience`, `projects`, `skills`)
