/**
 * Command registry — auto-discovers every command module in this directory
 * using Bun 1.5's `import.meta.glob`. Adding a new command file registers it
 * automatically for both interaction handling and slash command deployment.
 */

import type { AutocompleteInteraction, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

export interface CommandModule {
    data: SlashCommandBuilder;
    execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
    autocomplete?: (interaction: AutocompleteInteraction) => Promise<void>;
}

const modules = import.meta.glob<CommandModule>(["./*.ts", "!./index.ts", "!./**/*.test.ts"], {
    eager: true,
    import: "*"
});

/**
 * A list of all available command modules, sorted by filename for stability.
 */
export const commands: CommandModule[] = Object.keys(modules)
    .toSorted()
    .map(path => modules[path]!);

/**
 * A list of slash command JSON data objects for registration.
 */
export const commandsData = commands.map(cmd => cmd.data);
