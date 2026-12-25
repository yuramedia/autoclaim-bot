/**
 * Shared helper for applying a guild-wide embed color override.
 */

import type { EmbedBuilder } from "discord.js";

/**
 * Applies the guild color override to generated embeds in place.
 * Does nothing when no override is configured.
 * @param embeds - Embeds to update
 * @param color - Guild color (RGB int), or null/undefined to keep per-platform colors
 */
export function applyGuildEmbedColor(embeds: EmbedBuilder[], color: number | null | undefined): void {
    if (color === null || color === undefined) return;
    for (const embed of embeds) {
        embed.setColor(color);
    }
}
