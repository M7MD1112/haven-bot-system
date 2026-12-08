# HAVEN BOT SYSTEM

A simple Discord.js v14 bot for the HAVEN server.

## Features

- Arabic/English welcome message when a member joins.
- Farewell message when a member leaves.
- Voice join, leave, and move logs.
- Automatic role assignment to new members.
- `/suggest` command to submit suggestions.
- `/suggestion` command for staff to approve or decline a suggestion.
- `/haven` status command.

## 1. Create the Discord application

1. Create an application in the Discord Developer Portal.
2. Add a Bot user and copy its token.
3. Enable **Server Members Intent** and **Voice States Intent** under Bot > Privileged Gateway Intents.
4. Invite the bot with scopes `bot` and `applications.commands`.
5. Bot permissions needed:
   - View Channels
   - Send Messages
   - Embed Links
   - Read Message History
   - Add Reactions
   - Manage Roles (only if using auto-role)
6. Move the bot's role above the role it must assign in Server Settings > Roles.

Do not enable Administrator.

## 2. Configure environment variables

Copy `.env.example` to `.env` for local testing, then fill in the values.
On Railway, add the same values in the service's **Variables** tab.

Required:
- `DISCORD_TOKEN`: bot token (secret).
- `GUILD_ID`: HAVEN server ID.

Channel IDs:
- `WELCOME_CHANNEL_ID`
- `LEAVE_CHANNEL_ID`
- `VOICE_LOG_CHANNEL_ID`
- `SUGGESTIONS_CHANNEL_ID`

Optional:
- `AUTO_ROLE_ID`: role to assign to each new member. Leave blank to disable.
- `SUGGESTION_STAFF_ROLE_ID`: staff role allowed to moderate suggestions. If blank, users with Manage Messages can moderate.
- `SERVER_NAME`: defaults to HAVEN.

To copy an ID in Discord, enable Developer Mode in User Settings > Advanced, then right-click the server/channel/role and choose Copy ID.

## 3. Deploy to Railway using GitHub

1. Create a GitHub repository, for example `haven-bot-system`.
2. Upload all files and folders from this project. Do not upload `.env` or any real token.
3. In Railway, open the service and choose **Connect Repo**.
4. Select the repository and deploy.
5. Open the service's **Variables** tab and add the environment variables listed above.
6. Railway should run `npm start` automatically using the `start` script in `package.json`.

This is a Discord gateway bot; it does not need a public domain or HTTP port.

## 4. Important Discord settings

In Developer Portal > Bot > Privileged Gateway Intents:
- Server Members Intent: ON (required for welcome, leave, and auto-role).
- Presence Intent: OFF (not used).
- Message Content Intent: OFF (not used).
- Voice States Intent: included through the bot's gateway intents; no privileged toggle is required for standard voice state events.

## 5. Commands

- `/haven` — show bot status.
- `/suggest idea:<text>` — submit a suggestion.
- `/suggestion action:<approve|decline> message_id:<id>` — staff moderation.

Slash commands are registered automatically for the configured `GUILD_ID` on startup.

## Troubleshooting

- **Bot is online but no welcome/leave events:** make sure Server Members Intent is enabled in the Developer Portal and `WELCOME_CHANNEL_ID` / `LEAVE_CHANNEL_ID` are correct.
- **Auto-role fails:** ensure `AUTO_ROLE_ID` is correct and the bot's highest role is above the target role. Give Manage Roles permission.
- **Voice logs missing:** check `VOICE_LOG_CHANNEL_ID`, and give the bot View Channel, Send Messages, and Embed Links there.
- **Suggestions fail:** check `SUGGESTIONS_CHANNEL_ID`, and allow Send Messages, Embed Links, Read Message History, and Add Reactions there.
- **Commands do not appear:** check `GUILD_ID`, wait briefly, and restart/redeploy the service.

Keep the bot token private. If it is ever exposed, reset it in the Developer Portal immediately.
