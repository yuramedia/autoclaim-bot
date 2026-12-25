/**
 * Claim Command
 * Manually trigger daily reward claims
 */

import { SlashCommandBuilder, type ChatInputCommandInteraction, EmbedBuilder, MessageFlags } from "discord.js";
import { User, recordClaimHistory, disableHoyolabGames } from "../database";
import { HoyolabService, formatHoyolabResults } from "../services/hoyolab";
import { DEFAULT_HOYOLAB_GAMES, getGameDisplayName, type HoyolabGameKey } from "../constants/games";
import { EndfieldService, formatEndfieldResult } from "../services/endfield";
import { logger } from "../core/logger";
import { decryptTokenCompat, encryptToken } from "../utils/token-crypto";
import { getCooldownRemaining, setCooldown, formatCooldown } from "../utils/cooldown";

/** Cooldown duration for the claim command in milliseconds (30 seconds). */
export const CLAIM_COOLDOWN_MS = 30_000;

/** Tracks users with an active /claim request in flight to prevent double-submit races. */
const inFlightClaims = new Set<string>();

/**
 * Slash command definition for manual daily rewards claiming.
 */
export const data = new SlashCommandBuilder()
    .setName("claim")
    .setDescription("Manually claim daily check-in rewards")
    .addStringOption(option =>
        option
            .setName("service")
            .setDescription("Service to claim rewards for")
            .setRequired(false)
            .addChoices(
                { name: "All Services", value: "all" },
                { name: "Hoyolab (Genshin, HSR, HI3, etc.)", value: "hoyolab" },
                { name: "SKPORT (Arknights: Endfield)", value: "endfield" }
            )
    );

