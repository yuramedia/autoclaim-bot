import { describe, test, expect } from "bun:test";
import { parseSilverPalacePayload } from "./silverpalace-payload";

describe("parseSilverPalacePayload", () => {
    test("extracts credentials and role from a copied Network payload", () => {
        const raw = JSON.stringify({
            channelToken: "token",
            channelName: "email",
            heiToken: "hei",
            passportId: 123,
            roleId: "9876543210",
            worldId: "976",
            code: "dummy",
            lang: "en-us",
            utm_source: "unknown"
        });

        expect(parseSilverPalacePayload(raw)).toEqual({
            credentials: { channelToken: "token", channelName: "email", heiToken: "hei", passportId: "123" },
            roleUid: "9876543210",
            worldId: "976"
        });
    });

    test("defaults missing channelName to email", () => {
        const raw = JSON.stringify({
            channelToken: "token",
            heiToken: "hei",
            passportId: "123",
            roleId: "9876543210",
            worldId: "976"
        });
        expect(parseSilverPalacePayload(raw).credentials.channelName).toBe("email");
    });

    test("rejects invalid JSON and missing fields", () => {
        expect(() => parseSilverPalacePayload("not-json")).toThrow("Payload is not valid JSON");
        expect(() => parseSilverPalacePayload(JSON.stringify({ channelToken: "x" }))).toThrow("missing required field");
    });

    test("rejects non-numeric role identifiers", () => {
        const raw = JSON.stringify({
            channelToken: "token",
            heiToken: "hei",
            passportId: "123",
            roleId: "abc",
            worldId: "976"
        });
        expect(() => parseSilverPalacePayload(raw)).toThrow("must be numeric");
    });
});
