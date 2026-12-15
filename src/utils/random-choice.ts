/**
 * Random choice helpers shared by the /choice slash command and the
 * !choice / !pilih prefix commands.
 */

import { randomInt } from "crypto";
import { EmbedBuilder } from "discord.js";

/** Maximum number of choices accepted by both the slash and prefix commands. */
export const MAX_CHOICES = 10;

/**
 * Normalise raw user input into a unique list of non-empty choices.
 * @param values - Raw option strings
 * @returns Deduped choices (case-insensitive, first spelling preserved)
 */
export function normalizeChoices(values: string[]): string[] {
    const seen = new Set<string>();
    const result: string[] = [];

    for (const value of values) {
        const trimmed = value.trim();
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(trimmed);
    }

    return result;
}

/**
 * Pick one choice uniformly at random.
 * @param choices - Normalised choices (must be non-empty)
 * @returns The selected choice, or null when the list is empty
 */
export function pickRandomChoice(choices: string[]): string | null {
    if (choices.length === 0) return null;
    return choices[randomInt(choices.length)] ?? null;
}

/**
 * Build the public result embed.
 * @param choices - All available choices
 * @param picked - The randomly selected choice
 */
export function buildChoiceEmbed(choices: string[], picked: string): EmbedBuilder {
    const shown = choices.slice(0, MAX_CHOICES);
    const lines = shown.map(choice => `• ${choice}`);
    if (choices.length > MAX_CHOICES) {
        lines.push(`…and ${choices.length - MAX_CHOICES} more`);
    }

    return new EmbedBuilder()
        .setTitle("🎲 Random Choice")
        .setColor(0x5865f2)
        .setDescription(`**${picked}**`)
        .addFields({
            name: `Options (${choices.length})`,
            value: lines.join("\n").slice(0, 1000),
            inline: false
        })
        .setTimestamp();
}
