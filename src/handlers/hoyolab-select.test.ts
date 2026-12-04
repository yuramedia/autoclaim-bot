import { describe, test, expect } from "bun:test";
import { buildHoyolabGamesSelectRow } from "./hoyolab-select";

interface SelectMenuJson {
    custom_id: string;
    max_values?: number;
    options: Array<{ value: string; default?: boolean }>;
}

function getSelectMenu(defaults?: Record<string, boolean>): SelectMenuJson {
    return buildHoyolabGamesSelectRow(defaults).toJSON().components[0] as unknown as SelectMenuJson;
}

describe("buildHoyolabGamesSelectRow", () => {
    test("contains all six games and allows selecting all of them", () => {
        const select = getSelectMenu();
        expect(select.custom_id).toBe("hoyolab-games-select");
        expect(select.options).toHaveLength(6);
        expect(select.max_values).toBe(6);
        expect(select.options.map(option => option.value)).toContain("petitPlanet");
        expect(select.options.filter(option => option.default)).toHaveLength(6);
    });

    test("pre-selects only the currently enabled games", () => {
        const select = getSelectMenu({ genshin: true, petitPlanet: true });
        const selected = select.options.filter(option => option.default).map(option => option.value);
        expect(selected).toEqual(["genshin", "petitPlanet"]);
    });
});
