/**
 * Hoyolab Modal Handler
 * Handles the modal submission for Hoyolab token setup
 */

import { type ModalSubmitInteraction, MessageFlags } from "discord.js";
import { updateHoyolabCredentials } from "../database";
import { HoyolabService } from "../services/hoyolab";
import { encryptToken } from "../utils/token-crypto";
import { logger } from "../core/logger";
import { normalizeHoyolabCookieInput } from "../utils/hoyolab-cookie";
import { buildHoyolabGamesSelectRow } from "./hoyolab-select";

/**
 * Handles the modal submission for the Hoyolab token setup command.
 * Validates the cookie tokens, displays warnings for missing components, stores them encrypted,
 * and replies with a multi-select menu to choose games for auto-claiming.
 * @param interaction - The modal submit interaction from Discord
 * @returns A promise that resolves when the interaction handling is complete
 */
export async function handleHoyolabModal(interaction: ModalSubmitInteraction): Promise<void> {
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        // Accept both a plain cookie header and a Cookie Editor Netscape export.
        const rawToken = interaction.fields.getTextInputValue("hoyolab-token").trim();
        const { token } = normalizeHoyolabCookieInput(rawToken);

        // Sanitize token: remove quotes; Netscape input is already normalized
        // into a single-line cookie string.
        const normalizedToken = token.replace(/["\r\n]+/g, "");

        // Reject tokens containing dangerous characters (MongoDB operators, backslashes)
        const DANGEROUS_CHARS = /[{$\\]/;
        if (DANGEROUS_CHARS.test(normalizedToken)) {
            await interaction.editReply({
                content:
                    "❌ Invalid token: contains disallowed characters (`{`, `$`, `\\`). " +
                    "Please copy the full cookie string from your browser."
            });
            return;
        }

        // Validate token length bounds
        if (normalizedToken.length < 20) {
            await interaction.editReply({
                content: "❌ Token too short (minimum 20 characters). Please copy the full cookie string."
            });
            return;
        }
        if (normalizedToken.length > 4000) {
            await interaction.editReply({
                content: "❌ Token too long (maximum 4000 characters). Please copy only the cookie portion."
            });
            return;
        }

        const nickname = interaction.fields.getTextInputValue("hoyolab-nickname")?.trim() || "Unknown";

        // Validate token quality
        const hasLToken = normalizedToken.includes("ltoken") || normalizedToken.includes("ltoken_v2");
        const hasCookieToken = normalizedToken.includes("cookie_token") || normalizedToken.includes("cookie_token_v2");
        const hasAccountId = normalizedToken.includes("account_id") || normalizedToken.includes("account_id_v2");

        let warningMsg = "";
        if (!hasLToken) {
            warningMsg += "\n⚠️ **Critical:** `ltoken` is missing. Daily check-in might fail.";
        }
        if (!hasCookieToken) {
            warningMsg += "\n⚠️ **Warning:** `cookie_token` is missing. `/redeem` will FAIL.";
        } else if (!hasAccountId) {
            warningMsg += "\n⚠️ **Warning:** `account_id` is missing. `/redeem` requires it matching `cookie_token`.";
        }

        // Validate token
        const service = new HoyolabService(normalizedToken);
        const validation = await service.validateToken();

        if (!validation.valid) {
            await interaction.editReply({
                content: `❌ Invalid token: ${validation.message}\n\nMake sure to copy the full cookie including \`ltoken_v2\` and \`ltuid_v2\`.`
            });
            return;
        }

        // Save to database using repository helper — encrypt token before storage
        await updateHoyolabCredentials(
            interaction.user.id,
            {
                token: encryptToken(normalizedToken),
                accountName: nickname
            },
            interaction.user.username
        );

        // Shared menu builder keeps options in sync with /setup-hoyolab-games
        const row = buildHoyolabGamesSelectRow();

        await interaction.editReply({
            content: `✅ Hoyolab token saved for **${nickname}**!${warningMsg}\n⬇️ **Now, please select your games below:**`,
            components: [row]
        });
    } catch (error: unknown) {
        logger.error(error, "[handleHoyolabModal] Failed to process Hoyolab modal submission");
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({
                    content: "❌ An error occurred while saving your Hoyolab credentials."
                });
            } else {
                await interaction.reply({
                    content: "❌ An error occurred while saving your Hoyolab credentials.",
                    flags: MessageFlags.Ephemeral
                });
            }
        } catch (replyError) {
            logger.error(replyError, "[handleHoyolabModal] Failed to send error response");
        }
    }
}
