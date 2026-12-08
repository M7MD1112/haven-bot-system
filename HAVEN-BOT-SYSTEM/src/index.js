require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  Events,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

const required = ["DISCORD_TOKEN", "GUILD_ID"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

const env = (key) => (process.env[key] || "").trim();
const serverName = env("SERVER_NAME") || "HAVEN";

const commands = [
  new SlashCommandBuilder()
    .setName("suggest")
    .setDescription("Send a suggestion to the HAVEN team")
    .addStringOption((option) =>
      option
        .setName("idea")
        .setDescription("Write your suggestion")
        .setRequired(true)
        .setMaxLength(1000)
    ),
  new SlashCommandBuilder()
    .setName("haven")
    .setDescription("Show HAVEN bot status and information"),
  new SlashCommandBuilder()
    .setName("suggestion")
    .setDescription("Manage a suggestion")
    .addStringOption((option) =>
      option
        .setName("action")
        .setDescription("Choose an action")
        .setRequired(true)
        .addChoices(
          { name: "Approve", value: "approve" },
          { name: "Decline", value: "decline" }
        )
    )
    .addStringOption((option) =>
      option
        .setName("message_id")
        .setDescription("ID of the suggestion message")
        .setRequired(true)
    ),
].map((command) => command.toJSON());

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(env("DISCORD_TOKEN"));
  await rest.put(
    Routes.applicationGuildCommands(client.user.id, env("GUILD_ID")),
    { body: commands }
  );
  console.log("Slash commands registered.");
}

function makeEmbed(title, description, color = 0x2563eb) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: `${serverName} • HAVEN SYSTEM` })
    .setTimestamp();
}

async function sendToChannel(channelId, embed) {
  if (!channelId) return;
  try {
    const channel = await client.channels.fetch(channelId);
    if (channel && channel.isTextBased()) await channel.send({ embeds: [embed] });
  } catch (error) {
    console.error(`Could not send to channel ${channelId}:`, error.message);
  }
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}`);
  try {
    await registerCommands();
  } catch (error) {
    console.error("Could not register slash commands:", error);
  }
});

client.on(Events.GuildMemberAdd, async (member) => {
  const welcome = makeEmbed(
    `Welcome to ${serverName} 🤍`,
    `يا هلا ومرحبا ${member}!\nنورت سيرفر **${serverName}**، نتمنى لك وقتاً ممتعاً بيننا.\n\nYou are member **#${member.guild.memberCount}**.`,
    0x22c55e
  ).setThumbnail(member.user.displayAvatarURL({ size: 256 }));

  await sendToChannel(env("WELCOME_CHANNEL_ID"), welcome);

  const roleId = env("AUTO_ROLE_ID");
  if (roleId) {
    try {
      const role = await member.guild.roles.fetch(roleId);
      if (!role) {
        console.error("AUTO_ROLE_ID does not match a role in this server.");
      } else {
        await member.roles.add(role, "HAVEN automatic member role");
      }
    } catch (error) {
      console.error("Could not assign auto role:", error.message);
    }
  }
});

client.on(Events.GuildMemberRemove, async (member) => {
  const user = member.user;
  const leave = makeEmbed(
    `Goodbye from ${serverName}`,
    `غادر السيرفر **${user.tag}**.\nنتمنى له التوفيق ونراه على خير.`,
    0xef4444
  ).setThumbnail(user.displayAvatarURL({ size: 256 }));

  await sendToChannel(env("LEAVE_CHANNEL_ID"), leave);
});

client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
  const channelId = env("VOICE_LOG_CHANNEL_ID");
  if (!channelId) return;

  const member = newState.member || oldState.member;
  if (!member || member.user.bot) return;

  const oldChannel = oldState.channel;
  const newChannel = newState.channel;
  if (oldChannel?.id === newChannel?.id) return;

  let description;
  let color = 0x64748b;

  if (!oldChannel && newChannel) {
    description = `🔊 دخل ${member} إلى **${newChannel.name}**`;
    color = 0x22c55e;
  } else if (oldChannel && !newChannel) {
    description = `🚪 خرج ${member} من **${oldChannel.name}**`;
    color = 0xef4444;
  } else if (oldChannel && newChannel) {
    description = `🔁 انتقل ${member} من **${oldChannel.name}** إلى **${newChannel.name}**`;
    color = 0xf59e0b;
  }

  if (description) {
    await sendToChannel(channelId, makeEmbed("Voice Activity", description, color));
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "haven") {
    const embed = makeEmbed(
      "HAVEN SYSTEM",
      `البوت يعمل بشكل طبيعي.\nServer: **${interaction.guild.name}**\nMembers: **${interaction.guild.memberCount}**`,
      0x2563eb
    );
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (interaction.commandName === "suggest") {
    const idea = interaction.options.getString("idea", true);
    const channelId = env("SUGGESTIONS_CHANNEL_ID");
    if (!channelId) {
      return interaction.reply({
        content: "Suggestion channel is not configured yet. Ask an admin to set SUGGESTIONS_CHANNEL_ID.",
        ephemeral: true,
      });
    }

    try {
      const channel = await client.channels.fetch(channelId);
      if (!channel || !channel.isTextBased()) throw new Error("Invalid suggestions channel");
      const embed = makeEmbed(
        "💡 New Suggestion",
        `**From:** ${interaction.user}\n\n${idea}`,
        0xf59e0b
      ).setThumbnail(interaction.user.displayAvatarURL({ size: 128 }));
      const message = await channel.send({ embeds: [embed] });
      await message.react("👍");
      await message.react("👎");
      return interaction.reply({ content: "Your suggestion has been submitted. Thank you!", ephemeral: true });
    } catch (error) {
      console.error("Suggestion submission failed:", error);
      return interaction.reply({ content: "Couldn't submit your suggestion. Please contact an admin.", ephemeral: true });
    }
  }

  if (interaction.commandName === "suggestion") {
    const canManage =
      interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages) ||
      (env("SUGGESTION_STAFF_ROLE_ID") &&
        interaction.member.roles?.cache?.has(env("SUGGESTION_STAFF_ROLE_ID")));

    if (!canManage) {
      return interaction.reply({ content: "You don't have permission to manage suggestions.", ephemeral: true });
    }

    const action = interaction.options.getString("action", true);
    const messageId = interaction.options.getString("message_id", true);
    const channelId = env("SUGGESTIONS_CHANNEL_ID");

    try {
      const channel = await client.channels.fetch(channelId);
      if (!channel || !channel.isTextBased()) throw new Error("Invalid suggestions channel");
      const message = await channel.messages.fetch(messageId);
      const status = action === "approve" ? "✅ Approved" : "❌ Declined";
      const updated = EmbedBuilder.from(message.embeds[0] || makeEmbed("Suggestion", ""))
        .addFields({ name: "Status", value: status, inline: true });
      await message.edit({ embeds: [updated] });
      return interaction.reply({ content: `Suggestion marked: ${status}`, ephemeral: true });
    } catch (error) {
      console.error("Suggestion moderation failed:", error);
      return interaction.reply({ content: "Couldn't find or update that suggestion. Check the message ID and channel.", ephemeral: true });
    }
  }
});

client.on(Events.Error, (error) => console.error("Discord client error:", error));

process.on("unhandledRejection", (error) => {
  console.error("Unhandled promise rejection:", error);
});

client.login(env("DISCORD_TOKEN"));
