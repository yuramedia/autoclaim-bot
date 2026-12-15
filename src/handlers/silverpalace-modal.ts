/**
 * Silver Palace Setup Handlers
 * Stores Elementa credentials for gift-code redemption.
 */

import { type ModalSubmitInteraction, type ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { updateSilverPalaceCredentials } from "../database";
import { encryptToken } from "../utils/token-crypto";
import { parseSilverPalacePayload, type ParsedSilverPalacePayload } from "../utils/silverpalace-payload";
import { logger } from "../core/logger";

/** Elementa role input format: <roleUid>:<serverId> */
const ROLE_PATTERN = /^(\d{4,20}):(\d{2,10})$/;
const DANGEROUS_CHARS = /[{$\\]/;

type SetupInteraction = ModalSubmitInteraction | ChatInputCommandInteraction;

/** Persists encrypted credentials and replies with a safe summary. */
async function saveSilverPalaceSetup(interaction: SetupInteraction, parsed: ParsedSilverPalacePayload): Promise<void> {
    await updateSilverPalaceCredentials(
        interaction.user.id,
        {
            credentials: encryptToken(JSON.stringify(parsed.credentials)),
            roleUid: parsed.roleUid,
            worldId: parsed.worldId,
            accountName: `UID ${parsed.roleUid}`
        },
        interaction.user.username
    );

    await interaction.editReply({
        content:
            "✅ Silver Palace credentials saved (encrypted).\n" +
            `Character: \`${parsed.roleUid}\` · Server: \`${parsed.worldId}\`\n` +
            "Use `/redeem manual silverpalace <code>` to redeem a code."
    });
}

/** Shared error reply for both setup paths. */
async function replySetupError(interaction: SetupInteraction, message: string): Promise<void> {
    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({ content: message });
        } else {
            await interaction.reply({ content: message, flags: MessageFlags.Ephemeral });
        }
    } catch (replyError) {
        logger.error(replyError, "[silverpalace] Failed to send error response");
    }
}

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
        // Verified live payload uses "email" (Elementa email login SDK).
        const channelName = read("sp-channel-name") || "email";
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
                await replySetupError(interaction, `❌ Missing required field: ${name}.`);
                return;
            }
            if (DANGEROUS_CHARS.test(value)) {
                await replySetupError(interaction, `❌ Invalid ${name}: contains disallowed characters.`);
                return;
            }
            if (value.length > 2000) {
                await replySetupError(interaction, `❌ ${name} is too long (max 2000 characters).`);
                return;
            }
        }

        const roleMatch = roleInput.match(ROLE_PATTERN);
        if (!roleMatch) {
            await replySetupError(
                interaction,
                "❌ Invalid role format. Use `roleUid:serverId`, e.g. `1234567890:7001`."
            );
            return;
        }

        await saveSilverPalaceSetup(interaction, {
            credentials: { channelToken, channelName, heiToken, passportId },
            roleUid: roleMatch[1]!,
            worldId: roleMatch[2]!
        });
    } catch (error: unknown) {
        logger.error(error, "[handleSilverPalaceModal] Failed to save credentials");
        await replySetupError(interaction, "❌ Failed to save Silver Palace credentials.");
    }
}

/**
 * Handles the one-paste setup path: user copies the whole
 * `/gift/exchange` Request Payload from DevTools and pastes it as a string.
 * @param interaction - Chat input command interaction with the `payload` option
 */
export async function handleSilverPalacePayload(interaction: ChatInputCommandInteraction): Promise<void> {
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const raw = interaction.options.getString("payload", true);
        const parsed = parseSilverPalacePayload(raw);
        await saveSilverPalaceSetup(interaction, parsed);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to save Silver Palace credentials.";
        logger.error(error, "[handleSilverPalacePayload] Failed to save credentials");
        await replySetupError(interaction, `❌ ${message}`);
    }
}
