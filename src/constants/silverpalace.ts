/**
 * Silver Palace (Elementa Games) redemption constants.
 * Values verified from the live gift page and its JS bundles (issue #36).
 */

export const SILVER_PALACE = {
    name: "Silver Palace",
    /** Same origin as the gift page; Fs(path) concatenates base + path. */
    apiBaseUrl: "https://silverpalace.elementagames.com/server/index.php",
    exchangePath: "/gift/exchange",
    historyPath: "/gift/history",
    /** Client-side validation used by the page: uppercase letters/digits, 4–32 chars. */
    codePattern: /^[A-Z0-9]{4,32}$/,
    defaultLang: "en-us",
    /** The page sends "unknown" when no UTM params are present. */
    utmDefault: "unknown"
} as const;
