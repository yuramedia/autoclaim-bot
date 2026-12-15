import { describe, test, expect, mock, beforeEach } from "bun:test";

interface FakeResponse {
    data: Record<string, unknown>;
}

const http = {
    postResponse: { data: { code: 0, desc: "OK" } } as FakeResponse,
    lastUrl: "",
    lastBody: null as unknown,
    shouldThrow: "" as string
};

mock.module("axios", () => ({
    default: {
        create: () => ({
            post: async (url: string, body?: unknown) => {
                http.lastUrl = url;
                http.lastBody = body;
                if (http.shouldThrow) throw new Error(http.shouldThrow);
                return http.postResponse;
            }
        })
    }
}));

import { SilverPalaceService } from "./silverpalace";

const credentials = {
    channelToken: "channel-token",
    channelName: "official",
    heiToken: "hei-token",
    passportId: "12345"
};
const role = { roleUid: "2521321213", serverId: "7001" };

describe("SilverPalaceService.normalizeCode", () => {
    const service = new SilverPalaceService(credentials);

    test("uppercases, removes whitespace and truncates to 32 chars", () => {
        expect(service.normalizeCode("  abc 123 ")).toBe("ABC123");
        expect(service.normalizeCode("x".repeat(40))).toHaveLength(32);
    });
});

describe("SilverPalaceService.redeem", () => {
    let service: SilverPalaceService;

    beforeEach(() => {
        http.postResponse = { data: { code: 0, desc: "Redeemed successfully" } };
        http.lastUrl = "";
        http.lastBody = null;
        http.shouldThrow = "";
        service = new SilverPalaceService(credentials);
    });

    test("posts the verified endpoint with credentials, role and normalised code", async () => {
        const result = await service.redeem("testcode1", role);
        expect(result.success).toBe(true);
        expect(http.lastUrl).toBe("https://silverpalace.elementagames.com/server/index.php/gift/exchange");
        expect(http.lastBody).toMatchObject({
            ...credentials,
            roleId: "2521321213",
            worldId: "7001",
            code: "TESTCODE1",
            lang: "en-us",
            utm_source: "unknown",
            utm_medium: "unknown",
            utm_campaign: "unknown"
        });
    });

    test("rejects an invalid code format without an HTTP request", async () => {
        const result = await service.redeem("!!", role);
        expect(result.success).toBe(false);
        expect(result.message).toContain("Invalid code format");
        expect(http.lastUrl).toBe("");
    });

    test("surfaces the server description on failure", async () => {
        http.postResponse = { data: { code: 5, desc: "Code already used" } };
        const result = await service.redeem("VALIDCODE", role);
        expect(result.success).toBe(false);
        expect(result.message).toContain("Code already used");
    });

    test("returns a readable message on transport failure", async () => {
        http.shouldThrow = "Network error";
        const result = await service.redeem("VALIDCODE", role);
        expect(result.success).toBe(false);
        expect(result.message).toBe("Network error");
    });
});

describe("SilverPalaceService.getHistory", () => {
    beforeEach(() => {
        http.shouldThrow = "";
        http.lastUrl = "";
        http.postResponse = { data: { code: 0, data: { list: [], total: 0, page: 1, limit: 10 } } };
    });

    test("maps Redemption History entries without redeeming anything", async () => {
        http.postResponse = {
            data: {
                code: 0,
                data: {
                    list: [
                        { id: 1, code: "ABC123", role_id: "2521321213", world_id: "7001", created_at: "2026-01-01" }
                    ],
                    total: 1,
                    page: 1,
                    limit: 10
                }
            }
        };
        const service = new SilverPalaceService(credentials);
        const result = await service.getHistory(role, 1);

        expect(result.ok).toBe(true);
        expect(http.lastUrl).toBe("https://silverpalace.elementagames.com/server/index.php/gift/history");
        expect(result.history?.list[0]).toMatchObject({ id: 1, code: "ABC123", roleId: "2521321213" });
        expect(result.history?.total).toBe(1);
    });
});
