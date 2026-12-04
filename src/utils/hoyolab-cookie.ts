/**
 * Normalize raw HoYoLAB cookie input.
 *
 * Supports ordinary `name=value; ...` headers and Netscape HTTP Cookie File
 * exports (Cookie Editor's Netscape format). Netscape rows are converted into
 * a `name=value; ...` header string, keeping only cookies used by HoYoLAB.
 */

export type HoyolabCookieFormat = "cookie" | "netscape";

export interface NormalizedHoyolabCookieInput {
    format: HoyolabCookieFormat;
    token: string;
}

const HOYOLAB_COOKIE_NAMES = new Set([
    "ltoken",
    "ltoken_v2",
    "ltuid",
    "ltuid_v2",
    "ltmid",
    "ltmid_v2",
    "cookie_token",
    "cookie_token_v2",
    "account_id",
    "account_id_v2",
    "account_mid",
    "account_mid_v2",
    "stoken",
    "stoken_v2",
    "mid"
]);

const HOST_SUFFIXES = ["hoyolab.com", "mihoyo.com", "hoyoverse.com"];

function isHoYoDomain(domain: string): boolean {
    const host = domain
        .toLowerCase()
        .replace(/^#HttpOnly_/i, "")
        .replace(/^\./, "");
    return HOST_SUFFIXES.some(suffix => host === suffix || host.endsWith(`.${suffix}`));
}

function isNetscapeCookieRow(parts: string[]): boolean {
    if (parts.length < 7) return false;
    const [, includeSubdomains, , , expires, name] = parts;
    if (!includeSubdomains || !/^(TRUE|FALSE)$/i.test(includeSubdomains)) return false;
    if (!expires || !/^\d+$/.test(expires)) return false;
    return Boolean(name);
}

function parseNetscapeCookieLine(line: string): [string, string] | null {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("# ")) return null;
    if (trimmed === "# Netscape HTTP Cookie File") return null;

    const parts = trimmed.split("\t").map(part => part.trim());
    if (!isNetscapeCookieRow(parts)) return null;

    const [domain] = parts;
    if (!domain || !isHoYoDomain(domain)) return null;

    const name = parts[5]!;
    const value = parts.slice(6).join("\t").trim();
    if (!HOYOLAB_COOKIE_NAMES.has(name)) return null;
    return [name, value];
}

export function normalizeHoyolabCookieInput(input: string): NormalizedHoyolabCookieInput {
    const raw = input.trim().replace(/^\uFEFF/, "");
    const cookies = new Map<string, string>();
    let sawNetscapeRow = false;

    for (const line of raw.split(/\r?\n/)) {
        const parsed = parseNetscapeCookieLine(line);
        if (!parsed) continue;
        sawNetscapeRow = true;
        const [name, value] = parsed;
        // Last duplicate wins, matching browser-style latest-cookie behavior.
        cookies.delete(name);
        cookies.set(name, value);
    }

    if (!sawNetscapeRow) {
        return { format: "cookie", token: raw };
    }

    const token = [...cookies].map(([name, value]) => `${name}=${value};`).join(" ");
    return { format: "netscape", token };
}
