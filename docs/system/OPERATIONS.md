# Operations

## Local Development

Use Node.js 24 and the pnpm version declared in `package.json`.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000`. No application environment variables, secrets,
database, or external content service are required.

## Verification

```bash
pnpm test           # Lint, comment ratchet, node:test unit tests, and dead-code check
pnpm build          # Type checking and production route generation
pnpm test:browser   # Build and run application journeys in installed Chrome
```

Lint, the comment ratchet, unit tests, dead-code checks, and build are the
pre-push gates. Run browser checks for UI/routing changes. CI runs the five
non-browser checks separately on pull requests to `main` and pushes to `main`;
`.github/workflows/ci.yml` owns its toolchain pins and behavior. Publication
hygiene and workflow security have their own workflows.
[Git policy](../project/GIT_HISTORY_POLICY.md) distinguishes CI execution from the
last observed branch-protection settings.

Unit tests check archive identity, assets, fields, finite milestone years, source
URL structure, and field-note references. They render pages and components to
static markup to check key links and not-found behavior, the pixel title, the
directory's default order, portrait loading, related field notes, the masthead's
current section, and the comparison's pending state. They compare the milestone
dates profiles display with `__tests__/fixtures/milestone-dates.json`, which
catches an unintended date edit and is not a fact check. `scripts/*.test.mjs`
run in the same command and cover the Chrome version guard and the dead-code
check itself. Unit tests do not fact-check the writing or exercise browser
interactions.

### Application Browser Verification

`pnpm test:browser` builds the app, then runs every `tests/*.spec.ts` through
`scripts/app-browser.config.ts` against a server it owns on port 3018. Set
`PLAYWRIGHT_APP_PORT` to use another port, for example when other local servers
occupy 3018: `PLAYWRIGHT_APP_PORT=4641 pnpm test:browser`. The suite uses the
installed-Chrome guard below, waits for readiness, and shuts down its server. An
existing process on the chosen port causes failure rather than reuse.
To inspect a separately started or deployed build, set `PLAYWRIGHT_APP_BASE_URL`
and invoke `pnpm exec playwright test --config scripts/app-browser.config.ts`;
that mode does not build, start, or stop the target. Establish which revision is
served before interpreting results.

`tests/influence.spec.ts` covers:

- Search, field filtering, empty results, recovery, and sorting.
- Navigation and profile sources/comparison links without retired Library links.
- Comparison selections surviving URL changes/reload and invalid-input defaults.
- Field-note links and timeline filters.
- Narrow mobile layouts without horizontal overflow.
- Retired Library routes/assets returning 404, with live Index page/portrait
  positive controls.

#### Interaction behavior map

These checks assert observable motion, sizing, and feedback behavior rather than
screenshots. Each was confirmed to fail on the build before its change. Run one
file with `pnpm exec playwright test --config scripts/app-browser.config.ts <file>`
after `pnpm build`.

| Behavior | Entry point | Check | Expected outcome |
| --- | --- | --- | --- |
| Directory portrait morphs into the profile portrait | Click a directory card on `/` | `tests/motion.spec.ts` | `::view-transition-group(portrait-<slug>)` runs 300–450ms on the ease-out token; other portraits do not linger |
| Reduced motion removes movement | Same flow and profile entrance with `prefers-reduced-motion: reduce` | `tests/motion.spec.ts` | No view-transition animation has a duration; profile entrance animation is `none` |
| Profile sources reveal from the summary | Open **Sources** on `/people/<slug>` | `tests/motion.spec.ts` | `clip-path` wipes from `inset(0 0 100% 0)` with no opacity fade, leaves no clip afterwards, and is static under reduced motion |
| Touch targets reach 44px | Every archive route at 375px with touch emulation (`pointer: coarse`), profile Sources open | `tests/targets.spec.ts` | Every standalone link, button, select, summary, and the search field's label is at least 44×44px; inline links in prose are exempt |
| Larger targets still fit narrow screens | Same routes and emulation | `tests/targets.spec.ts` | No horizontal overflow |
| Desktop density is unchanged | `/` with a mouse (`pointer: fine`) | `tests/targets.spec.ts` | Field filters stay under 44px tall |
| A slow comparison is marked stale | Change a selector on `/compare` while the server response is held back by a Playwright route | `tests/feedback.spec.ts` | After a 120ms delay the old cards dim below 0.6 opacity, `aria-busy` is set, and a status reads "Loading comparison…"; all clear when the new profile renders |
| Reduced motion keeps the stale cue without fading | Same flow with `prefers-reduced-motion: reduce` | `tests/feedback.spec.ts` | Dims after the same delay with a zero-length transition |
| Search tolerates punctuation, apostrophes, and spacing | Type into the directory search on `/` | `tests/input.spec.ts`, `__tests__/influence-format.test.ts` | `Paul Graham,`, `graham-paul`, and padded upper-case input find one profile; straight and curly apostrophes match the same profiles |
| Search matches word starts, not letters inside words | Type `AI` or `JP Morgan` into the directory search on `/` | `tests/input.spec.ts`, `__tests__/influence-format.test.ts` | `AI` finds Sam Altman but not Socrates ("campaign"); spaced, dotted and joined initials all find J. P. Morgan |
| Empty results say what produced them | Search with no matches plus a field filter | `tests/input.spec.ts` | The empty state names the query and field |
| Comparison links accept case and spacing variants | Open `/compare?left=Paul-Graham&right=%20STEVE-JOBS%20` | `tests/input.spec.ts` | Redirects to the lowercase canonical URL with both profiles selected and no notice |
| Unknown comparison profiles are named | Open `/compare` with an unknown or repeated slug | `tests/input.spec.ts` | Defaults are shown with a notice naming the side, the value, and the profile shown instead |
| Changing a comparison keeps keyboard focus | Focus a selector on `/compare` and choose another profile | `tests/influence.spec.ts` | Focus stays on the selector after the new profile renders; Back restores both selections |

Playwright retains failure traces/screenshots in `test-results/` and an HTML
report in `playwright-report/`. Use `pnpm exec playwright show-report` to inspect
it. These generated directories are ignored by Git and lint. The browser-runtime
smoke command is a separate prerequisite check, not app coverage.

For presentation changes, also inspect screenshots at desktop and mobile widths.
Check focus visibility and the skip link, portrait loading, source-link context,
approximate/BCE dates, and readability of long profile/comparison content. The
suite samples these flows; it is not a full accessibility or editorial audit.

## Adding Content

1. Edit `src/lib/influence/archive.ts`, following `types.ts`. Use unique profile
   IDs/slugs, a valid field ID, and at least one finite, dated milestone. Use
   negative years for BCE and `approx` for approximate dates. Keep milestones
   chronologically ordered; profile pages preserve their input order. Record
   each profile's displayed dates in `__tests__/fixtures/milestone-dates.json`;
   unit tests fail while the archive and that record disagree.
2. Add a square portrait at `public/content/influence/<slug>.webp`. Record how
   illustrations were produced and confirm publication rights for any reference
   material. Preserve the generated-illustration disclosure in About and any
   profile-specific reconstruction note.
3. Supply profile sources, idea sources, quote URL/context, and fun-fact source.
   Check that the material supports each claim and attribution, including a
   translator where applicable. A source-shaped URL or green integrity test is
   not an editorial check.
4. Field notes refer to existing profile slugs. For slug changes, search notes,
   featured pairings, comparison defaults, links, and portrait paths together.
5. Run the checks above, then inspect the affected profile, directory, timeline,
   field note, and comparison in the browser.

Content changes require a rebuild. A build alone does not prove an asset exists;
unit tests check registered portraits and browser checks exercise their consumers.
The original Library content, asset directories, helper scripts, and viewer
packages are removed. Add new material through the Influence archive workflow.

## Deployment

Build and run as a standard Next.js app (`pnpm build`, then `pnpm start`), or use
the Next.js integration on Vercel. No application secrets are needed. Query-based
comparisons render on the server; preserve a Next.js runtime rather than using a
static-export deployment. Verify the deployed directory, profile, field note,
timeline, and comparison before claiming it is healthy.

### Vercel

The Vercel project is `influence-index` in the `davisbuilds-projects` team. It uses
Next.js and Node.js 24.x, with framework-default build/install commands and the
pnpm version pinned by `package.json`. No application secrets are required.

Vercel's Git integration is connected: it builds a preview deployment for every
pull request and deploys each commit on `main` to production. Merging a PR is
therefore a production deploy; confirm the PR head's preview deployment
succeeded before merging. Use the CLI below only for a deploy outside that flow.

From a clean checkout at the intended commit:

```bash
vc link --yes --project influence-index --scope davisbuilds-projects
vc deploy --dry --json
vc deploy --prod --yes --scope davisbuilds-projects
```

Review the dry-run file manifest before uploading. `.vercelignore` excludes local
browser reports and other verification output; CLI deployments do not inherit
all Git ignore rules. The CLI-created `.vercel/` project link and local environment
files stay untracked. See [Vercel's file-exclusion reference](https://vercel.com/docs/deployments/vercel-ignore).

After deployment, inspect its production aliases and source commit with `vc inspect`.
Run the application browser suite against the public production alias:

```bash
PLAYWRIGHT_APP_BASE_URL=https://REPLACE_WITH_PRODUCTION_HOST pnpm exec playwright test --config scripts/app-browser.config.ts
```

Use the actual alias reported by Vercel; a ready build is not proof that the
public URL or server-rendered comparison route works.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Profile or field note 404s | Archive slug, static params, and deployed build freshness. |
| Portrait missing | Exact archive slug, filename case, and `public/content/influence/`. |
| Compare selection differs on reload | `left`/`right` query values, valid slugs, and server-rendered defaults. |
| Browser server startup fails | The chosen port (3018 or `PLAYWRIGHT_APP_PORT`) must be free; stop only a process you own, pick another port, or use an explicit target. |
| Browser cannot launch | Installed Chrome, version guard, and optional executable override below. |
| Comment ratchet fails | Delete the new comment, or start it with `WHY:` when it records a non-obvious decision. After deleting comments, run `python3 scripts/check_comments.py --update`. |
| Dead-code check fails | Remove unused code, add a real consumer, or document a necessary exception in `scripts/dead-code-check.mjs`. |
| Milestone date test fails | Correct the archive date, or update `__tests__/fixtures/milestone-dates.json` when the change is intended and sourced. |
| Old persona/template URL 404s | Expected: those routes and their content have been retired. |

## Browser Runtime

Chromium projects use installed Google Chrome with a separate temporary Playwright
profile. Install Chrome before browser checks. `pnpm test:browser-runtime` tests
the version guard and an isolated DOM interaction; it does not load the app.
The version guard's own tests also run in `pnpm test:unit`, which needs no
browser.

`scripts/browser-runtime.cjs` owns the minimum Chrome version for CVE-2026-76024.
The bundled Chromium in the locked Playwright version is below that floor, so
there is no fallback to it. `PLAYWRIGHT_CHROME_EXECUTABLE_PATH` can select a
provisioned Chrome for Testing executable; its reported version must pass the
same guard. macOS uses Chrome's sandbox. No browser CI is configured; install and
update Chrome on the machine running the suite.

Revisit this temporary choice when a stable Playwright browser manifest includes
the fix; qualify it through consumer checks before changing back. This floor
addresses the named CVE, not all future browser advisories.

## Package-manager maintenance

The `packageManager` field selects pnpm 11.29.1 by exact version and authenticated
registry SHA-512. Its extraction, terminal-output and bundled-dependency security
fixes were qualified before the seven-day observation window ends on December
17, 2026 at 19:51 UTC. The 10,080-minute dependency quarantine and lifecycle build
permissions remain unchanged. CI derives the manager version from this field.
[Upstream release](https://github.com/pnpm/pnpm/releases/tag/v11.29.1).
