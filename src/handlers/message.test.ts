import { describe, test, expect, mock } from "bun:test";
import type { Message } from "discord.js";
import { handleMessage, handlePrefixChoice } from "./message";

function makeMessage(content: string, guild: unknown = null) {
    const reply = mock((_payload?: unknown) => Promise.resolve({}));
    return {
        content,
        guild,
        author: { bot: false },
        webhookId: null,
        id: "msg-test",
        reply
    } as unknown as Message & { reply: typeof reply };
}

describe("handlePrefixChoice", () => {
    test("answers !pilih with a public embed and reports handled", async () => {
        const message = makeMessage("!pilih alpha, beta");
        expect(await handlePrefixChoice(message)).toBe(true);
        expect(message.reply).toHaveBeenCalledTimes(1);
        const payload = message.reply.mock.calls[0]?.[0] as { embeds?: unknown[] };
        expect(payload.embeds).toHaveLength(1);
    });

    test("ignores unrelated messages", async () => {
        const message = makeMessage("hello world");
        expect(await handlePrefixChoice(message)).toBe(false);
        expect(message.reply).not.toHaveBeenCalled();
    });
});

describe("handleMessage", () => {
    test("runs the prefix command in DMs (no guild guard)", async () => {
        const message = makeMessage("!choice alpha, beta");
        await handleMessage(message);
        expect(message.reply).toHaveBeenCalledTimes(1);
    });

    test("does not reply to ordinary DM messages", async () => {
        const message = makeMessage("just chatting");
        await handleMessage(message);
        expect(message.reply).not.toHaveBeenCalled();
    });
});
