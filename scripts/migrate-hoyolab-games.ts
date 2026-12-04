/**
 * One-off migration: fill only the missing HoYoLAB game flags for existing users.
 *
 * Mongoose applies schema defaults when a document is hydrated, but the bot
 * reads claims/settings via `.lean()` where missing fields stay missing. This
 * script adds explicit `true` values only for keys that are absent, preserving
 * games a user deliberately turned off. Games without a bound character/role
 * are disabled automatically on the next claim.
 *
 * Usage: bun run migrate:hoyolab-games
 */

import { connectDatabase, disconnectDatabase, User } from "../src/database";
import { DEFAULT_HOYOLAB_GAMES } from "../src/constants/games";
import { logger } from "../src/core/logger";

/**
 * Builds the aggregation pipeline that fills missing game keys while keeping
 * existing values (including explicit `false` opt-outs) untouched.
 *
 * @returns A MongoDB update pipeline
 */
export function buildHoyolabGamesFallbackPipeline(): Array<Record<string, unknown>> {
    return [
        {
            $set: {
                "hoyolab.games": {
                    $mergeObjects: [DEFAULT_HOYOLAB_GAMES, { $ifNull: ["$hoyolab.games", {}] }]
                }
            }
        }
    ];
}

/** Runs the migration using the bot's existing MongoDB configuration. */
export async function migrate(): Promise<void> {
    await connectDatabase();

    try {
        const result = await User.updateMany(
            { "hoyolab.token": { $exists: true, $ne: "" } },
            buildHoyolabGamesFallbackPipeline()
        );

        logger.info(
            `✅ HoYoLAB games migration: matched ${result.matchedCount}, updated ${result.modifiedCount} user(s).`
        );
    } finally {
        await disconnectDatabase();
    }
}

if (import.meta.main) {
    await migrate();
}
