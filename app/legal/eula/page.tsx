import { LEGAL } from "@/lib/legal";

export const metadata = { title: "End User Licence Agreement · VirusGuard 2026" };

export default function Eula() {
  const L = LEGAL;
  return (
    <>
      <h1>End User Licence Agreement (EULA)</h1>
      <p className="meta">Version {L.version} · Effective {L.effectiveDate}</p>

      <p>
        This EULA is an agreement between you and {L.operator} for the {L.product} software, including the web app, the installable
        app (PWA), any desktop application, and virus definition updates (together, the &quot;Software&quot;).
      </p>

      <h2>1. Licence grant</h2>
      <p>
        We grant you a free, personal, non-exclusive, non-transferable, revocable licence to install and use the Software on devices
        you own or control, for personal or internal business use.
      </p>

      <h2>2. Restrictions</h2>
      <p>You must not:</p>
      <ul>
        <li>sell, rent, sublicense or redistribute the Software or its virus definitions;</li>
        <li>remove or change copyright or licence notices;</li>
        <li>use the Software or its definitions to build or improve malware, or to help malware evade detection;</li>
        <li>reverse engineer the Software, except where the law expressly allows it.</li>
      </ul>

      <h2>3. Updates</h2>
      <p>
        The Software downloads updated virus definitions automatically before scans, and may update itself. Updates are covered by
        this EULA unless they come with different terms.
      </p>

      <h2>4. Third-party components</h2>
      <p>
        The Software includes open-source components (such as Next.js, React and Zod) licensed under their own terms, mostly the MIT
        licence. Those licences apply to those components.
      </p>

      <h2>5. Ownership</h2>
      <p>The Software is licensed, not sold. {L.operator} keeps all rights not expressly granted to you.</p>

      <h2>6. Termination</h2>
      <p>
        This licence ends automatically if you break this EULA. You may end it at any time by uninstalling the Software and deleting
        your account.
      </p>

      <h2>7. Warranty and liability</h2>
      <p>
        The Software is provided &quot;as is&quot;, without warranty of any kind. The limitations of liability in the Terms and
        Conditions apply to this EULA.
      </p>

      <h2>8. Governing law</h2>
      <p>This EULA is governed by the laws of {L.jurisdiction}.</p>
    </>
  );
}
