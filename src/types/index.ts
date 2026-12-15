/**
 * Types barrel export
 * Central export point for all type definitions
 */

// Hoyolab types
export type { ClaimResult, GameConfig, GameAccount, TokenValidation, RedeemResult } from "./hoyolab";

// Endfield types
export type { EndfieldRoleResult, EndfieldClaimResult, EndfieldServiceOptions, EndfieldValidation } from "./endfield";

// Crunchyroll types
export type {
    CrunchyrollAuth,
    CrunchyrollEpisode,
    CrunchyrollEpisodes,
    FormattedEpisode,
    CrunchyrollSubtitle,
    CrunchyrollPlayResponse,
    LineupAnnouncement
} from "./crunchyroll";

// Code source types
export type { RedeemCode, HashblenResponse } from "./code-source";

// Embed types
export type { PostAuthor, PostStats, PostInfo } from "./embed";

// Embed Fix types
export { PlatformId } from "./embed-fix";
export type { PlatformConfig, ProcessedUrl } from "./embed-fix";

// Media Downloader types
export type { VKRResponse, VKRFormat, DownloadResult } from "./media-downloader";

// Common types
export type { InteractionHandler, ApiResponse, UserSettings, HoyolabGames } from "./common";

// Best Release types
export type { AnimeRelease, AnimeEntry } from "./bestrelease";

// Anime Metadata types
export type { AnimeApiResponse, AnimeMetadata } from "./anime-metadata";

// Jisho types
export type { JishoResult, JishoAPIResponse, JishoWord } from "./jisho";

// U2 Feed types
export type { FormattedU2Item, IU2FeedSettings } from "./u2-feed";

// Nyaa types
export type { NyaaTorrentInfo } from "./nyaa";

// ameNZB types
export type { AmeNZBImages, AmeNZBNewznabItem } from "./amenzb";

// Tsukihime types
export type {
    TsukihimeTorrent,
    TsukihimeAnime,
    TsukihimeImages,
    TsukihimeGroup,
    TsukihimeTracker,
    TsukihimeFile,
    TsukihimeAttachment
} from "./tsukihime";

// Antihack types
export type { AntihackBanResult, AntihackLogData } from "./antihack";

// YouTube Feed types
export type {
    YouTubeFeedEntry,
    FormattedYouTubeVideo,
    IYouTubeFeedSettings,
    IYouTubeFeedChannel
} from "./youtube-feed";

// NekoBT types
export type { NekoBTTorrentResponse, NekoBTTorrentData, NekoBTUploader, NekoBTGroup } from "./nekobt";

// Silver Palace types
export type {
    SilverPalaceCredentials,
    SilverPalaceRole,
    SilverPalaceRedeemResult,
    SilverPalaceHistoryEntry,
    SilverPalaceHistoryPage
} from "./silverpalace";
