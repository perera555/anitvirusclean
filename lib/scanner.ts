import "server-only";
import { createHash } from "crypto";
import type { CustomSignature, ScanStatus, Threat } from "./db";

/**
 * AntivirusClean scan engine.
 *
 * Principle: NEVER delete the user's file. We locate the malicious part,
 * cut out only that part, and hand back a repaired copy. If a threat sits
 * inside a binary we cannot safely repair, the file is reported as
 * "quarantined" (left untouched, flagged) instead of being destroyed.
 *
 * Detection layers:
 *  1. Whole-file SHA-256 hash list (known malware samples).
 *  2. Signatures: exact byte/text patterns (EICAR + admin-defined).
 *  3. Heuristics: regex rules for common injected/obfuscated code in
 *     scripts, web pages, documents and PHP files.
 */

interface Rule {
  name: string;
  severity: Threat["severity"];
  description: string;
  pattern: RegExp;
  /** How to cut the threat out. Defaults to removing the matched text. */
  removal?: "match" | "line";
}

const EICAR =
  "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

const SIGNATURES: Rule[] = [
  {
    name: "EICAR-Test-File",
    severity: "low",
    description: "Industry-standard harmless antivirus test string.",
    pattern: new RegExp(EICAR.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"),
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
    pattern: /<script\b[^>]*>[^<]*?(?:CoinHive\.Anonymous|coinhive\.min\.js|CryptoLoot|deepMiner\.Anonymous)[\s\S]*?<\/script>|<script\b[^>]*src\s*=\s*["'][^"']*(?:coinhive|cryptoloot|coin-hive|minero\.cc)[^"']*["'][^>]*>\s*<\/script>/gi,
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
];

/** File kinds whose text we can safely edit without corrupting them. */
const TEXT_EXT =
  /\.(txt|html?|xhtml|svg|xml|js|mjs|cjs|ts|jsx|tsx|json|php\d?|phtml|ps1|psm1|bat|cmd|vbs|vbe|wsf|hta|sh|bash|zsh|py|rb|pl|css|md|csv|ini|cfg|conf|yml|yaml|htaccess|com)$/i;

/** Known-bad whole-file hashes (sha256). EICAR files are listed as an example. */
const KNOWN_BAD_HASHES: Record<string, string> = {
  "275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f": "EICAR-Test-File (exact)",
  "131f95c51cc819465fa1797f6ccacf9d494aaaff46fa3eac73ae63ffbdfd8267": "EICAR-Test-File (exact, newline)",
};

export interface ScanResult {
  fileName: string;
  size: number;
  sha256: string;
  status: ScanStatus;
  threats: Threat[];
  durationMs: number;
  /** Repaired file (base64) when status === "cleaned". */
  cleanedBase64?: string;
  cleanedSha256?: string;
}

function isProbablyText(buf: Buffer, name: string) {
  if (TEXT_EXT.test(name)) return true;
  const sample = buf.subarray(0, 8000);
  return !sample.includes(0);
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function scanBuffer(
  buf: Buffer,
  fileName: string,
  custom: CustomSignature[] = [],
): ScanResult {
  const t0 = performance.now();
  const sha256 = createHash("sha256").update(buf).digest("hex");
  const threats: Threat[] = [];

  const text = isProbablyText(buf, fileName);
  // latin1 maps every byte 1:1 to a char so binaries survive the round trip.
  let content = buf.toString(text ? "utf8" : "latin1");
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
    ...(text ? HEURISTICS : []),
  ];

  for (const rule of rules) {
    rule.pattern.lastIndex = 0;
    if (!rule.pattern.test(content)) continue;
    rule.pattern.lastIndex = 0;
    const isHeuristic = HEURISTICS.includes(rule);
    // Only edit text files; editing bytes inside a binary could break it.
    const canRemove = text;
    if (canRemove) {
      // "line" rules match the whole line; either way only the bad part is cut.
      content = content.replace(rule.pattern, "");
      modified = true;
    }
    threats.push({
      name: rule.name,
      type: isHeuristic ? "heuristic" : "signature",
      severity: rule.severity,
      description: rule.description,
      removed: canRemove,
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
  let cleanedBase64: string | undefined;
  let cleanedSha256: string | undefined;

  if (threats.length) {
    const allRemoved = threats.every((t) => t.removed);
    if (allRemoved && modified) {
      // Tidy blank lines left behind by removed lines.
      content = content.replace(/\n{3,}/g, "\n\n");
      const cleaned = Buffer.from(content, text ? "utf8" : "latin1");
      cleanedBase64 = cleaned.toString("base64");
      cleanedSha256 = createHash("sha256").update(cleaned).digest("hex");
      status = "cleaned";
    } else {
      status = "quarantined";
    }
  }

  return {
    fileName,
    size: buf.length,
    sha256,
    status,
    threats,
    durationMs: Math.round(performance.now() - t0),
    cleanedBase64,
    cleanedSha256,
  };
}

export const MAX_FILE_BYTES = 4 * 1024 * 1024; // stays under Vercel's 4.5 MB body limit
export const ENGINE_INFO = {
  version: "1.0.0",
  signatures: SIGNATURES.length + Object.keys(KNOWN_BAD_HASHES).length,
  heuristics: HEURISTICS.length,
};
