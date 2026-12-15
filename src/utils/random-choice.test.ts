import { describe, test, expect } from "bun:test";
import { buildChoiceEmbed, normalizeChoices, pickRandomChoice } from "./random-choice";

describe("normalizeChoices", () => {
    test("trims, drops empty values and deduplicates case-insensitively", () => {
        expect(normalizeChoices(["  A  ", "", "a", "B", " b ", "C"])).toEqual(["A", "B", "C"]);
    });
});

describe("pickRandomChoice", () => {
    test("returns null for an empty list", () => {
        expect(pickRandomChoice([])).toBeNull();
    });

    test("returns one of the provided choices", () => {
        const choices = ["first", "second", "third"];
        for (let index = 0; index < 20; index++) {
            expect(choices).toContain(pickRandomChoice(choices)!);
        }
    });
});

describe("buildChoiceEmbed", () => {
    test("shows the picked option and the full option list", () => {
        const embed = buildChoiceEmbed(["first", "second"], "second");
        const json = embed.toJSON();
        expect(json.description).toBe("**second**");
        expect(json.fields?.[0]?.value).toContain("first");
        expect(json.fields?.[0]?.value).toContain("second");
    });

    test("marks choices hidden by the 10-item display cap", () => {
        const choices = Array.from({ length: 12 }, (_, index) => `option ${index + 1}`);
        const json = buildChoiceEmbed(choices, "option 12").toJSON();
        expect(json.fields?.[0]?.name).toBe("Options (12)");
        expect(json.fields?.[0]?.value).toContain("…and 2 more");
    });
});
