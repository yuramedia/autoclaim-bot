import { describe, test, expect, mock } from "bun:test";
import { ComponentType, type ModalSubmitInteraction } from "discord.js";
import {
    buildEmbedColorModal,
    DEFAULT_EMBED_COLOR,
    EMBED_COLOR_MODAL_ID,
    EMBED_COLOR_PICKER_ID,
    handleEmbedColorModal
} from "./embed-color-modal";

describe("buildEmbedColorModal", () => {
    test("uses a Label + ColorPicker component with the default color", () => {
        const json = buildEmbedColorModal().toJSON() as {
            custom_id: string;
            components: Array<{
                type: number;
                label?: string;
                component?: { type: number; custom_id?: string; default?: number };
            }>;
        };

        expect(json.custom_id).toBe(EMBED_COLOR_MODAL_ID);
        expect(json.components[0]?.type).toBe(ComponentType.Label);
        expect(json.components[0]?.component?.type).toBe(ComponentType.ColorPicker);
        expect(json.components[0]?.component?.custom_id).toBe(EMBED_COLOR_PICKER_ID);
        expect(json.components[0]?.component?.default).toBe(DEFAULT_EMBED_COLOR);
    });

    test("prefills the current guild color override", () => {
        const json = buildEmbedColorModal(0xff69b4).toJSON() as {
            components: Array<{ component?: { default?: number } }>;
        };
        expect(json.components[0]?.component?.default).toBe(0xff69b4);
    });
});

function makeModalInteraction(pickedColor: number, guildId: string | null = "guild-1") {
    const deferReply = mock(() => Promise.resolve({}));
    const editReply = mock((_payload?: unknown) => Promise.resolve({}));
    const getPickedColor = mock(() => pickedColor);
    return {
        guildId,
        deferred: false,
        replied: false,
        deferReply,
        editReply,
        fields: { getPickedColor }
    } as unknown as ModalSubmitInteraction & {
        deferReply: typeof deferReply;
        editReply: typeof editReply;
        fields: { getPickedColor: typeof getPickedColor };
    };
}

describe("handleEmbedColorModal", () => {
    test("saves a valid picked color and confirms with hex", async () => {
        const interaction = makeModalInteraction(0x00ff00);
        const saveColor = mock(() => Promise.resolve({}));

        await handleEmbedColorModal(interaction, saveColor);

        expect(saveColor).toHaveBeenCalledWith("guild-1", 0x00ff00);
        const reply = interaction.editReply.mock.calls[0]?.[0] as { content: string };
        expect(reply.content).toContain("#00ff00");
    });

    test("rejects out-of-range colors without saving", async () => {
        const interaction = makeModalInteraction(-1);
        const saveColor = mock(() => Promise.resolve({}));

        await handleEmbedColorModal(interaction, saveColor);

        expect(saveColor).not.toHaveBeenCalled();
        const reply = interaction.editReply.mock.calls[0]?.[0] as { content: string };
        expect(reply.content).toContain("Invalid color");
    });

    test("rejects DM submissions without saving", async () => {
        const interaction = makeModalInteraction(0x00ff00, null);
        const saveColor = mock(() => Promise.resolve({}));

        await handleEmbedColorModal(interaction, saveColor);

        expect(saveColor).not.toHaveBeenCalled();
        const reply = interaction.editReply.mock.calls[0]?.[0] as { content: string };
        expect(reply.content).toContain("server");
    });
});
