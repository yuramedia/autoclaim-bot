import { describe, expect, test } from "bun:test";
import { normalizeHoyolabCookieInput } from "./hoyolab-cookie";

describe("normalizeHoyolabCookieInput", () => {
    test("converts a Netscape cookie-editor export into a cookie header string", () => {
        const input = [
            "# Netscape HTTP Cookie File",
            "# https://curl.se/docs/http-cookies.html",
            ".hoyolab.com\tTRUE\t/\tFALSE\t1893456000\tltoken_v2\tltoken-value",
            "#HttpOnly_.hoyolab.com\tTRUE\t/\tFALSE\t1893456000\tcookie_token_v2\tcookie-token-value",
            ".hoyolab.com\tTRUE\t/\tFALSE\t1893456000\taccount_id_v2\t12345",
            ".hoyolab.com\tTRUE\t/\tFALSE\t1893456000\tltuid_v2\t67890"
        ].join("\n");

        expect(normalizeHoyolabCookieInput(input)).toEqual({
            format: "netscape",
            token: "ltoken_v2=ltoken-value; cookie_token_v2=cookie-token-value; account_id_v2=12345; ltuid_v2=67890;"
        });
    });

    test("detects a Netscape export without the comment header", () => {
        const input = ".hoyolab.com\tTRUE\t/\tFALSE\t0\tcookie_token_v2\ttoken-value";

        expect(normalizeHoyolabCookieInput(input)).toEqual({
            format: "netscape",
            token: "cookie_token_v2=token-value;"
        });
    });

    test("keeps an ordinary cookie string unchanged", () => {
        const input = "ltoken_v2=abc123; ltuid_v2=456789; cookie_token_v2=xyz;";

        expect(normalizeHoyolabCookieInput(input)).toEqual({
            format: "cookie",
            token: input
        });
    });

    test("ignores cookie rows from unrelated domains", () => {
        const input = [
            ".hoyolab.com\tTRUE\t/\tFALSE\t0\tmid\tright-value",
            ".example.com\tTRUE\t/\tFALSE\t0\tmid\twrong-value",
            ".hoyolab.com\tTRUE\t/\tFALSE\t0\tcookie_token_v2\tright-token",
            ".example.com\tTRUE\t/\tFALSE\t0\tcookie_token_v2\twrong-token"
        ].join("\n");

        expect(normalizeHoyolabCookieInput(input).token).toBe("mid=right-value; cookie_token_v2=right-token;");
    });

    test("ignores comments, malformed rows, and unrelated cookies", () => {
        const input = [
            "# Netscape HTTP Cookie File",
            "not-a-cookie-row",
            ".hoyolab.com\tTRUE\t/\tFALSE\t0\tunrelated\tignored",
            ".hoyolab.com\tTRUE\t/\tFALSE\t0\tcookie_token_v2\tkept"
        ].join("\n");

        expect(normalizeHoyolabCookieInput(input).token).toBe("cookie_token_v2=kept;");
    });
});
