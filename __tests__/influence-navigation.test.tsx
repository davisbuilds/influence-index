import assert from "node:assert/strict";
import test from "node:test";
import React, { type TransitionStartFunction } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { ArchiveNav } from "../src/components/influence/ArchiveNav";
import { CompareControls } from "../src/components/influence/CompareControls";

function currentSections(path: string) {
  const html = renderToStaticMarkup(<PathnameContext.Provider value={path}><ArchiveNav /></PathnameContext.Provider>);
  return [...html.matchAll(/<a\b([^>]*)>(.*?)<\/a>/g)]
    .filter(([, attributes]) => attributes.includes('aria-current="page"'))
    .map(([, , label]) => label);
}

function comparison() {
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={{} as AppRouterInstance}>
      <CompareControls left="sol-price" right="sam-walton"
        options={[{ slug: "sol-price", name: "Sol Price" }, { slug: "sam-walton", name: "Sam Walton" }]}>
        <p>Comparison</p>
      </CompareControls>
    </AppRouterContext.Provider>,
  );
  const openingTag = (className: string) => html.match(new RegExp(`<\\w+[^>]*class="${className}[^>]*>`))?.[0] ?? "";
  return {
    results: openingTag("compare-results"),
    content: openingTag("compare-content"),
    status: html.match(/<span[^>]*role="status"[^>]*>([^<]*)<\/span>/)?.[1],
  };
}

test("the masthead marks only the section being read as current", () => {
  assert.deepEqual(currentSections("/"), ["People"]);
  assert.deepEqual(currentSections("/people/paul-graham"), ["People"]);
  assert.deepEqual(currentSections("/themes"), ["Themes"]);
  assert.deepEqual(currentSections("/themes/designing-for-participants"), ["Themes"]);
  assert.deepEqual(currentSections("/timeline"), ["Timeline"]);
  assert.deepEqual(currentSections("/compare"), ["Compare"]);
  assert.deepEqual(currentSections("/about"), []);
});

test("a settled comparison is not marked as loading", () => {
  const { results, content, status } = comparison();
  assert.doesNotMatch(results, /data-pending/);
  assert.match(content, /aria-busy="false"/);
  assert.equal(status, "");
});

test("a comparison in flight is marked pending, busy, and announced", (t) => {
  // WHY: a static render never has a transition in flight, so the pending
  // state is supplied by replacing React's hook for this test.
  const pending = (): [boolean, TransitionStartFunction] => [true, () => undefined];
  t.mock.method(React, "useTransition", pending);
  const { results, content, status } = comparison();
  assert.match(results, /data-pending="true"/);
  assert.match(content, /aria-busy="true"/);
  assert.equal(status, "Loading comparison…");
});
