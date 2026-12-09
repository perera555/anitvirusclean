import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Privacy Policy · VirusGuard 2026" };

export default function Privacy() {
  const L = LEGAL;
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="meta">Version {L.version} · Effective {L.effectiveDate}</p>

      <p>
        {L.operator} (&quot;we&quot;) is the controller of personal data processed by {L.product}. This policy explains what we
        collect, why, and your rights.
      </p>

      <h2>1. Your files stay on your device</h2>
      <p>
        When you scan on the website, files are read and scanned <b>inside your browser</b>. File contents are never uploaded to us.
        (Our separate scan API, if used directly by other clients, processes files in memory and does not store them.)
      </p>

      <h2>2. What we collect</h2>
      <table>
        <thead>
          <tr><th>Data</th><th>Why</th><th>Legal basis</th></tr>
        </thead>
        <tbody>
          <tr><td>Name, email, password (stored only as a secure hash)</td><td>To run your account</td><td>Contract</td></tr>
          <tr><td>Scan results: file or folder names, sizes, SHA-256 hashes, threat names, paths of infected files, date</td><td>Your scan history; improving detection; abuse prevention</td><td>Contract / legitimate interest</td></tr>
          <tr><td>Date and version of the legal terms you accepted</td><td>To prove consent</td><td>Legal obligation</td></tr>
          <tr><td>IP address (temporarily, for rate limiting)</td><td>Security against password guessing and spam</td><td>Legitimate interest</td></tr>
        </tbody>
      </table>
      <p>Scan results from visitors who are not signed in are stored without any account link.</p>

      <h2>3. What we do not do</h2>
      <ul>
        <li>We do not sell your data.</li>
        <li>We do not use advertising or tracking cookies.</li>
        <li>We do not upload or read the contents of your files.</li>
      </ul>

      <h2>4. Service providers</h2>
      <p>
        We use Vercel (hosting) and a managed PostgreSQL provider (database). They process data on our behalf and may store it outside
        your country, under appropriate safeguards.
      </p>

      <h2>5. Retention</h2>
      <p>
        Account data is kept until you delete your account. Scan history is kept for up to 12 months. When you delete your account,
        your profile and scan history are deleted.
      </p>

      <h2>6. Your rights</h2>
      <p>
        Depending on where you live (for example under the GDPR), you may have the right to access, correct, export or delete your
        data, and to object to processing. You can <b>export</b> or <b>delete</b> your data yourself from your{" "}
        <Link href="/dashboard">dashboard</Link>, or contact us at {L.contactEmail}. You can also complain to your data protection
        authority.
      </p>

      <h2>7. Security</h2>
      <p>
        Passwords are hashed with scrypt, sessions use signed, HTTP-only cookies, and traffic is encrypted with HTTPS.
      </p>

      <h2>8. Children</h2>
      <p>The Service is not directed at children under 13.</p>

      <h2>9. Changes</h2>
      <p>We will post changes here and ask signed-in users to accept material changes.</p>

      <h2>10. Contact</h2>
      <p>{L.contactEmail}</p>
    </>
  );
}
