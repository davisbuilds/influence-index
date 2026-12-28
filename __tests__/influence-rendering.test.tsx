import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import InfluenceProfile from "../src/app/(index)/people/[slug]/page";
import { SourceList, ViewTitle } from "../src/components/influence/ArchiveUI";
import { Milestones } from "../src/components/influence/ProfileContent";
import { archive } from "../src/lib/influence/archive";

async function profileHtml(slug: string) {
  return renderToStaticMarkup(await InfluenceProfile({ params: Promise.resolve({ slug }) }));
}

test("profiles render their sources and comparison link without retired one-pagers", async () => {
  const html = await profileHtml("paul-graham");
  assert.match(html, /Paul Graham/);
  assert.match(html, /Sources/);
  assert.match(html, /href="\/compare\?left=paul-graham"/);
  assert.doesNotMatch(html, /href="\/(?:library|persona|category|template)(?:[/?"#])/);
});

test("unknown profiles use the not found boundary", async () => {
  await assert.rejects(
    InfluenceProfile({ params: Promise.resolve({ slug: "not-a-profile" }) }),
    (error: unknown) => error instanceof Error && error.message.includes("NEXT_HTTP_ERROR_FALLBACK;404"),
  );
});

test("related field notes appear only on profiles a field note covers", async () => {
  const [note] = archive.themes;
  const covered = await profileHtml(note.people[0]);
  assert.match(covered, /Related field notes/);
  assert.ok(covered.includes(`href="/themes/${note.slug}"`), note.slug);

  const uncovered = archive.people.find(({ slug }) => !archive.themes.some((theme) => theme.people.includes(slug)));
  assert.ok(uncovered, "expected a profile outside every field note");
  const html = await profileHtml(uncovered.slug);
  assert.doesNotMatch(html, /Related field notes/);
  assert.doesNotMatch(html, /href="\/themes\//);
});

test("profiles show each milestone under its recorded date", () => {
  const fixture = "__tests__/fixtures/milestone-dates.json";
  const recorded: Record<string, string[] | undefined> = JSON.parse(readFileSync(fixture, "utf8"));
  const shown: Record<string, string[] | undefined> = Object.fromEntries(archive.people.map((person) => [
    person.slug,
    [...renderToStaticMarkup(<Milestones person={person} />).matchAll(/class="event-year"[^>]*>([^<]*)</g)].map(([, date]) => date),
  ]));
  const listed = (dates?: string[]) => dates?.join(", ") ?? "no profile";
  const differences = [...new Set([...Object.keys(recorded), ...Object.keys(shown)])]
    .filter((slug) => listed(recorded[slug]) !== listed(shown[slug]))
    .map((slug) => `${slug}: recorded ${listed(recorded[slug])}; shown ${listed(shown[slug])}`);
  assert.ok(differences.length === 0,
    `Milestone dates differ from ${fixture}. Correct the archive, or update the record when the change is intended:\n${differences.join("\n")}`);
});

test("view titles show an intro paragraph only when one is given", () => {
  assert.match(renderToStaticMarkup(<ViewTitle title="Timeline" intro="Trace milestones." />),
    /<h1>Timeline<\/h1><p>Trace milestones\.<\/p>/);
  assert.doesNotMatch(renderToStaticMarkup(<ViewTitle title="Field note" />), /<p\b/);
});

test("source lists show each URL once", () => {
  const html = renderToStaticMarkup(<SourceList sources={[
    { label: "One", url: "https://example.com/source" },
    { label: "Same source", url: "https://example.com/source" },
    { label: "Two", url: "https://example.com/other" },
  ]} />);
  assert.equal((html.match(/href="https:\/\/example.com\/source"/g) ?? []).length, 1);
  assert.match(html, /href="https:\/\/example.com\/other"/);
  assert.match(html, />One </);
  assert.doesNotMatch(html, /Same source/);
});

test("profile source lists keep each source's own label when a quote or fact reuses its URL", async () => {
  const replaced: string[] = [];
  for (const person of archive.people) {
    const html = await profileHtml(person.slug);
    const list = html.slice(html.lastIndexOf('<ul class="sources">'));
    for (const { label } of person.sources) {
      if (!list.includes(renderToStaticMarkup(<>{label}</>))) replaced.push(`${person.slug}: ${label}`);
    }
  }
  assert.deepEqual(replaced, []);
});
