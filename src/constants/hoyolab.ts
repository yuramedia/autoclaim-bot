/**
 * Hoyolab API Constants
 * Configuration for Hoyolab API endpoints and headers
 */

import type { GameConfig } from "../types";

/** Hoyolab game API configurations */
export const HOYOLAB_GAMES: Record<string, GameConfig> = {
    genshin: {
        name: "Genshin Impact",
        url: "https://sg-hk4e-api.hoyolab.com/event/sol/sign",
        actId: "e202102251931481",
        bizName: "hk4e_global"
    },
    starRail: {
        name: "Honkai: Star Rail",
        url: "https://sg-public-api.hoyolab.com/event/luna/os/sign",
        actId: "e202303301540311",
        bizName: "hkrpg_global"
    },
    zenlessZoneZero: {
        name: "Zenless Zone Zero",
        url: "https://sg-public-api.hoyolab.com/event/luna/zzz/os/sign",
        actId: "e202406031448091",
        bizName: "nap_global",
        extraHeaders: {
            "x-rpc-signgame": "zzz"
        }
    },
    honkai3: {
        name: "Honkai Impact 3rd",
        url: "https://sg-public-api.hoyolab.com/event/mani/sign",
        actId: "e202110291205111",
        bizName: "bh3_global"
    },
    tearsOfThemis: {
        name: "Tears of Themis",
        url: "https://sg-public-api.hoyolab.com/event/luna/os/sign",
        actId: "e202308141137581",
        bizName: "nxx_global"
    },
    // Values verified from the live Petit Planet HoYoLAB check-in page:
    // act_id/biz from the signin URL, sign endpoint + x-rpc-signgame from the
    // page bundle (communityApiHost("hyg") + "/sign", preloadConfigs headers).
    petitPlanet: {
        name: "Petit Planet",
        url: "https://sg-act-public-api.hoyolab.com/event/luna/hyg/os/sign",
        actId: "e202611201450041",
        bizName: "hyg_global",
        extraHeaders: {
            "x-rpc-signgame": "hyg"
        },
        claimInBody: true,
        redeemMode: "risk"
    }
} as const;

/** Default headers for Hoyolab API requests */
export const HOYOLAB_HEADERS = {
    Accept: "application/json, text/plain, */*",
    "Accept-Encoding": "gzip, deflate, br",
    Connection: "keep-alive",
    "x-rpc-app_version": "2.34.1",
    "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "x-rpc-client_type": "4",
    Referer: "https://act.hoyolab.com/",
    Origin: "https://act.hoyolab.com"
} as const;

/** Base URLs for code redemption by game */
export const HOYOLAB_REDEEM_URLS: Record<string, string> = {
    genshin: "https://sg-hk4e-api.hoyolab.com",
    starRail: "https://sg-hkrpg-api.hoyolab.com",
    zenlessZoneZero: "https://public-operation-nap.hoyoverse.com",
    // Verified from https://planet.hoyoverse.com/en-us/redeem — the CDKEY widget
    // maps hyg_global to this API host (cdkey bundle: CDKEY_API_CONFIG).
    petitPlanet: "https://hyg-sdk-os.hoyoverse.com/common/apicdkey/api"
} as const;

/** Salt for Dynamic Secret generation */
export const HOYOLAB_DS_SALT = "6s25p5ox5y14umn1p61aqyyvbvvl3lrt";

/** API message fragments that mean the account has no character/role for a game. */
export const HOYOLAB_NO_ACCOUNT_PATTERNS = [
    "character info not found",
    "character not found",
    "no character",
    "account not found",
    "role not found"
] as const;
