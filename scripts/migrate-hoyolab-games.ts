/**
 * One-off migration: enable all six HoYoLAB games for existing users.
 *
 * Mongoose applies schema defaults when a document is hydrated, but the bot
 * reads claims/settings via `.lean()` where missing fields stay missing. This
 * script writes every game key explicitly so legacy documents behave like new
 * ones. Games without a bound character/role are disabled automatically on the
 * next claim — no opt-in is lost permanently.
 *
 * Usage: bun run migrate:hoyolab-games
 */

import { connectDatabase, disconnectDatabase, User } from "../src/database";
import { DEFAULT_HOYOLAB_GAMES } from "../src/constants/games";
import { logger } from "../src/core/logger";

async function migrate(): Promise<void> {
    await connectDatabase();

    try {
        const $set: Record<string, boolean> = {};
        for (const [game, enabled] of Object.entries(DEFAULT_HOYOLAB_GAMES)) {
            $set[`hoyolab.games.${game}`] = enabled;
        }

        const result = await User.updateMany({ "hoyolab.token": { $exists: true, $ne: "" } }, { $set });

        logger.info(
            `✅ HoYoLAB games migration: matched ${result.matchedCount}, updated ${result.modifiedCount} user(s).`
        );
    } finally {
        await disconnectDatabase();
    }
}

await migrate();
