# Backlog

Future-only gaps and opportunities worth revisiting. Capture recurring friction,
meaningful risk or cost, unresolved decisions, or concrete revisit triggers.
Fix simple, quick, or blocking issues inline when within the active task's scope.

## Conventions

- **Entry:** state **What** and **Why or evidence**. Add **Next** (a useful first
  action) or **Revisit when** (a concrete gate) where helpful; no fixed template
  is required.
- **Evidence:** date and source volatile claims. Support causal or performance
  claims with measurements, or label them **hypothesis, unmeasured**.
- **Delegation:** agents can execute entries directly. Recording a candidate does
  not expand the active task or select a roadmap priority. Use an issue when
  persistent discussion or coordination helps; no mandatory graduation step.
- **Ownership:** keep cross-repository work with the capability-owning repository.
  If an issue owns the details, retain only a useful linked summary here; avoid
  parallel checklists. Keep private evidence out of public entries and issues.
- **Closure:** reconcile affected entries as work lands. Remove resolved concerns,
  retain unresolved remainders, and preserve durable rationale in its owning
  reference. Roadmap records selected direction; Git and PRs hold routine shipped
  history. Revisit the broader list during prioritization or when stale entries
  impede work.

## Open

- **Comparison selector choice (decision).** What: each comparison selector is a
  native list of all 67 profiles in surname order, labelled first-name-first and
  ungrouped. Why: a long flat list slows choice, and type-ahead jumps by the first
  letter of the label, which does not follow the surname order (observed
  2026-12-16). Next: choose between field `<optgroup>`s, surname-first labels, or
  a searchable combobox. The last would need a component decision, not a new
  dependency by default.
- **Feedback for profile navigation.** What: directory, related, and timeline
  links use `prefetch={false}` and show no pending state after a click. Why:
  hypothesis, unmeasured, that cold profile loads can pass 400ms on the hosted
  deployment, so a click appears to do nothing. Next: measure click-to-render
  latency on the production alias; if the 75th percentile exceeds 400ms, choose
  between a `useLinkStatus` pending cue and viewport prefetch (a request-volume
  trade-off).
- **Browser checks against PR previews.** What: Vercel preview deployments
  redirect unauthenticated requests to SSO, so `PLAYWRIGHT_APP_BASE_URL` cannot
  target a PR preview (observed 2026-12-16). Why: interaction checks run only
  against local production builds. Next: decide whether to issue a
  protection-bypass token for automation, and where to store it.
