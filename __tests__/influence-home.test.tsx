import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import HomePage from "../src/app/(index)/page";
import { archive } from "../src/lib/influence/archive";

test("Influence Index homepage uses the current brand without retired Library links", () => {
  const html = renderToStaticMarkup(<HomePage />);
  assert.match(html, /The Influence Index/);
  assert.equal(html.includes("Compendium"), false, "homepage must use the current project name");
  assert.match(html, /href="\/people\/ben-thompson"/);
  assert.doesNotMatch(html, /href="\/(?:library|persona|category|template)(?:[/?"#])/);
});

test("the pixel title spells the site name", () => {
  const heading = renderToStaticMarkup(<HomePage />).match(/<span class="pixel-heading"[^>]*>(.*?)<\/svg>/)?.[1] ?? "";
  const rows = Array.from({ length: 16 }, () => Array<string>(77).fill("."));
  for (const [, x, y] of heading.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) rows[Number(y)][Number(x)] = "#";
  assert.deepEqual(rows.map((row) => row.join("")), [
    "#####.#...#.#####.......#####.#...#.#####.#.....#...#.#####.#...#..####.#####",
    "#####.#...#.#####.......#####.##..#.#####.#.....#...#.#####.##..#.#####.#####",
    "..#...#...#.#.............#...##..#.#.....#.....#...#.#.....##..#.#.....#....",
    "..#...#####.####..........#...#.#.#.####..#.....#...#.####..#.#.#.#.....####.",
    "..#...#...#.#.............#...#..##.#.....#.....#...#.#.....#..##.#.....#....",
    "..#...#...#.#####.......#####.#..##.#.....#####.#...#.#####.#..##.#####.#####",
    "..#...#...#.#####.......#####.#...#.#.....#####..###..#####.#...#..####.#####",
    ".............................................................................",
    ".............................................................................",
    "#####.#...#.####..#####.#...#................................................",
    "#####.##..#.#####.#####.#...#................................................",
    "..#...##..#.#...#.#......#.#.................................................",
    "..#...#.#.#.#...#.####....#..................................................",
    "..#...#..##.#...#.#......#.#.................................................",
    "#####.#..##.#####.#####.#...#..##............................................",
    "#####.#...#.####..#####.#...#..##............................................",
  ]);
});

test("the directory opens with the earliest first milestones first", () => {
  const people = new Map(archive.people.map((person) => [person.slug, person]));
  const listed = [...renderToStaticMarkup(<HomePage />).matchAll(/<a\b[^>]*class="person-card"[^>]*>/g)].map(([card]) => {
    const person = people.get(card.match(/href="\/people\/([^"]+)"/)?.[1] ?? "");
    assert.ok(person, card);
    return { slug: person.slug, id: person.id, firstYear: Math.min(...person.milestones.map((event) => event.year)) };
  });
  assert.equal(listed.length, archive.people.length);
  listed.slice(1).forEach((current, index) => {
    const previous = listed[index];
    const inOrder = previous.firstYear < current.firstYear ||
      (previous.firstYear === current.firstYear && previous.id < current.id);
    assert.ok(inOrder, `${previous.slug} (${previous.firstYear}) is listed before ${current.slug} (${current.firstYear})`);
  });
});

test("only the featured pair's portraits load eagerly", () => {
  const portraits = [...renderToStaticMarkup(<HomePage />).matchAll(/<img\b[^>]*>/g)].flatMap(([image]) => {
    const slug = image.match(/src="\/content\/influence\/([^"]+)\.webp"/)?.[1];
    return slug ? [{ slug, loading: image.match(/loading="([^"]+)"/)?.[1] }] : [];
  });
  const slugsLoading = (loading: string) => portraits.filter((portrait) => portrait.loading === loading).map(({ slug }) => slug);
  assert.deepEqual(slugsLoading("eager"), ["dee-hock", "jensen-huang"]);
  assert.deepEqual(slugsLoading("lazy").sort(), archive.people.map(({ slug }) => slug).sort());
});
