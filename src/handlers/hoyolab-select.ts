import {
    StringSelectMenuInteraction,
    MessageFlags,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder
} from "discord.js";
import { updateHoyolabGames } from "../database";
import {
    DEFAULT_HOYOLAB_GAMES,
    GAME_DISPLAY_NAMES,
    GAME_SELECT_OPTIONS,
    getGameDisplayName,
    type HoyolabGameKey
} from "../constants/games";
import { config } from "../config";
import { logger } from "../core/logger";

/**
 * Builds the shared Hoyolab game selection menu.
 *
 * @param defaults - Currently enabled games, pre-selected when opening the menu
 * @returns An action row containing the multi-select menu
 */
export function buildHoyolabGamesSelectRow(
    defaults: Partial<Record<HoyolabGameKey, boolean>> = DEFAULT_HOYOLAB_GAMES
): ActionRowBuilder<StringSelectMenuBuilder> {
    const select = new StringSelectMenuBuilder()
        .setCustomId("hoyolab-games-select")
        .setPlaceholder("Select games to auto-claim")
        .setMinValues(1)
        .setMaxValues(GAME_SELECT_OPTIONS.length)
        .addOptions(
            GAME_SELECT_OPTIONS.map(({ key, emoji }) =>
                new StringSelectMenuOptionBuilder()
                    .setLabel(GAME_DISPLAY_NAMES[key])
                    .setValue(key)
                    .setEmoji(emoji)
                    .setDefault(defaults[key] === true)
            )
        );

    return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);
}

/**
 * Handles the game selection interaction for Hoyolab accounts.
 * Updates the user's selected games in the database and sends a confirmation message showing the daily claim time.
 * @param interaction - The select menu interaction from Discord
 * @returns A promise that resolves when the interaction is handled
 */
export async function handleHoyolabSelect(interaction: StringSelectMenuInteraction): Promise<void> {
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const selectedGames = interaction.values;

        const games = {
            genshin: selectedGames.includes("genshin"),
            starRail: selectedGames.includes("starRail"),
            honkai3: selectedGames.includes("honkai3"),
            tearsOfThemis: selectedGames.includes("tearsOfThemis"),
            zenlessZoneZero: selectedGames.includes("zenlessZoneZero"),
            petitPlanet: selectedGames.includes("petitPlanet")
        };

        const updated = await updateHoyolabGames(interaction.user.id, games);
        if (!updated) {
            await interaction.editReply({
                content: "❌ No Hoyolab account found. Please run `/setup-hoyolab` first."
            });
            return;
        }

        const enabledGamesList = Object.entries(games)
            .filter(([, enabled]) => enabled)
            .map(([key]) => `• ${getGameDisplayName(key)}`)
            .join("\n");

        const { hour, minute } = config.scheduler;
        const claimTime = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")} UTC+8`;

        await interaction.editReply({
            content: `✅ **Setup Complete!**\n\nThe following games have been enabled for auto-claim:\n\n${enabledGamesList}\n\nYour rewards will be claimed daily at **${claimTime}**.`
        });
    } catch (error: unknown) {
        logger.error(error, "[handleHoyolabSelect] Failed to process Hoyolab game selection");
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({
                    content: "❌ An error occurred while saving your game selection."
                });
            } else {
                await interaction.reply({
                    content: "❌ An error occurred while saving your game selection.",
                    flags: MessageFlags.Ephemeral
                });
            }
        } catch (replyError) {
            logger.error(replyError, "[handleHoyolabSelect] Failed to send error response");
        }
    }
}
