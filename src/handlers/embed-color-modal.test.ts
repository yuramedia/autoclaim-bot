import { describe, test, expect } from "bun:test";
import { ComponentType } from "discord.js";
import {
    buildEmbedColorModal,
    DEFAULT_EMBED_COLOR,
    EMBED_COLOR_MODAL_ID,
    EMBED_COLOR_PICKER_ID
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