/**
 * Executes the claim command to manually trigger daily reward claims.
 *
 * @param interaction Chat input command interaction.
 * @returns A promise that resolves when the command finishes.
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const userId = interaction.user.id;
    let acquiredLock = false;
    try {
        // Cooldown & in-flight check
        if (inFlightClaims.has(userId)) {
            await interaction.reply({
                content: "⏳ Your previous `/claim` request is still running. Please wait a moment.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }
        const remaining = getCooldownRemaining("claim", userId, CLAIM_COOLDOWN_MS);
        if (remaining > 0) {
            await interaction.reply({
                content: `⏳ Slow down! You can use \`/claim\` again in **${formatCooldown(remaining)}**.`,
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        inFlightClaims.add(userId);
        acquiredLock = true;
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const service = interaction.options.getString("service") || "all";
        const user = await User.findOne({ discordId: userId }).lean();

        if (!user) {
            await interaction.editReply({
                content: "❌ You have not set up any tokens yet. Use `/setup-hoyolab` or `/setup-endfield` first."
            });
            return;
        }

        const embed = new EmbedBuilder().setTitle("🎁 Daily Claim Results").setColor(0x00ae86).setTimestamp();

        // Run services in parallel — isolate failures per service so partial results still render
        const { hoyolab: hoyolabField, endfield: endfieldField } = await Promise.allKeyed({
            hoyolab: (async (): Promise<{ name: string; value: string } | null> => {
                if ((service !== "all" && service !== "hoyolab") || !user.hoyolab?.token) return null;
                try {
                    const hoyolabDecrypt = decryptTokenCompat(user.hoyolab.token);
                    const hoyolabService = new HoyolabService(hoyolabDecrypt.value);
                    // Legacy documents may miss newer game keys; treat them as enabled.
                    const games = { ...DEFAULT_HOYOLAB_GAMES, ...user.hoyolab.games };
                    const results = await hoyolabService.claimAll(games);

                    const noAccountKeys = results
                        .filter(result => result.noAccount && result.gameKey)
                        .map(result => result.gameKey as HoyolabGameKey);
                    if (noAccountKeys.length > 0) {
                        await disableHoyolabGames(userId, noAccountKeys);
                    }
                    const disabledNote = noAccountKeys.length
                        ? "\n🔕 Auto-disabled (no account): " +
                          noAccountKeys.map(key => getGameDisplayName(key)).join(", ")
                        : "";

                    // Atomic update — avoids race with scheduler overwriting the same document
                    const hoyolabResultText = results.map(r => `${r.game}: ${r.success ? "✅" : "❌"}`).join(", ");
                    const hoyolabUpdate: Record<string, unknown> = {
                        "hoyolab.lastClaim": new Date(),
                        "hoyolab.lastClaimResult": hoyolabResultText
                    };
                    // Re-encrypt token in v1 format if it came from legacy/plaintext
                    if (hoyolabDecrypt.needsReEncryption) {
                        hoyolabUpdate["hoyolab.token"] = encryptToken(hoyolabDecrypt.value);
                    }
                    await User.updateOne({ discordId: userId }, { $set: hoyolabUpdate });

                    // Record history asynchronously
                    void recordClaimHistory(
                        results.map(r => ({
                            discordId: userId,
                            service: "hoyolab",
                            game: r.game,
                            success: r.success,
                            message: r.message
                        }))
                    );

                    return { name: "🌟 Hoyolab", value: formatHoyolabResults(results) + disabledNote };
                } catch (error) {
                    logger.error(error, "[Claim] Hoyolab claim failed");
                    const msg = error instanceof Error ? error.message : String(error);
                    return { name: "🌟 Hoyolab", value: `❌ Error: ${msg}` };
                }
            })(),
            endfield: (async (): Promise<{ name: string; value: string } | null> => {
                if ((service !== "all" && service !== "endfield") || !user.endfield?.accountToken) return null;
                try {
                    const endfieldDecrypt = decryptTokenCompat(user.endfield.accountToken);
                    const endfieldService = new EndfieldService({
                        accountToken: endfieldDecrypt.value
                    });
                    const result = await endfieldService.claim();

                    // Atomic update — avoids race with scheduler overwriting the same document
                    const endfieldResultText = result.success ? "✅ Success" : `❌ ${result.message}`;
                    const endfieldUpdate: Record<string, unknown> = {
                        "endfield.lastClaim": new Date(),
                        "endfield.lastClaimResult": endfieldResultText
                    };
                    // Re-encrypt token in v1 format if it came from legacy/plaintext
                    if (endfieldDecrypt.needsReEncryption) {
                        endfieldUpdate["endfield.accountToken"] = encryptToken(endfieldDecrypt.value);
                    }
                    await User.updateOne({ discordId: userId }, { $set: endfieldUpdate });

                    // Record history asynchronously
                    void recordClaimHistory({
                        discordId: userId,
                        service: "endfield",
                        game: "Endfield",
                        success: result.success,
                        message: result.message
                    });

                    return { name: "🎮 Endfield", value: formatEndfieldResult(result) };
                } catch (error) {
                    logger.error(error, "[Claim] Endfield claim failed");
                    const msg = error instanceof Error ? error.message : String(error);
                    return { name: "🎮 Endfield", value: `❌ Error: ${msg}` };
                }
            })()
        });

        let hasResults = false;
        if (hoyolabField) {
            embed.addFields({ ...hoyolabField, inline: false });
            hasResults = true;
        }
        if (endfieldField) {
            embed.addFields({ ...endfieldField, inline: false });
            hasResults = true;
        }

        if (!hasResults) {
            await interaction.editReply({
                content: `❌ No tokens configured for the selected service. Use \`/setup-hoyolab\` or \`/setup-endfield\` first.`
            });
            return;
        }

        setCooldown("claim", userId);
        await interaction.editReply({ embeds: [embed] });
    } catch (error) {
        logger.error(error, "Claim command failed");
        const userMessage = "❌ An error occurred while executing the claim command.";
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({
                    content: userMessage
                });
            } else {
                await interaction.reply({
                    content: userMessage,
                    flags: MessageFlags.Ephemeral
                });
            }
        } catch (e) {
            logger.error(e, "Failed to send error reply");
        }
    } finally {
        if (acquiredLock) inFlightClaims.delete(userId);
    }
}
