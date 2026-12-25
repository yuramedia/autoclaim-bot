/**
 * Embed Color Modal Handler
 * Uses discord.js 14.29 ColorPickerBuilder via a modal label component.
 */

import { MessageFlags, ModalBuilder, type ModalSubmitInteraction } from "discord.js";
import { updateEmbedFixSettings } from "../database/models/guild-settings";
import { logger } from "../core/logger";

/** Custom ID for the color picker modal and its color picker component. */
export const EMBED_COLOR_MODAL_ID = "embed-settings-color-modal";
export const EMBED_COLOR_PICKER_ID = "embed-color";

/** Default color shown in the picker when no guild override exists. */
export const DEFAULT_EMBED_COLOR = 0x5865f2;

/**
 * Builds the embed color picker modal.
 * @param currentColor - Current guild color override, if any
 */
export function buildEmbedColorModal(currentColor: number | null = null): ModalBuilder {
    return new ModalBuilder()
        .setCustomId(EMBED_COLOR_MODAL_ID)
        .setTitle("Embed Color")
        .addLabelComponents(label =>
            label
                .setLabel("Embed Color")
                .setDescription("Choose the color used for auto-fix embeds in this server")
                .setColorPickerComponent(colorPicker =>
                    colorPicker
                        .setCustomId(EMBED_COLOR_PICKER_ID)
                        .setRequired(true)
                        .setDefaultColor(currentColor ?? DEFAULT_EMBED_COLOR)
                )
        );
}

/**
 * Handles the embed color modal submission.
 * @param interaction - Modal submit interaction from Discord
 */
export async function handleEmbedColorModal(
    interaction: ModalSubmitInteraction,
    saveColor: (guildId: string, color: number) => Promise<unknown> = (guildId, color) =>
        updateEmbedFixSettings(guildId, { color })
): Promise<void> {
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const guildId = interaction.guildId;
        if (!guildId) {
            await interaction.editReply({ content: "❌ This command can only be used in a server." });
            return;
        }

        const color = interaction.fields.getPickedColor(EMBED_COLOR_PICKER_ID, true);
        if (color < 0 || color > 0xffffff) {
            await interaction.editReply({ content: "❌ Invalid color value." });
            return;
        }

        await saveColor(guildId, color);
        const hex = color.toString(16).padStart(6, "0");
        await interaction.editReply({ content: `✅ Embed color set to \`#${hex}\`.` });
    } catch (error) {
        logger.error(error, "[handleEmbedColorModal] Failed to save embed color");
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: "❌ Failed to save embed color." });
            } else {
                await interaction.reply({
                    content: "❌ Failed to save embed color.",
                    flags: MessageFlags.Ephemeral
                });
            }
        } catch (replyError) {
            logger.error(replyError, "[handleEmbedColorModal] Failed to send error response");
        }
    }
}
