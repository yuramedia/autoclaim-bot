import { describe, test, expect, mock } from "bun:test";
import type { EmbedBuilder } from "discord.js";
import { applyGuildEmbedColor } from "./embed-color";

function fakeEmbed() {
    return { setColor: mock(() => undefined as unknown) } as unknown as EmbedBuilder & {
        setColor: ReturnType<typeof mock>;
    };
}

describe("applyGuildEmbedColor", () => {
    test("applies the guild color to every embed", () => {
        const embeds = [fakeEmbed(), fakeEmbed()];
        applyGuildEmbedColor(embeds, 0x00ff00);
        expect(embeds[0]!.setColor).toHaveBeenCalledWith(0x00ff00);
        expect(embeds[1]!.setColor).toHaveBeenCalledWith(0x00ff00);
    });

    test("does nothing when color is null or undefined", () => {
        const embed = fakeEmbed();
        applyGuildEmbedColor([embed], null);
        applyGuildEmbedColor([embed], undefined);
        expect(embed.setColor).not.toHaveBeenCalled();
    });
});
