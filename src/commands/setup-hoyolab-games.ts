/**
 * Setup Hoyolab Games Command
 * Let existing users change their enabled games without pasting the cookie again.
 */

import { SlashCommandBuilder, type ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { User } from "../database";
import { DEFAULT_HOYOLAB_GAMES } from "../constants/games";
import { buildHoyolabGamesSelectRow } from "../handlers/hoyolab-select";
import { logger } from "../core/logger";

/**
 * Slash command data for editing the Hoyolab game selection.
 */
export const data = new SlashCommandBuilder()
    .setName("setup-hoyolab-games")
    .setDescription("Ubah daftar game Hoyolab tanpa mengulang token");

/**
 * Shows the game selection menu pre-filled with the user's current choices.
 *
 * @param interaction Chat input command interaction.
 * @returns A promise that resolves when the menu has been sent.
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const user = await User.findOne({ discordId: interaction.user.id }).lean();

        if (!user?.hoyolab?.token) {
            await interaction.editReply({
                content: "❌ No Hoyolab token saved. Run `/setup-hoyolab` first."
            });
            return;
        }

        const games = { ...DEFAULT_HOYOLAB_GAMES, ...user.hoyolab.games };
        const row = buildHoyolabGamesSelectRow(games);

        await interaction.editReply({
            content:
                "✅ Select the games to claim automatically.\n" +
                "Current selections are pre-checked — change as needed, then submit.",
            components: [row]
        });
    } catch (error: unknown) {
        logger.error(error, "setup-hoyolab-games command failed");
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: "❌ Failed to open the game selection menu." });
            } else {
                await interaction.reply({
                    content: "❌ Failed to open the game selection menu.",
                    flags: MessageFlags.Ephemeral
                });
            }
        } catch (replyError) {
            logger.error(replyError, "Failed to send error reply for setup-hoyolab-games");
        }
    }
}
