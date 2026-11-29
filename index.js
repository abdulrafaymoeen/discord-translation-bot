const languageFlags = require("./languageFlags.js");
const laughterExpressions = require("./laughterExpressions.js");
const emojiPattern = require("./emojiPattern.js");

const { Client, Events, GatewayIntentBits } = require("discord.js");
const { Translate } = require("@google-cloud/translate").v2;
require("dotenv").config();

const TOKEN = process.env.BOT_TOKEN?.trim();
const googleApiKey = process.env.GOOGLE_API_KEY?.trim();

function readDiscordIds(name) {
    const ids = (process.env[name] ?? "").split(",").map((value) => value.trim());
    if (!ids.every((value) => /^\d{17,20}$/.test(value))) {
        throw new Error(`${name} must contain comma-separated Discord IDs.`);
    }
    return new Set(ids);
}

if (!TOKEN || !googleApiKey) {
    throw new Error("Set BOT_TOKEN and GOOGLE_API_KEY before starting the bot.");
}

const allowedServers = readDiscordIds("ALLOWED_GUILD_IDS");
const allowedChannels = readDiscordIds("ALLOWED_CHANNEL_IDS");
const translate = new Translate({ key: googleApiKey });

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
    allowedMentions: { parse: [], repliedUser: false },
});

const userMessageTimes = {}; // Store timestamps of user messages
const userIgnoreTimes = {}; // Store times when a user is ignored

client.once(Events.ClientReady, () => {
    console.log("Console Aware Discord Translation Bot is ready.");
});

client.on(Events.GuildCreate, async (guild) => {
    if (allowedServers.has(guild.id)) return;
    try {
        await guild.leave();
        console.log("Left a server outside the configured allowlist.");
    } catch {
        console.error("Could not leave a server outside the configured allowlist.");
    }
});

client.on(Events.MessageCreate, async (message) => {
    if (
        message.author.bot ||
        !allowedServers.has(message.guildId) ||
        !allowedChannels.has(message.channelId) ||
        !message.content.trim()
    ) {
        return;
    }

    const userId = message.author.id;

    // Skip translation for users who are being ignored
    if (
        userIgnoreTimes[userId] &&
        Date.now() - userIgnoreTimes[userId] < 3600000
    ) {
        // User is currently being ignored, skip translation
        return;
    }

    try {
        // Regex to detect laughter and emojis
        const laughterPattern = new RegExp(
            `^(${laughterExpressions.join("|")})$`,
            "i",
        );

        // Check if the message contains laughter or emojis
        if (
            laughterPattern.test(message.content) ||
            emojiPattern.test(message.content)
        ) {
            return; // Ignore the message if it contains laughter or emojis
        }

        // Handle rate limiting
        if (!userMessageTimes[userId]) {
            userMessageTimes[userId] = [];
        }

        const currentTime = Date.now();
        userMessageTimes[userId].push(currentTime);

        // Remove messages older than 10 seconds
        userMessageTimes[userId] = userMessageTimes[userId].filter(
            (time) => currentTime - time <= 10000,
        );

        setTimeout(() => {
            // Ensure userMessageTimes[userId] exists before accessing its length
            if (
                userMessageTimes[userId] &&
                userMessageTimes[userId].length == 3
            ) {
                message.reply("Please slow down.").catch(() => {
                    console.error("Could not send a rate limit reminder.");
                });
            }
        }, 5000);

        // Check for continued excessive behavior (next 10 seconds)
        setTimeout(() => {
            // Ensure userMessageTimes[userId] exists before accessing its length
            if (
                userMessageTimes[userId] &&
                userMessageTimes[userId].length == 6
            ) {
                message.reply("Translation is paused for your messages for an hour.").catch(() => {
                    console.error("Could not send a rate limit notice.");
                });
                userIgnoreTimes[userId] = Date.now(); // Ignore the user for an hour

                // Clean up the user's message record
                delete userMessageTimes[userId];
            }
        }, 10000);

        // Detect the language of the message
        const [detection] = await translate.detect(message.content);
        const sourceLanguage = detection.language;

        // If the message is in English, don't translate
        if (sourceLanguage === "en") {
            return;
        }

        // Get the flag for the detected language
        const flag = Object.hasOwn(languageFlags, sourceLanguage)
            ? languageFlags[sourceLanguage]
            : "🏳️";

        // Translate non-English messages to English
        const [translation] = await translate.translate(message.content, {
            from: sourceLanguage,
            to: "en",
            format: "text",
        });

        // Reply with the flag of the original language followed by the translation
        if (translation !== message.content) {
            await message.reply(`${flag}   ${translation}`);
        }
    } catch {
        console.error("Could not translate or reply to a message.");
    }
});

// Log in to Discord
client.login(TOKEN).catch(() => {
    console.error("Discord login failed. Check the bot token and enabled intents.");
    process.exitCode = 1;
});
