/**
 * Message Handler
 * Handles messageCreate events to fix social media embeds
 */

import {
    Message,
    EmbedBuilder,
    AttachmentBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    type ButtonBuilder
} from "discord.js";
import { processUrls, PlatformId, type ProcessedUrl } from "../services/embed-fix";
import { getCachedGuildSettings, type IGuildSettings } from "../database/models/guild-settings";
import { getMaxDownloadSize } from "../constants/media-downloader";
import { checkAntihack } from "./antihack";
import { logger } from "../core/logger";
import { buildChoiceEmbed, MAX_CHOICES, normalizeChoices, pickRandomChoice } from "../utils/random-choice";

import type { VKRFormat } from "../types/media-downloader";

/** Platforms that VKrDownloader supports (video download). */
export const DOWNLOADABLE_PLATFORMS = new Set<PlatformId>([
    PlatformId.TWITTER,
    PlatformId.TIKTOK,
    PlatformId.INSTAGRAM,
    PlatformId.REDDIT,
    PlatformId.FACEBOOK,
    PlatformId.THREADS
]);

/**
 * Cache for storing video URLs and format details for interactive resolution selection.
 */
export const videoSelectionCache = new Map<
    string,
    { url: string; platform: PlatformId; formats?: VKRFormat[]; spoilered?: boolean }
>();

// Cache to avoid processing same message twice
const processedMessages = new Set<string>();
const MAX_PROCESSED_MESSAGES = 5000;
const CACHE_TTL = 60000; // 1 minute
const VIDEO_SELECTION_TTL = 15 * 60 * 1000; // 15 minutes
const MAX_VIDEO_SELECTIONS = 200;

/**
 * Creates a resolution selection menu for oversized videos.
 * @param formats - Available video formats
 * @param url - Original video URL
 * @param platform - Platform ID
 * @param spoilered - Whether the media should preserve SPOILER_ filename prefix
 * @returns Object containing the select menu and selection ID
 */
export function createResolutionSelectMenu(
    formats: VKRFormat[],
    url: string,
    platform: PlatformId,
    spoilered = false
): { selectMenu: StringSelectMenuBuilder; selectionId: string } {
    const selectionId = Date.now().toString(36) + Math.random().toString(36).substring(2);

    // Bound the cache to avoid memory leaks from excessive pending video selections
    if (videoSelectionCache.size >= MAX_VIDEO_SELECTIONS) {
        const oldestKey = videoSelectionCache.keys().next().value;
        if (oldestKey) videoSelectionCache.delete(oldestKey);
    }

    videoSelectionCache.set(selectionId, {
        url,
        platform,
        formats,
        spoilered
    });
    const expiryTimer = setTimeout(() => videoSelectionCache.delete(selectionId), VIDEO_SELECTION_TTL);
    if (typeof expiryTimer.unref === "function") expiryTimer.unref();

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(`res_select|${selectionId}`)
        .setPlaceholder("Video too large. Select a smaller resolution.")
        .addOptions(
            formats
                .slice(0, 25)
                .map((fmt, idx) =>
                    new StringSelectMenuOptionBuilder()
                        .setLabel(
                            `${fmt.format_id || "Unknown"} ${fmt.size ? `(${fmt.size})` : ""}`.trim().slice(0, 100)
                        )
                        .setValue(idx.toString())
                )
        );

    return { selectMenu, selectionId };
}

/**
 * Handles the !choice / !pilih prefix commands.
 * @param message - The incoming Discord message
 * @returns True when the message was a choice command and has been answered
 */
export async function handlePrefixChoice(message: Message): Promise<boolean> {
    const match = message.content.trim().match(/^!(?:choice|pilih)\b\s*([\s\S]*)$/i);
    if (!match) return false;

    try {
        const choices = normalizeChoices((match[1] ?? "").split(/[,\n]+/));
        if (choices.length < 2) {
            await message.reply("❌ Provide at least two distinct choices, separated by commas.");
            return true;
        }
        if (choices.length > MAX_CHOICES) {
            await message.reply(`❌ Too many choices (maximum ${MAX_CHOICES}).`);
            return true;
        }

        const picked = pickRandomChoice(choices);
        if (!picked) return true;

        await message.reply({
            embeds: [buildChoiceEmbed(choices, picked)],
            allowedMentions: { repliedUser: false }
        });
    } catch (error) {
        logger.error(error, "[handlePrefixChoice] Failed to pick a choice");
        await message.reply("❌ Failed to pick a choice.").catch(replyError => {
            logger.error(replyError, "[handlePrefixChoice] Failed to send error reply");
        });
    }
    return true;
}

