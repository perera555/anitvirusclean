import Link from "next/link";
import { LEGAL_DOCS } from "@/lib/legal";

export const metadata = { title: "Legal · VirusGuard 2026" };

export default function LegalIndex() {
  return (
    <>
      <h1>Legal documents</h1>
      <p>These documents explain your rights, our responsibilities, and how your data is handled.</p>
      <ul>
        {LEGAL_DOCS.map((d) => (
          <li key={d.slug}>
            <Link href={`/legal/${d.slug}`}>{d.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
