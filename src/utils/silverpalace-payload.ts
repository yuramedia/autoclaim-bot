/**
 * Parse the JSON Request Payload copied from the Silver Palace
 * `/server/index.php/gift/exchange` request in browser DevTools.
 */

import type { SilverPalaceCredentials } from "../types";

/** Extracted credentials and role from a copied redeem payload. */
export interface ParsedSilverPalacePayload {
    credentials: SilverPalaceCredentials;
    roleUid: string;
    worldId: string;
}

/**
 * Parse and validate a pasted request payload.
 * @param raw - Raw JSON string copied from DevTools → Network → Payload
 * @returns Normalised credentials and role identifiers
 */
export function parseSilverPalacePayload(raw: string): ParsedSilverPalacePayload {
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        throw new Error("Payload bukan JSON yang valid. Salin seluruh isi tab Payload dari DevTools.");
    }

    if (!parsed || typeof parsed !== "object") {
        throw new Error("Payload harus berupa objek JSON.");
    }

    const data = parsed as Record<string, unknown>;
    const read = (key: string): string => {
        const value = data[key];
        if (typeof value === "string") return value.trim();
        if (typeof value === "number" && Number.isFinite(value)) return String(value);
        return "";
    };

    const credentials: SilverPalaceCredentials = {
        channelToken: read("channelToken"),
        channelName: read("channelName") || "email",
        heiToken: read("heiToken"),
        passportId: read("passportId")
    };
    const roleUid = read("roleId");
    const worldId = read("worldId");

    for (const [name, value] of Object.entries({ ...credentials, roleUid, worldId })) {
        if (!value) throw new Error(`Payload missing required field: ${name}`);
    }
    if (!/^\d+$/.test(roleUid) || !/^\d+$/.test(worldId)) {
        throw new Error("`roleId` dan `worldId` harus berupa angka.");
    }

    return { credentials, roleUid, worldId };
}