/**
 * Handles the messageCreate event. Checks if the message contains social media URLs,
 * retrieves the appropriate rich embeds or media files according to guild settings,
 * posts them as a reply, and suppresses the original embeds.
 * @param message - The Discord message created
 * @returns A promise that resolves when handling is complete
 */
export async function handleMessage(message: Message): Promise<void> {
    try {
        // Skip bot and webhook messages
        if (message.author.bot) return;
        if (message.webhookId) return;

        let settings: IGuildSettings | undefined;

        if (message.guild) {
            // Skip if already processed (before hitting DB/antihack)
            if (processedMessages.has(message.id)) return;
            if (processedMessages.size >= MAX_PROCESSED_MESSAGES) {
                const oldestMsg = processedMessages.values().next().value;
                if (oldestMsg) processedMessages.delete(oldestMsg);
            }
            processedMessages.add(message.id);
            const dedupTimer = setTimeout(() => processedMessages.delete(message.id), CACHE_TTL);
            if (typeof dedupTimer.unref === "function") dedupTimer.unref();

            // Get guild settings once (cached, single DB read per TTL window)
            // and share it with the antihack check to avoid a duplicate query.
            settings = await getCachedGuildSettings(message.guild.id);

            // Antihack runs before utility commands so trap channels cannot be bypassed
            const antihackTriggered = await checkAntihack(message, settings);
            if (antihackTriggered) return;
        }

        // Prefix choice commands work in guilds (after antihack) and in DMs
        if (await handlePrefixChoice(message)) return;

        // Embed fix is guild-only
        if (!message.guild || !settings) return;

        // Skip if embed fix is disabled
        if (!settings.embedFix.enabled) return;

        // Process URLs in message
        const processedUrls = processUrls(message.content, settings.embedFix.disabledPlatforms as PlatformId[]);

        // Skip if no URLs found
        if (processedUrls.length === 0) return;

        try {
            // Process each URL in parallel
            const repliedFlags = await Promise.all(
                processedUrls.map(processed => processUrl(message, processed, settings))
            );

            // Only suppress original embeds if the bot actually sent a replacement reply
            if (repliedFlags.some(Boolean)) {
                const suppressTimer = setTimeout(async () => {
                    try {
                        const updatedMessage = await message.fetch();
                        if (updatedMessage.embeds.length > 0) {
                            await updatedMessage.suppressEmbeds(true);
                        }
                    } catch {
                        // Ignore if we don't have permission (Manage Messages required)
                    }
                }, 2000);
                if (typeof suppressTimer.unref === "function") suppressTimer.unref();
            }
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : String(error);
            logger.error("Error processing embed fix: %s", msg);
        }
    } catch (outerError: unknown) {
        const msg = outerError instanceof Error ? outerError.message : String(outerError);
        logger.error("Unexpected error in handleMessage: %s", msg);
    }
}

/**
 * Processes a single URL found in a message.
 * Depending on the platform, builds rich embeds, downloads and attaches media files,
 * or attaches resolution selection menus if the video size exceeds the server's limit.
 * @param message - The original Discord message
 * @param processed - The processed URL details
 * @param settings - The guild settings configuration
 * @returns A promise that resolves when processing is complete
 */
