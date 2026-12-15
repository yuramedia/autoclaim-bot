/**
 * Setup Silver Palace Command
 * Opens a modal for Elementa credentials used by /redeem manual silverpalace.
 */

import {
    SlashCommandBuilder,
    type ChatInputCommandInteraction,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder,
    type ModalActionRowComponentBuilder,
    MessageFlags
} from "discord.js";
import { logger } from "../core/logger";
import { handleSilverPalacePayload } from "../handlers/silverpalace-modal";

/**
 * Slash command data for the Silver Palace setup command.
 */
export const data = new SlashCommandBuilder()
    .setName("setup-silverpalace")
    .setDescription("Save Elementa credentials for Silver Palace code redemption")
    .addStringOption(option =>
        option
            .setName("payload")
            .setDescription("Paste the /gift/exchange Request Payload JSON from DevTools (one copy)")
            .setRequired(false)
            .setMaxLength(4000)
    );

/**
 * Shows the credential modal.
 * @param interaction Chat input command interaction.
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const payload = interaction.options.getString("payload");
    if (payload) {
        await handleSilverPalacePayload(interaction);
        return;
    }

    try {
        const modal = new ModalBuilder().setCustomId("setup-silverpalace-modal").setTitle("Setup Silver Palace");

        const fields = [
            new TextInputBuilder()
                .setCustomId("sp-channel-token")
                .setLabel("channelToken")
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMinLength(6),
            new TextInputBuilder()
                .setCustomId("sp-channel-name")
                .setLabel("channelName")
                .setStyle(TextInputStyle.Short)
                .setRequired(false)
                .setPlaceholder("official"),
            new TextInputBuilder()
                .setCustomId("sp-hei-token")
                .setLabel("heiToken")
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMinLength(6),
            new TextInputBuilder()
                .setCustomId("sp-passport-id")
                .setLabel("passportId")
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMinLength(1),
            new TextInputBuilder()
                .setCustomId("sp-role")
                .setLabel("Role UID:Server ID")
                .setPlaceholder("[REDACTED]:[REDACTED]")
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMinLength(3)
        ];

        modal.addComponents(
            ...fields.map(field => new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(field))
        );

        await interaction.showModal(modal);
    } catch (error) {
        logger.error(error, "setup-silverpalace command failed");
        try {
            await interaction.reply({
                content: "❌ Failed to open setup modal.",
                flags: MessageFlags.Ephemeral
            });
        } catch (replyError) {
            logger.error(replyError, "Failed to send error reply for setup-silverpalace");
        }
    }
}
