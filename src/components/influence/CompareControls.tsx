"use client";

import { useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";
import { compareHref } from "@/lib/influence/format";

export function CompareControls({ options, left, right, children }: {
  options: { slug: string; name: string }[]; left: string; right: string; children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <>
      <form className="compare-choices" action="/compare" aria-busy={isPending}
        onChange={(event) => {
          const values = new FormData(event.currentTarget);
          startTransition(() => router.replace(compareHref(String(values.get("left")), String(values.get("right"))), { scroll: false }));
        }}>
        {([{ name: "left", value: left, label: "Profile A" }, { name: "right", value: right, label: "Profile B" }]).map(({ name, value, label }) => (
          <label key={name} className="compare-pick">
            <span className="micro">{label}</span>
            <select name={name} defaultValue={value}>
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
