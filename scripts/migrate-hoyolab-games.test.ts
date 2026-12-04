import { describe, test, expect } from "bun:test";
import { DEFAULT_HOYOLAB_GAMES } from "../src/constants/games";
import { buildHoyolabGamesFallbackPipeline } from "./migrate-hoyolab-games";

describe("buildHoyolabGamesFallbackPipeline", () => {
    test("fills missing keys first and keeps existing values (including false)", () => {
        const pipeline = buildHoyolabGamesFallbackPipeline();
        expect(pipeline).toHaveLength(1);

        const set = (pipeline[0] as { $set: Record<string, unknown> }).$set;
        const games = set["hoyolab.games"] as { $mergeObjects: unknown[] };

        expect(games.$mergeObjects).toHaveLength(2);
        expect(games.$mergeObjects[0]).toEqual(DEFAULT_HOYOLAB_GAMES);
        expect(games.$mergeObjects[1]).toEqual({ $ifNull: ["$hoyolab.games", {}] });
    });
});
