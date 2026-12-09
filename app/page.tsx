import Link from "next/link";
import Shield3D from "@/components/Shield3D";

const features = [
  { icon: "🧬", title: "Removes only the virus", text: "We cut out the infected code and give your file back repaired. Your photos, documents and scripts stay yours." },
  { icon: "🛡️", title: "3-layer detection", text: "Known-malware hashes, exact signatures and smart heuristics catch web-shells, droppers, miners and hidden iframes." },
  { icon: "🔒", title: "Private by design", text: "Scanning happens on your own device. Your files are never uploaded anywhere." },
  { icon: "💻", title: "Folder & Full Scan", text: "Scan a whole folder, Downloads, Desktop, Documents or a full drive, and auto-clean every infected file in place." },
  { icon: "💊", title: "Auto-updating remedies", text: "Fresh virus definitions download before every scan, and each threat comes with a clear remedy." },
  { icon: "📊", title: "Your history", text: "Create a free account to keep a record of every scan and every threat removed." },
  { icon: "💸", title: "100% free", text: "No trials, no ads, no credit card. Protection should be for everyone." },
];

const platforms = [
  { name: "Windows", icon: "🪟" },
  { name: "macOS", icon: "🍎" },
  { name: "Android", icon: "🤖" },
  { name: "iPhone & iPad", icon: "📱" },
  { name: "Linux", icon: "🐧" },
];

const steps = [
  { n: "1", title: "Pick files or folders", text: "Choose files on your phone, or whole folders and drives on your computer." },
  { n: "2", title: "We scan it", text: "Our engine checks it against signatures and behaviour rules." },
  { n: "3", title: "Get it back clean", text: "Download the repaired file. The virus is gone, your data is not." },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      {/* Hero */}
      <section className="grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
        <div>
          <span className="glass inline-flex items-center gap-2 !rounded-full px-4 py-1.5 text-xs text-white/80">
            <span className="pulse-dot h-2 w-2 rounded-full bg-safe" /> Real-time engine v1.0 · 2026 edition
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Kill the virus.
            <br />
            <span className="text-gradient">Keep your files.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-white/70">
            VirusGuard 2026 is a free antivirus scanner that safely removes malicious code from your files instead of
            deleting them — on any device with a browser.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/scan" className="btn-3d text-lg">
              Scan a file free
            </Link>
            <Link href="/register" className="btn-ghost">
              Create free account
            </Link>
          </div>
        </div>
        <div className="flex justify-center">
          <Shield3D size={300} />
        </div>
      </section>

      {/* Platforms */}
      <section className="glass flex flex-wrap items-center justify-center gap-x-10 gap-y-4 px-6 py-6">
        <span className="text-sm text-white/50">Works on</span>
        {platforms.map((p) => (
          <span key={p.name} className="flex items-center gap-2 font-medium">
            <span className="text-2xl">{p.icon}</span> {p.name}
          </span>
        ))}
      </section>

      {/* Steps */}
      <section className="py-20">
        <h2 className="text-center text-3xl font-bold md:text-4xl">
          Clean in <span className="text-gradient">3 steps</span>
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="glass tilt p-6">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan to-violet text-xl font-black text-black shadow-[0_8px_0_#3b1f7a]">
                {s.n}
              </div>
              <h3 className="mt-5 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-white/65">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="pb-20">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="glass tilt p-6">
              <div className="text-3xl">{f.icon}</div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-white/65">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Install */}
      <section className="glass mb-20 p-8 text-center md:p-12">
        <h2 className="text-2xl font-bold md:text-3xl">Install it like an app</h2>
        <p className="mx-auto mt-3 max-w-2xl text-white/65">
          On Android or desktop Chrome/Edge choose <b>Install app</b> from the browser menu. On iPhone/iPad tap{" "}
          <b>Share → Add to Home Screen</b>. On Mac Safari choose <b>File → Add to Dock</b>.
        </p>
        <Link href="/scan" className="btn-3d mt-8">
          Start scanning now
        </Link>
      </section>
    </div>
  );
}
