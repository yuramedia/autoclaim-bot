import { describe, test, expect, mock } from "bun:test";
import { fetchWithTimeout, fetchJsonWithTimeout, fetchTextWithTimeout } from "./http";

describe("fetchWithTimeout", () => {
    test("uses a dedicated Bun.FetchSession and applies the abort timeout", async () => {
        const originalFetch = globalThis.fetch;
        const fakeFetch = mock(async (_url?: string | URL | Request, _init?: RequestInit) => new Response("ok"));
        globalThis.fetch = fakeFetch as unknown as typeof fetch;

        try {
            await fetchWithTimeout("https://example.com", { timeoutMs: 1234 });
            expect(fakeFetch).toHaveBeenCalledTimes(1);
            const [url, init] = fakeFetch.mock.calls[0] as [string, RequestInit & { session?: unknown }];
            expect(url).toBe("https://example.com");
            expect(init.signal).toBeInstanceOf(AbortSignal);
            expect(init.session).toBeInstanceOf(Bun.FetchSession);
        } finally {
            globalThis.fetch = originalFetch;
        }
    });

    test("fetchTextWithTimeout returns response text", async () => {
        const originalFetch = globalThis.fetch;
        globalThis.fetch = (async () => new Response("hello")) as unknown as typeof fetch;

        try {
            expect(await fetchTextWithTimeout("https://example.com/text")).toBe("hello");
        } finally {
            globalThis.fetch = originalFetch;
        }
    });

    test("fetchJsonWithTimeout parses JSON responses", async () => {
        const originalFetch = globalThis.fetch;
        globalThis.fetch = (async () => new Response('{"ok":true}')) as unknown as typeof fetch;

        try {
            expect(await fetchJsonWithTimeout<{ ok: boolean }>("https://example.com/json")).toEqual({ ok: true });
        } finally {
            globalThis.fetch = originalFetch;
        }
    });
});
