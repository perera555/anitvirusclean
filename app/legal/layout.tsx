import Link from "next/link";
import { LEGAL, LEGAL_DOCS } from "@/lib/legal";

export default function LegalLayout({ children }: LayoutProps<"/legal">) {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[220px_1fr]">
      <aside className="md:sticky md:top-24 md:self-start">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/40">Legal</p>
        <nav className="flex flex-wrap gap-2 md:flex-col">
          {LEGAL_DOCS.map((d) => (
            <Link key={d.slug} href={`/legal/${d.slug}`} className="rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white">
              {d.title}
            </Link>
          ))}
        </nav>
        <p className="mt-6 text-xs text-white/40">
          Version {LEGAL.version}
          <br />
          Effective {LEGAL.effectiveDate}
        </p>
      </aside>
      <article className="glass legal-prose p-6 md:p-10">{children}</article>
    </div>
  );
}
