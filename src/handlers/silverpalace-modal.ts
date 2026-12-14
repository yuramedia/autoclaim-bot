/**
 * Silver Palace Modal Handler
 * Stores Elementa credentials for gift-code redemption.
 */

import { type ModalSubmitInteraction, MessageFlags } from "discord.js";
import { updateSilverPalaceCredentials } from "../database";
import { encryptToken } from "../utils/token-crypto";
import { logger } from "../core/logger";

/** Elementa role input format: <roleUid>:<serverId> */
const ROLE_PATTERN = /^(\d{4,20}):(\d{2,10})$/;
const DANGEROUS_CHARS = /[{$\\]/;

/**
 * Handles the Silver Palace setup modal submission.
 * @param interaction - The modal submit interaction from Discord
 */
export async function handleSilverPalaceModal(interaction: ModalSubmitInteraction): Promise<void> {
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const read = (id: string): string =>
            interaction.fields
                .getTextInputValue(id)
                .trim()
                .replace(/[\r\n"]+/g, "");

        const channelToken = read("sp-channel-token");
        const channelName = read("sp-channel-name") || "official";
        const heiToken = read("sp-hei-token");
        const passportId = read("sp-passport-id");
        const roleInput = read("sp-role");

        for (const [name, value] of Object.entries({
            channelToken,
            channelName,
            heiToken,
            passportId,
            role: roleInput
        })) {
            if (!value) {
                await interaction.editReply({ content: `❌ Missing required field: ${name}.` });
                return;
            }
            if (DANGEROUS_CHARS.test(value)) {
                await interaction.editReply({
                    content: `❌ Invalid ${name}: contains disallowed characters (\`{\`, \`$\`, \`\\\`).`
                });
                return;
            }
            if (value.length > 2000) {
                await interaction.editReply({ content: `❌ ${name} is too long (max 2000 characters).` });
                return;
            }
        }

        const roleMatch = roleInput.match(ROLE_PATTERN);
        if (!roleMatch) {
            await interaction.editReply({
                content:
                    "❌ Invalid role format. Use `roleUid:serverId` from the confirmation dialog, e.g. `2521321213:7001`."
            });
            return;
        }

        const credentials = JSON.stringify({
            channelToken,
            channelName,
            heiToken,
            passportId
        });

        await updateSilverPalaceCredentials(
            interaction.user.id,
            {
                credentials: encryptToken(credentials),
                roleUid: roleMatch[1]!,
                worldId: roleMatch[2]!,
                accountName: `UID ${roleMatch[1]!}`
            },
            interaction.user.username
        );

        await interaction.editReply({
            content:
                "✅ Silver Palace credentials saved (encrypted).\n" +
                `Character: \`${roleMatch[1]!}\` · Server: \`${roleMatch[2]!}\`\n` +
                "Use `/redeem manual silverpalace <code>` to redeem a code."
        });
    } catch (error: unknown) {
        logger.error(error, "[handleSilverPalaceModal] Failed to save credentials");
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: "❌ Failed to save Silver Palace credentials." });
            } else {
                await interaction.reply({
                    content: "❌ Failed to save Silver Palace credentials.",
                    flags: MessageFlags.Ephemeral
                });
            }
        } catch (replyError) {
            logger.error(replyError, "[handleSilverPalaceModal] Failed to send error response");
        }
    }
}
