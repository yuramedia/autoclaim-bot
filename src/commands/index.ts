import * as setupHoyolab from "./setup-hoyolab";
import * as setupHoyolabGames from "./setup-hoyolab-games";
import * as setupEndfield from "./setup-endfield";
import * as setupSilverPalace from "./setup-silverpalace";
import * as choice from "./choice";
import * as claim from "./claim";
import * as status from "./status";
import * as remove from "./remove";
import * as redeem from "./redeem";
import * as settings from "./settings";
import * as help from "./help";
import * as ping from "./ping";
import * as embedSettings from "./embed-settings";
import * as statistic from "./statistic";
import * as bestrelease from "./bestrelease";
import * as crunchyrollFeed from "./crunchyroll-feed";
import * as kbbi from "./kbbi";
import * as subcr from "./subcr";
import * as jisho from "./jisho";
import * as u2Feed from "./u2-feed";
import * as crrelease from "./crrelease";
import * as embedCommand from "./embed";
import * as antihack from "./antihack";
import * as cr from "./cr";
import * as youtube from "./youtube";

/**
 * A list of all available command modules.
 */
export const commands = [
    setupHoyolab,
    setupHoyolabGames,
    setupEndfield,
    setupSilverPalace,
    choice,
    claim,
    status,
    remove,
    settings,
    help,
    ping,
    statistic,
    redeem,
    embedSettings,
    bestrelease,
    crunchyrollFeed,
    kbbi,
    subcr,
    jisho,
    u2Feed,
    crrelease,
    embedCommand,
    antihack,
    cr,
    youtube
];

/**
 * A list of slash command JSON data objects for registration.
 */
export const commandsData = commands.map(cmd => cmd.data);
