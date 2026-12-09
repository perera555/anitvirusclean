/**
 * VirusGuard scan engine — runs in the browser AND on the server (Web APIs only).
 *
 * Principle: NEVER delete the user's file. We locate the malicious part,
 * cut out only that part, and produce a repaired copy. If a threat sits
 * inside a binary (or a text file we can't decode losslessly) we cannot
 * repair it safely, so it is reported as "quarantined" and left untouched.
 *
 * Detection layers:
 *  1. Whole-file SHA-256 hash list (known malware samples).
 *  2. Signatures: exact text patterns (EICAR + admin-defined).
 *  3. Heuristics: regex rules for injected/obfuscated code in scripts,
 *     web pages and PHP files.
 */

export type Severity = "low" | "medium" | "high" | "critical";
export type ScanStatus = "clean" | "cleaned" | "quarantined";

export interface Threat {
  name: string;
  type: "signature" | "heuristic" | "hash";
  severity: Severity;
  description: string;
  removed: boolean;
  /** Path of the infected file inside a scanned folder. */
  file?: string;
}

export interface SignatureDef {
  name: string;
  kind: "text" | "sha256";
  value: string;
  severity: Severity;
}

export interface ScanResult {
  fileName: string;
  size: number;
  sha256: string;
  status: ScanStatus;
  threats: Threat[];
  durationMs: number;
  /** Repaired bytes when status === "cleaned". */
  cleaned?: Uint8Array;
}

