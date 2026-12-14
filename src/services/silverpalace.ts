/**
 * Silver Palace Service
 * Handles gift-code redemption via the Elementa Games endpoint documented in issue #36.
 * This is intentionally separate from the HoYoLAB service: different publisher,
 * different account system, different credentials.
 */

import axios, { type AxiosInstance } from "axios";
import { SILVER_PALACE } from "../constants";
import type {
    SilverPalaceCredentials,
    SilverPalaceHistoryPage,
    SilverPalaceRedeemResult,
    SilverPalaceRole
} from "../types";
import { logger } from "../core/logger";

/**
 * Service for redeeming Silver Palace codes with a user's own Elementa credentials.
 */
export class SilverPalaceService {
    private readonly client: AxiosInstance;
    private readonly credentials: SilverPalaceCredentials;

    /**
     * @param credentials - Elementa channel credentials (stored encrypted at rest)
     */
    constructor(credentials: SilverPalaceCredentials) {
        this.credentials = credentials;
        this.client = axios.create({
            timeout: 30000,
            headers: { "Content-Type": "application/json" }
        });
    }

    /**
     * Normalise a code the same way the official page does: uppercase, no whitespace, max 32 chars.
     * @param code - Raw user input
     * @returns Normalised code
     */
    normalizeCode(code: string): string {
        return code.toUpperCase().replace(/\s+/g, "").slice(0, 32);
    }

    /**
     * Redeem a code for the selected in-game character.
     * @param code - Redemption code
     * @param role - Character UID and server/world ID
     * @returns Success flag and server message
     */
    async redeem(code: string, role: SilverPalaceRole): Promise<SilverPalaceRedeemResult> {
        const normalized = this.normalizeCode(code);
        if (!SILVER_PALACE.codePattern.test(normalized)) {
            return { success: false, message: "Invalid code format (use 4–32 uppercase letters/digits)" };
        }

        const body = {
            ...this.credentials,
            roleId: role.roleUid,
            worldId: role.serverId,
            code: normalized,
            lang: SILVER_PALACE.defaultLang,
            utm_source: SILVER_PALACE.utmDefault,
            utm_medium: SILVER_PALACE.utmDefault,
            utm_campaign: SILVER_PALACE.utmDefault
        };
        const url = `${SILVER_PALACE.apiBaseUrl}${SILVER_PALACE.exchangePath}`;

        try {
            const response = await this.client.post(url, body);
            const data = response.data;

            if (data?.code === 0) {
                return { success: true, message: data.desc || "Redeemed successfully" };
            }

            // Observed live during testing with partial/incomplete credentials.
            if (data?.code === -3) {
                return {
                    success: false,
                    message: "Verification failed — check Elementa credentials/role and re-run `/setup-silverpalace`."
                };
            }

            // The exact retcode semantics are not documented by Elementa; always
            // surface the server's own message instead of guessing a category.
            const detail = typeof data?.desc === "string" && data.desc ? ` (${data.desc})` : "";
            return { success: false, message: `Redemption failed${detail}` };
        } catch (error: unknown) {
            const err = error as { message?: string; response?: { status?: number } };
            logger.error({ msg: "[SilverPalace] redemption request failed", err: err.message });
            if (err.response?.status === 401 || err.response?.status === 403) {
                return { success: false, message: "Login expired — re-run `/setup-silverpalace`." };
            }
            return { success: false, message: err.message || "Request failed" };
        }
    }

    /**
     * Query Redemption History without redeeming anything.
     * @param role - Character whose history should be read
     * @param page - Page number (1-based)
     * @returns History page or an error message
     */
    async getHistory(
        role: SilverPalaceRole,
        page = 1
    ): Promise<{ ok: boolean; history?: SilverPalaceHistoryPage; message?: string }> {
        const body = {
            ...this.credentials,
            roleId: role.roleUid,
            worldId: role.serverId,
            page,
            lang: SILVER_PALACE.defaultLang
        };
        const url = `${SILVER_PALACE.apiBaseUrl}${SILVER_PALACE.historyPath}`;

        try {
            const response = await this.client.post(url, body);
            const data = response.data;

            if (data?.code !== 0) {
                return { ok: false, message: data?.desc || "Failed to load redemption history" };
            }

            const raw = data.data ?? {};
            const list = Array.isArray(raw.list) ? raw.list : [];
            return {
                ok: true,
                history: {
                    list: list.map((entry: Record<string, unknown>) => ({
                        id: Number(entry.id),
                        code: String(entry.code ?? ""),
                        roleId: String(entry.role_id ?? ""),
                        worldId: String(entry.world_id ?? ""),
                        createdAt: String(entry.created_at ?? "")
                    })),
                    total: Number(raw.total ?? list.length),
                    page: Number(raw.page ?? page),
                    limit: Number(raw.limit ?? 10)
                }
            };
        } catch (error: unknown) {
            const err = error as { message?: string };
            logger.error({ msg: "[SilverPalace] history request failed", err: err.message });
            return { ok: false, message: err.message || "Request failed" };
        }
    }
}
