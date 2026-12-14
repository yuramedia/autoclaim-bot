/**
 * Silver Palace (Elementa Games) redemption types.
 * Endpoint details verified in issue #36 — no HoYoLAB assumptions.
 */

/** Elementa account credentials used by the gift redemption endpoint. */
export interface SilverPalaceCredentials {
    channelToken: string;
    channelName: string;
    heiToken: string;
    passportId: string;
}

/** Selected in-game character for a redemption. */
export interface SilverPalaceRole {
    roleUid: string;
    serverId: string;
    roleName?: string;
    serverName?: string;
}

/** Result of a redemption attempt. */
export interface SilverPalaceRedeemResult {
    success: boolean;
    message: string;
}

/** One entry from the Redemption History endpoint. */
export interface SilverPalaceHistoryEntry {
    id: number;
    code: string;
    roleId: string;
    worldId: string;
    createdAt: string;
}

/** Paginated Redemption History response. */
export interface SilverPalaceHistoryPage {
    list: SilverPalaceHistoryEntry[];
    total: number;
    page: number;
    limit: number;
}
