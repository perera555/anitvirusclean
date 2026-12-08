export function ShieldIcon({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7af3ff" />
          <stop offset=".55" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#34f5a4" />
        </linearGradient>
      </defs>
      <path d="M32 4 8 13v17c0 15 10.4 26.5 24 30 13.6-3.5 24-15 24-30V13L32 4Z" fill="url(#sg)" opacity=".95" />
      <path d="M32 9.5 13 16.7V30c0 12 8.2 21.4 19 24.6 10.8-3.2 19-12.6 19-24.6V16.7L32 9.5Z" fill="#071022" opacity=".55" />
      <path d="m22 32 7 7 14-15" fill="none" stroke="#e6fbff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Pure-CSS 3D rotating shield with orbit rings (no WebGL, works on every device). */
export default function Shield3D({ fast = false, size = 260 }: { fast?: boolean; size?: number }) {
  return (
    <div className="scene float" style={{ width: size, height: size }}>
      <div className={`shield-3d ${fast ? "fast" : ""}`} style={{ width: size, height: size }}>
        <div className="ring" />
        <div className="ring" />
        <div className="ring" />
        <div className="core">
          <ShieldIcon size={size * 0.58} />
        </div>
      </div>
    </div>
  );
}
