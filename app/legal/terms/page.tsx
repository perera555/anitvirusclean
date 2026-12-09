import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Terms and Conditions · VirusGuard 2026" };

export default function Terms() {
  const L = LEGAL;
  return (
    <>
      <h1>Terms and Conditions</h1>
      <p className="meta">Version {L.version} · Effective {L.effectiveDate}</p>

      <p>
        These Terms govern your use of {L.product} (the &quot;Service&quot;), operated by {L.operator} (&quot;we&quot;, &quot;us&quot;). By using
        the Service or creating an account you agree to these Terms, the <Link href="/legal/eula">EULA</Link>, the{" "}
        <Link href="/legal/privacy">Privacy Policy</Link> and the <Link href="/legal/cookies">Cookie Policy</Link>.
      </p>

      <h2>1. The Service</h2>
      <p>
        {L.product} scans files and folders for known malicious code and, where it can do so safely, removes only the malicious part
        and keeps the rest of the file. Scanning on the website runs on your own device. The Service is currently free of charge.
      </p>

      <h2>2. No guarantee of detection</h2>
      <p>
        No antivirus product detects every threat. The Service is a tool to help you, not a guarantee that a file or device is safe.
        You remain responsible for keeping backups of your data and for the security of your devices.
      </p>

      <h2>3. Changes to your files</h2>
      <p>
        When you use Auto-clean or &quot;Remove virus&quot;, the Service edits files you have given it permission to edit. We recommend
        keeping the &quot;Keep a backup&quot; option on. Files that cannot be repaired safely are never deleted by the Service.
      </p>

      <h2>4. Accounts</h2>
      <ul>
        <li>You must give accurate information and keep your password secret.</li>
        <li>You must be at least 13 years old, or the minimum age required in your country.</li>
        <li>You can delete your account at any time from your dashboard.</li>
        <li>We may suspend accounts that break these Terms.</li>
      </ul>

      <h2>5. Acceptable use</h2>
      <p>You must not:</p>
      <ul>
        <li>use the Service to develop, test or distribute malware intended to harm others;</li>
        <li>attack, overload, scrape or try to gain unauthorised access to the Service;</li>
        <li>use the Service in breach of any law.</li>
      </ul>

      <h2>6. Intellectual property</h2>
      <p>
        The Service, its design, code and virus definitions belong to {L.operator} or its licensors. Your use of the software is
        licensed under the <Link href="/legal/eula">EULA</Link>. Your files remain yours.
      </p>

      <h2>7. Disclaimer and limitation of liability</h2>
      <p>
        The Service is provided &quot;as is&quot; and &quot;as available&quot;. To the maximum extent permitted by law, we are not liable for
        any loss of data, profits or business, or for indirect or consequential damages arising from use of the Service. Nothing in
        these Terms limits liability that cannot be limited by law.
      </p>

      <h2>8. Changes</h2>
      <p>
        We may update these Terms. If a change is material we will ask signed-in users to accept the new version before continuing.
      </p>

      <h2>9. Governing law</h2>
      <p>These Terms are governed by the laws of {L.jurisdiction}.</p>

      <h2>10. Contact</h2>
      <p>Questions: {L.contactEmail}</p>
    </>
  );
}
