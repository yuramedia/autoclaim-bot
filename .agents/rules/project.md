---
description: Project-specific rules and conventions for autoclaim-bot
activation: always_on
---

# Autoclaim Bot Project Rules

## Project Overview

This is a Discord bot for daily claims (Hoyolab, Endfield/SKPORT), Crunchyroll/U2/YouTube feeds, and server utilities.

## Technology Stack

- **Runtime**: Bun
- **Framework**: Discord.js
- **Database**: MongoDB
- **Language**: TypeScript
- **Formatter**: Bun 1.5 built-in `bun fmt` (reads `.oxfmtrc.json`)
- **Linter**: Bun 1.5 built-in `bun lint` (reads `.oxlintrc.json`)

## Code Conventions

### File Structure

- Commands go in `src/commands/` and are auto-registered via `import.meta.glob` in `src/commands/index.ts`
- Services go in `src/services/`
- Interaction/modal/select handlers go in `src/handlers/`
- Types/interfaces go in `src/types/`
- Utilities go in `src/utils/`

### Commands

- All slash commands should be in separate files under `src/commands/`
- Use the `SlashCommandBuilder` for defining commands
- Export `data` (command definition) and `execute` (handler function)

### Services

- Keep external API interactions in service files
- Services should be singleton or static class methods
- Handle errors gracefully and return meaningful error messages

### Environment Variables

- All secrets should be in `.env` file, including `CR_ETP_RT`
- Reference `.env.example` for required variables
- Use `config.<section>.<key>` in code; never read `process.env` outside `src/config.ts`

## Scripts

- `bun run dev` - Start development server
- `bun run start` - Start the bot (sharded)
- `bun run deploy` - Deploy slash commands to Discord
- `bun run test` - Run the test suite
- `bun run typecheck` - Type-check with built-in `bun check`
- `bun run format` - Format all files with built-in `bun fmt`
- `bun run format:check` - Check formatting without writing
- `bun run lint` - Lint with built-in `bun lint`
- `bun run lint:fix` - Auto-fix lint issues

## Best Practices

- Always handle Discord API rate limits
- Use embeds for rich message formatting
- Store user credentials securely in MongoDB
- Log errors with sufficient context for debugging
