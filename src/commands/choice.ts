/**
 * Choice Command
 * Pick one option at random from up to 10 provided choices.
 */

import { SlashCommandBuilder, type ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { buildChoiceEmbed, normalizeChoices, pickRandomChoice } from "../utils/random-choice";
import { logger } from "../core/logger";

/** Maximum number of choices accepted by the slash command. */
export const MAX_CHOICES = 10;

/**
 * Slash command data for the random choice command.
 */
export const data = new SlashCommandBuilder().setName("choice").setDescription("Pick one option at random");

for (let index = 1; index <= MAX_CHOICES; index++) {
    data.addStringOption(option =>
        option.setName(`choice_${index}`).setDescription(`Choice ${index}`).setRequired(false).setMaxLength(100)
    );
}

/**
 * Executes the random choice command.
 * @param interaction - Chat input command interaction
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
    try {
        const values: string[] = [];
        for (let index = 1; index <= MAX_CHOICES; index++) {
            const value = interaction.options.getString(`choice_${index}`);
            if (value) values.push(value);
        }

        const choices = normalizeChoices(values);
        if (choices.length < 2) {
            await interaction.reply({
                content: "❌ Provide at least two distinct choices.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const picked = pickRandomChoice(choices);
        if (!picked) return;

        await interaction.reply({ embeds: [buildChoiceEmbed(choices, picked)] });
    } catch (error) {
        logger.error(error, "choice command failed");
        try {
            await interaction.reply({
                content: "❌ Failed to pick a choice.",
                flags: MessageFlags.Ephemeral
            });
        } catch (replyError) {
            logger.error(replyError, "Failed to send error reply for choice command");
        }
    }
}
