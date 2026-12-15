/**
 * Status Command
 * Display user's auto-claim configuration and history
 */

import { SlashCommandBuilder, type ChatInputCommandInteraction, EmbedBuilder, MessageFlags } from "discord.js";
import { User, getUserRecentClaimHistory } from "../database";
import { DEFAULT_HOYOLAB_GAMES, GAME_DISPLAY_NAMES, SILVER_PALACE } from "../constants";
import { formatUtc8DateTime, discordTimestamp } from "../utils/time";
import { logger } from "../core/logger";

/**
 * Slash command data for the status command.
 */
export const data = new SlashCommandBuilder().setName("status").setDescription("Check your auto-claim status");

/**
 * Executes the status command to check daily claim statuses and configured tokens.
 *
 * @param interaction Chat input command interaction.
 * @returns A promise that resolves when the command finishes.
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const user = await User.findOne({ discordId: interaction.user.id }).lean();

        if (!user) {
            await interaction.editReply({
                content:
                    "❌ You have not set up any tokens yet. Use `/setup-hoyolab` or `/setup-endfield` to get started."
            });
            return;
        }

        const embed = new EmbedBuilder()
            .setTitle("📊 Auto-Claim Status")
            .setColor(0x5865f2)
            .setTimestamp()
            .setFooter({ text: `Requested by ${interaction.user.username}` });

        // Server time in UTC+8
        const timeStr = formatUtc8DateTime();

        embed.setDescription(`🕐 **Server Time (UTC+8):** ${timeStr}`);

        // Hoyolab status
        if (user.hoyolab?.token) {
            const games = { ...DEFAULT_HOYOLAB_GAMES, ...user.hoyolab.games };
            const enabledGames =
                Object.entries(games)
                    .filter(([, enabled]) => enabled)
                    .map(([key]) => GAME_DISPLAY_NAMES[key as keyof typeof GAME_DISPLAY_NAMES] || key)
                    .join(", ") || "None";

            const lastClaim = user.hoyolab.lastClaim ? discordTimestamp(user.hoyolab.lastClaim, "R") : "Never";

            embed.addFields({
                name: "🌟 Hoyolab",
                value: [
                    `**Account:** ${user.hoyolab.accountName || "Unknown"}`,
                    `**Games:** ${enabledGames}`,
                    `**Last Claim:** ${lastClaim}`,
                    `**Result:** ${user.hoyolab.lastClaimResult || "N/A"}`
                ].join("\n"),
                inline: false
            });
        } else {
            embed.addFields({
                name: "🌟 Hoyolab",
                value: "❌ Not configured",
                inline: false
            });
        }

        // Endfield status
        if (user.endfield?.accountToken) {
            const lastClaim = user.endfield.lastClaim ? discordTimestamp(user.endfield.lastClaim, "R") : "Never";

            embed.addFields({
                name: "🎮 Endfield",
                value: [
                    `**Account:** ${user.endfield.accountName || "Unknown"}`,
                    `**Last Claim:** ${lastClaim}`,
                    `**Result:** ${user.endfield.lastClaimResult || "N/A"}`
                ].join("\n"),
                inline: false
            });
        } else {
            embed.addFields({
                name: "🎮 Endfield",
                value: "❌ Not configured",
                inline: false
            });
        }

        // Silver Palace (Elementa) — credentials stay encrypted; only role metadata is shown
        if (user.silverPalace) {
            embed.addFields({
                name: `🏙️ ${SILVER_PALACE.name}`,
                value: [
                    `**Account:** ${user.silverPalace.accountName || "Unknown"}`,
                    `**Role UID:** ${user.silverPalace.roleUid}`,
                    `**Server:** ${user.silverPalace.worldId}`
                ].join("\n"),
                inline: false
            });
        } else {
            embed.addFields({
                name: `🏙️ ${SILVER_PALACE.name}`,
                value: "❌ Not configured",
                inline: false
            });
        }

        // Settings
        embed.addFields({
            name: "⚙️ Settings",
            value: `**Notify on Claim:** ${user.settings?.notifyOnClaim ? "✅ Enabled" : "❌ Disabled"}`,
            inline: false
        });

        // Recent Claim History (if any)
        const recentHistory = await getUserRecentClaimHistory(interaction.user.id, 5);
        if (recentHistory.length > 0) {
            const historyLines = recentHistory.map(entry => {
                const icon = entry.success ? "✅" : "❌";
                const time = discordTimestamp(entry.claimedAt, "R");
                const desc = entry.message ? ` - ${entry.message.slice(0, 50)}` : "";
                return `${icon} **${entry.game}** (${time})${desc}`;
            });
            embed.addFields({
                name: "📜 Recent Claim History",
                value: historyLines.join("\n"),
                inline: false
            });
        }

        await interaction.editReply({ embeds: [embed] });
    } catch (error) {
        logger.error(error, "Status command failed");
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: "❌ Failed to fetch status information." });
            } else {
                await interaction.reply({
                    content: "❌ Failed to fetch status information.",
                    flags: MessageFlags.Ephemeral
                });
            }
        } catch (e) {
            logger.error(e, "Failed to send error reply");
        }
    }
}
