import { describe, test, expect } from "bun:test";
import { SILVER_PALACE } from "./silverpalace";

describe("SILVER_PALACE", () => {
    test("uses the verified Elementa endpoints", () => {
        expect(SILVER_PALACE.apiBaseUrl).toBe("https://silverpalace.elementagames.com/server/index.php");
        expect(SILVER_PALACE.exchangePath).toBe("/gift/exchange");
        expect(SILVER_PALACE.historyPath).toBe("/gift/history");
    });

    test("applies the same code format rule as the official page", () => {
        expect(SILVER_PALACE.codePattern.test("ABC123")).toBe(true);
        expect(SILVER_PALACE.codePattern.test("abc123")).toBe(false);
        expect(SILVER_PALACE.codePattern.test("ABC")).toBe(false);
    });
});
