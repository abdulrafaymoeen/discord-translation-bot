# <sub>Console</sub> Discord Translation Bot

**Project date** · January 2025

A Discord bot that detects the language of messages in configured channels and replies in English with a language flag. It skips English messages, emoji-only messages, common laughter, and messages from other bots.

**Legacy prototype** by AbdulRafay Moeen. This is the earliest project in his AI-assisted development portfolio.

## Setup

1. Use Node.js 22 or later and install the locked dependencies with `npm ci`.
2. Create a Discord bot and enable the [Message Content intent](https://docs.discord.com/developers/events/gateway#message-content-intent). Grant it View Channel, Send Messages, and Read Message History in the channels cleared for translation.
3. Enable [Google Cloud Translation Basic](https://docs.cloud.google.com/translate/docs/authentication#api-keys) and create an API key restricted to Cloud Translation. Usage is billed to the operator's Google Cloud project. [Cloud Translation pricing](https://cloud.google.com/products/translate/pricing)
4. Copy `.env.example` to `.env`. Set `BOT_TOKEN` and `GOOGLE_API_KEY`. Set `ALLOWED_GUILD_IDS` and `ALLOWED_CHANNEL_IDS` to comma-separated Discord server and channel IDs. Both lists are required.
5. Run `npm start`.

## Use in Discord

Send a message in a language other than English to an allowed channel. The bot replies in that channel with the English translation and a flag for the detected language. Discord is the interface for this project.

## Message handling

The bot sends eligible message text to Google Cloud for language detection and translation, then posts the result in the source channel. Tell channel members about this processing before enabling the bot. Rate limiting uses in-memory timestamps. The bot does not write message transcripts or forward moderation notices to another channel.

## License

Original code is covered by the [Console Personal Use License](LICENSE). Personal use and testing are free. Commercial use requires prior written permission. Dependencies retain their own terms.
