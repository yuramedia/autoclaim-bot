/**
 * Hoyolab API Types
 * Type definitions for Hoyolab service interactions
 */

/** Result of a daily claim attempt */
export interface ClaimResult {
    success: boolean;
    game: string;
    message: string;
    alreadyClaimed?: boolean;
    /** Stable config key (e.g. `petitPlanet`) used for persistence, not the display name. */
    gameKey?: string;
    /** True when the account has no bound character/role for this game. */
    noAccount?: boolean;
}

/** Configuration for a Hoyolab game */
export interface GameConfig {
    name: string;
    url: string;
    actId: string;
    bizName: string;
    extraHeaders?: Record<string, string>;
    /** Send `act_id` (and role info when available) in the JSON body instead of only the query string. */
    claimInBody?: boolean;
    /**
     * Redeem API flow:
     * - `hyl` (default): `webExchangeCdkeyHyl` with a DS header (Genshin/HSR/ZZZ)
     * - `standard`: `webExchangeCdkey` without DS (site-verified for newer games)
     * - `risk`: `webExchangeCdkeyRisk` with platform/device params (site-verified for Petit Planet)
     */
    redeemMode?: "hyl" | "standard" | "risk";
}

/** Game account information from Hoyolab API */
export interface GameAccount {
    game_biz: string;
    region: string;
    game_uid: string;
    nickname: string;
    level: number;
    is_chosen?: boolean;
    region_name: string;
    is_official: boolean;
}

/** Token validation result */
export interface TokenValidation {
    valid: boolean;
    message: string;
}

/** Code redemption result */
export interface RedeemResult {
    success: boolean;
    message: string;
}