async function processUrl(message: Message, processed: ProcessedUrl, settings: IGuildSettings): Promise<boolean> {
    try {
        const embeds: EmbedBuilder[] = [];
        const files: AttachmentBuilder[] = [];
        const components: Array<ActionRowBuilder<StringSelectMenuBuilder | ButtonBuilder>> = [];
        let content = "";

        const canDownload = DOWNLOADABLE_PLATFORMS.has(processed.platform.id);
        const maxSizeLimit = getMaxDownloadSize(message.guild?.premiumTier);

        // Custom flow for Nyaa.si
        if (processed.platform.id === PlatformId.NYAA && processed.postId) {
            // postId format: "nyaa:1273100" or "sukebei:4181966#com-15"
            const match = processed.postId.match(/^(nyaa|sukebei):(\d+)(?:(#com-\d+))?$/);
            if (match) {
                const { fetchNyaaInfo, buildNyaaEmbed, fetchNyaaComment, buildNyaaCommentEmbed } =
                    await import("../services/nyaa");
                const provider = match[1] as "nyaa" | "sukebei";
                const viewId = match[2]!;
                const commentIdKey = match[3];

                if (commentIdKey) {
                    const commentId = commentIdKey.replace("#com-", "");
                    const commentData = await fetchNyaaComment(viewId, commentId, provider);
                    if (commentData) {
                        const commentEmbeds = await buildNyaaCommentEmbed(
                            commentData.comment,
                            commentData.torrentTitle,
                            processed.originalUrl,
                            provider,
                            commentData.infoHash,
                            viewId
                        );
                        embeds.push(...commentEmbeds);
                    }
                } else {
                    const nyaaInfo = await fetchNyaaInfo(viewId, provider);
                    if (nyaaInfo) {
                        const nyaaEmbeds = await buildNyaaEmbed(nyaaInfo, processed.originalUrl, provider, viewId);
                        embeds.push(...nyaaEmbeds);
                    }
                }
            }
        }
        // Custom flow for NekoBT
        else if (processed.platform.id === PlatformId.NEKOBT && processed.postId) {
            const { buildNekoBTEmbed } = await import("../services/nekobt");
            const nekobtEmbeds = await buildNekoBTEmbed(processed.originalUrl);
            if (nekobtEmbeds) {
                embeds.push(...nekobtEmbeds.embeds);
                if (nekobtEmbeds.components) {
                    components.push(...nekobtEmbeds.components);
                }
            }
        }
        // Custom flow for AmeNZB (Deprecated)
        else if (processed.platform.id === PlatformId.AMENZB && processed.postId) {
            logger.warn(`[AmeNZB] Received link for deprecated platform AmeNZB: ${processed.originalUrl}`);
            const { buildAmeNZBEmbed } = await import("../services/amenzb");
            const amenzbEmbed = await buildAmeNZBEmbed(processed.postId, processed.originalUrl);
            if (amenzbEmbed) {
                embeds.push(amenzbEmbed);
            }
        }
        // Custom flow for Tsukihime
        else if (processed.platform.id === PlatformId.TSUKIHIME && processed.postId) {
            const { buildTsukihimeEmbed } = await import("../services/tsukihime");
            const torrentId = parseInt(processed.postId, 10);
            if (!isNaN(torrentId)) {
                const tsukihimeEmbed = await buildTsukihimeEmbed(torrentId, processed.originalUrl);
                if (tsukihimeEmbed) {
                    embeds.push(...tsukihimeEmbed.embeds);
                    if (tsukihimeEmbed.components) {
                        components.push(...tsukihimeEmbed.components);
                    }
                    if (tsukihimeEmbed.files) {
                        files.push(...tsukihimeEmbed.files);
                    }
                }
            }
        }
        // Try to fetch rich post info for other platforms
        else if (settings.embedFix.richEmbeds) {
            const { fetchPostInfo, buildRichEmbed } = await import("../services/embed-builder");
            const postInfo = await fetchPostInfo(processed.fixedUrl, processed.platform, processed.postId);

            if (postInfo) {
                const richEmbeds = buildRichEmbed(postInfo, processed.platform, processed.originalUrl);
                embeds.push(...richEmbeds);

                const videoList =
                    postInfo.videos && postInfo.videos.length > 0
                        ? postInfo.videos
                        : postInfo.video
                          ? [postInfo.video]
                          : [];

                // Try to download and upload media if enabled (only for supported platforms)
                if (settings.embedFix.autoUpload && videoList.length > 0 && canDownload) {
                    const directDownloader = await import("../services/media-downloader");

                    const isDirectPlatform =
                        processed.platform.id === PlatformId.FACEBOOK ||
                        processed.platform.id === PlatformId.TWITTER ||
                        processed.platform.id === PlatformId.TIKTOK;

                    for (let idx = 0; idx < videoList.length; idx++) {
                        // Non-direct platforms download via original post URL once
                        if (!isDirectPlatform && idx > 0) break;

                        const videoUrl = videoList[idx]!;
                        let downloadResult;

                        // Facebook, Twitter, and TikTok provide direct MP4 URLs
                        if (isDirectPlatform) {
                            downloadResult = await directDownloader.downloadDirect(
                                videoUrl,
                                `${processed.platform.id}_video_${idx + 1}.mp4`,
                                maxSizeLimit
                            );

                            if (!downloadResult.success) {
                                downloadResult = await directDownloader.downloadMedia(
                                    processed.originalUrl,
                                    maxSizeLimit
                                );
                            }
                        } else {
                            downloadResult = await directDownloader.downloadMedia(processed.originalUrl, maxSizeLimit);
                        }

                        if (downloadResult.success && downloadResult.buffer) {
                            const attachment = new AttachmentBuilder(downloadResult.buffer, {
                                name: processed.spoilered
                                    ? `SPOILER_${downloadResult.filename}`
                                    : downloadResult.filename
                            });
                            files.push(attachment);
                        } else if (downloadResult.oversized && downloadResult.availableFormats) {
                            const { selectMenu } = createResolutionSelectMenu(
                                downloadResult.availableFormats,
                                processed.originalUrl,
                                processed.platform.id,
                                processed.spoilered
                            );
                            components.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu));
                        }
                    }
                }

                // If post has video but no file was attached and no select menu,
                // provide fixedUrl so Discord client native video player can unfurl
                if (videoList.length > 0 && files.length === 0 && components.length === 0) {
                    content = processed.spoilered ? `||${processed.fixedUrl}||` : processed.fixedUrl;
                    embeds.length = 0;
                }
            }
        }

        // If no rich embed, use fixed URL or try download
        if (embeds.length === 0) {
            // For platforms with download support, try to download media
            if (settings.embedFix.autoUpload && canDownload) {
                const { downloadMedia } = await import("../services/media-downloader");
                const downloadResult = await downloadMedia(processed.originalUrl, maxSizeLimit);

                if (downloadResult.success && downloadResult.buffer) {
                    const attachment = new AttachmentBuilder(downloadResult.buffer, {
                        name: processed.spoilered ? `SPOILER_${downloadResult.filename}` : downloadResult.filename
                    });
                    files.push(attachment);
                } else if (downloadResult.oversized && downloadResult.availableFormats) {
                    const { selectMenu } = createResolutionSelectMenu(
                        downloadResult.availableFormats,
                        processed.originalUrl,
                        processed.platform.id,
                        processed.spoilered
                    );
                    components.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu));
                } else if (processed.fixedUrl !== processed.originalUrl) {
                    // Fallback to fixed URL
                    content = processed.spoilered ? `||${processed.fixedUrl}||` : processed.fixedUrl;
                }
            } else if (processed.fixedUrl !== processed.originalUrl) {
                // Just send fixed URL (for Pixiv, Bluesky, etc.)
                content = processed.spoilered ? `||${processed.fixedUrl}||` : processed.fixedUrl;
            }
        }

        // Apply guild-wide embed color override when configured
        if (settings.embedFix.color !== null) {
            for (const embed of embeds) {
                embed.setColor(settings.embedFix.color);
            }
        }

        // Skip if nothing to send
        if (!content && embeds.length === 0 && files.length === 0 && components.length === 0) return false;

        // Reply to the message
        await message.reply({
            content: content || undefined,
            embeds: embeds.length > 0 ? embeds.slice(0, 10) : undefined,
            files: files.length > 0 ? files.slice(0, 10) : undefined,
            components: components.length > 0 ? components.slice(0, 5) : undefined,
            allowedMentions: { repliedUser: false }
        });
        return true;
    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        logger.error(`[processUrl] Error processing URL ${processed.originalUrl}: ${msg}`);
        return false;
    }
}