interface Rule {
  name: string;
  severity: Severity;
  description: string;
  pattern: RegExp;
  /** "line" rules match a whole line; the line break is removed with it. */
  removal?: "line";
  heuristic?: boolean;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const EICAR = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

const SIGNATURES: Rule[] = [
  {
    name: "EICAR-Test-File",
    severity: "low",
    description: "Industry-standard harmless antivirus test string.",
    pattern: new RegExp(escapeRe(EICAR), "g"),
  },
];

const HEURISTICS: Rule[] = [
  {
    name: "JS.Obfuscated.EvalDecode",
    severity: "high",
    description: "Script that decodes hidden code and executes it (eval + atob/unescape/fromCharCode).",
    pattern: /<script\b[^>]*>[^<]*?\beval\s*\(\s*(?:atob|unescape|String\.fromCharCode|decodeURIComponent)\s*\([\s\S]*?<\/script>/gi,
  },
  {
    name: "HTML.HiddenIframe.Injector",
    severity: "high",
    description: "Invisible iframe that silently loads another site (drive-by download).",
    pattern: /<iframe\b[^>]*(?:width\s*=\s*["']?0|height\s*=\s*["']?0|display\s*:\s*none|visibility\s*:\s*hidden)[^>]*>\s*(?:<\/iframe>)?/gi,
  },
  {
    name: "JS.CryptoMiner",
    severity: "medium",
    description: "Browser crypto-mining script that steals CPU power.",
    pattern: /<script\b[^>]*>[^<]*?(?:CoinHive\.Anonymous|CryptoLoot|deepMiner\.Anonymous)[\s\S]*?<\/script>|<script\b[^>]*src\s*=\s*["'][^"']*(?:coinhive|cryptoloot|coin-hive|minero\.cc)[^"']*["'][^>]*>\s*<\/script>/gi,
  },
  {
    name: "PHP.Backdoor.EvalBase64",
    severity: "critical",
    description: "PHP web-shell that runs hidden base64/gzip-encoded code.",
    pattern: /^.*\b(?:eval|assert)\s*\(\s*(?:base64_decode|gzinflate|str_rot13|gzuncompress)\s*\(.*$/gim,
    removal: "line",
  },
  {
    name: "PHP.WebShell.RequestExec",
    severity: "critical",
    description: "PHP code that executes commands sent from a browser request.",
    pattern: /^.*\b(?:system|shell_exec|passthru|exec|popen)\s*\(\s*\$_(?:GET|POST|REQUEST|COOKIE)\b.*$/gim,
    removal: "line",
  },
  {
    name: "PS.EncodedCommand.Dropper",
    severity: "high",
    description: "Hidden PowerShell launcher using an encoded command (common malware dropper).",
    pattern: /^.*powershell(?:\.exe)?\b[^\n]*\s-(?:e|enc|encodedcommand)\s+[A-Za-z0-9+/=]{20,}.*$/gim,
    removal: "line",
  },
  {
    name: "PS.DownloadExecute",
    severity: "high",
    description: "Downloads a remote script and runs it immediately.",
    pattern: /^.*(?:IEX|Invoke-Expression)\s*\(?\s*\(?\s*New-Object\s+(?:System\.)?Net\.WebClient\)?\.Download(?:String|File).*$/gim,
    removal: "line",
  },
  {
    name: "VBS.ShellRun.Downloader",
    severity: "high",
    description: "VBScript/macro that downloads and runs programs via WScript.Shell.",
    pattern: /^.*CreateObject\(\s*["'](?:WScript\.Shell|MSXML2\.XMLHTTP|Microsoft\.XMLHTTP)["']\s*\)\s*\.(?:Run|Exec|Open)\b.*$/gim,
    removal: "line",
  },
  {
    name: "Shell.CurlPipeBash",
    severity: "medium",
    description: "Shell script that pipes a downloaded script straight into a shell.",
    pattern: /^.*(?:curl|wget)\s[^\n|]*\|\s*(?:sudo\s+)?(?:ba|z)?sh\b.*$/gim,
    removal: "line",
  },
].map((r) => ({ ...r, heuristic: true }) as Rule);

/** Known-bad whole-file hashes (sha256). */
const KNOWN_BAD_HASHES: Record<string, string> = {
  "275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f": "EICAR-Test-File (exact)",
  "131f95c51cc819465fa1797f6ccacf9d494aaaff46fa3eac73ae63ffbdfd8267": "EICAR-Test-File (exact, newline)",
};

/** File kinds that are text and can be edited without corrupting them. */
const TEXT_EXT =
  /\.(txt|html?|xhtml|svg|xml|js|mjs|cjs|ts|jsx|tsx|json|php\d?|phtml|ps1|psm1|bat|cmd|vbs|vbe|wsf|hta|sh|bash|zsh|py|rb|pl|css|md|csv|ini|cfg|conf|yml|yaml|htaccess)$/i;

/** Heuristic regexes on huge text files are slow; signatures still run. */
const MAX_HEURISTIC_BYTES = 5 * 1024 * 1024;

export const ENGINE_INFO = {
  version: "2.0.0",
  signatures: SIGNATURES.length + Object.keys(KNOWN_BAD_HASHES).length,
  heuristics: HEURISTICS.length,
};

/** Plain-language remedy shown to the user for each threat family. */
const REMEDIES: [RegExp, string][] = [
  [/^EICAR/i, "Harmless test file — nothing to worry about. The test string was removed."],
  [/^PHP\./i, "Your website was hacked. Change your hosting, FTP and admin passwords, update the CMS and its plugins, then re-scan the whole site folder."],
  [/^PS\.|^VBS\.|^Shell\./i, "A script tried to download and run malware. Don't run scripts from unknown sources, and run a Full Scan to check Downloads and Desktop."],
  [/^HTML\.|^JS\./i, "Malicious code was injected into a web page or script. Re-scan the whole site folder and change your website passwords."],
];
const DEFAULT_REMEDY =
  "Don't open or run this file. VirusGuard kept your original. If it's a program, delete it yourself and download a fresh copy from the official website.";

export function remedyFor(threat: Pick<Threat, "name" | "removed">) {
  if (!threat.removed) return DEFAULT_REMEDY;
  return REMEDIES.find(([re]) => re.test(threat.name))?.[1] ?? "The malicious code was cut out and the rest of the file was kept.";
}

export async function sha256Hex(bytes: Uint8Array) {
  const digest = await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Decode as UTF-8 only if it round-trips exactly; otherwise we must not rewrite it. */
function decodeLossless(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}

function looksText(bytes: Uint8Array, name: string) {
  if (TEXT_EXT.test(name)) return true;
  const n = Math.min(bytes.length, 8000);
  for (let i = 0; i < n; i++) if (bytes[i] === 0) return false;
  return true;
}

export async function scanBytes(
  bytes: Uint8Array,
  fileName: string,
  custom: SignatureDef[] = [],
): Promise<ScanResult> {
  const t0 = performance.now();
  const sha256 = await sha256Hex(bytes);
  const threats: Threat[] = [];

  const utf8 = looksText(bytes, fileName) ? decodeLossless(bytes) : null;
  const editable = utf8 !== null;
  // Binary (or non-UTF-8) content: windows-1252 view, used for matching only, never written back.
  let content = utf8 ?? new TextDecoder("windows-1252").decode(bytes);
  let modified = false;

  const rules: Rule[] = [
    ...SIGNATURES,
    ...custom
      .filter((c) => c.kind === "text" && c.value.length >= 4)
      .map<Rule>((c) => ({
        name: c.name,
        severity: c.severity,
        description: "Custom signature added by administrator.",
        pattern: new RegExp(escapeRe(c.value), "g"),
      })),
    ...(editable && bytes.length <= MAX_HEURISTIC_BYTES ? HEURISTICS : []),
  ];

  for (const rule of rules) {
    rule.pattern.lastIndex = 0;
    if (!rule.pattern.test(content)) continue;
    rule.pattern.lastIndex = 0;
    if (editable) {
      const re =
        rule.removal === "line"
          ? new RegExp(rule.pattern.source + "(?:\\r\\n|\\n|\\r)?", rule.pattern.flags)
          : rule.pattern;
      content = content.replace(re, "");
      modified = true;
    }
    threats.push({
      name: rule.name,
      type: rule.heuristic ? "heuristic" : "signature",
      severity: rule.severity,
      description: rule.description,
      removed: editable,
    });
  }

  const hashHit =
    KNOWN_BAD_HASHES[sha256] ??
    custom.find((c) => c.kind === "sha256" && c.value.toLowerCase() === sha256)?.name;
  if (hashHit && !threats.some((t) => t.type === "signature")) {
    threats.push({
      name: hashHit,
      type: "hash",
      severity: "high",
      description: "Whole file matches a known malware sample.",
      removed: false,
    });
  }

  let status: ScanStatus = "clean";
  let cleaned: Uint8Array | undefined;
  if (threats.length) {
    if (modified && threats.every((t) => t.removed)) {
      cleaned = new TextEncoder().encode(content);
      status = "cleaned";
    } else {
      status = "quarantined";
    }
  }

  return {
    fileName,
    size: bytes.length,
    sha256,
    status,
    threats,
    durationMs: Math.round(performance.now() - t0),
    cleaned,
  };
}
