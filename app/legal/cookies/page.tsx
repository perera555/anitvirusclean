import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Cookie Policy · VirusGuard 2026" };

export default function Cookies() {
  const L = LEGAL;
  return (
    <>
      <h1>Cookie Policy</h1>
      <p className="meta">Version {L.version} · Effective {L.effectiveDate}</p>

      <p>
        {L.product} uses only what is strictly necessary to work. We do not use advertising, analytics or tracking cookies, so we
        don&apos;t need to ask for cookie consent.
      </p>

      <table>
        <thead>
          <tr><th>Name</th><th>Type</th><th>Purpose</th><th>Duration</th></tr>
        </thead>
        <tbody>
          <tr><td><code>avc_session</code></td><td>Cookie, strictly necessary</td><td>Keeps you signed in (signed and HTTP-only)</td><td>7 days</td></tr>
          <tr><td><code>vg-cookie-notice</code></td><td>Local storage</td><td>Remembers that you closed the cookie notice</td><td>Until cleared</td></tr>
          <tr><td>App cache</td><td>Service worker cache</td><td>Lets the installed app open offline</td><td>Until updated or cleared</td></tr>
        </tbody>
      </table>

      <h2>Managing cookies</h2>
      <p>
        You can delete cookies in your browser settings. If you delete <code>avc_session</code> you will be signed out. Scanning works
        without an account.
      </p>

      <h2>Contact</h2>
      <p>{L.contactEmail}</p>
    </>
  );
}
