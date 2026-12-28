"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type ReactNode } from "react";
import { compareHref } from "@/lib/influence/format";

export function CompareControls({ options, left, right, children }: {
  options: { slug: string; name: string }[]; left: string; right: string; children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selection, setSelection] = useOptimistic({ left, right });

  function choose(change: Partial<typeof selection>) {
    const next = { ...selection, ...change };
    startTransition(() => {
      setSelection(next);
      router.replace(compareHref(next.left, next.right), { scroll: false });
    });
  }

  return (
    <>
      <form className="compare-choices" action="/compare" aria-busy={isPending}>
        {([{ name: "left", label: "Profile A" }, { name: "right", label: "Profile B" }] as const).map(({ name, label }) => (
          <label key={name} className="compare-pick">
            <span className="micro">{label}</span>
            <select name={name} value={selection[name]} onChange={(event) => choose({ [name]: event.target.value })}>
              {options.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
            </select>
          </label>
        ))}
        <noscript><button type="submit" className="btn">Compare profiles</button></noscript>
      </form>
      <div className="compare-results" data-pending={isPending || undefined}>
        <span className="compare-status micro" role="status">{isPending ? "Loading comparison…" : ""}</span>
        <div className="compare-content" aria-busy={isPending}>{children}</div>
      </div>
    </>
  );
}
