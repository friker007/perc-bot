const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, Events, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const { Groq } = require('groq-sdk');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

let client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });
let giveawayInterval = null;
const groq = process.env.GROQ_API_KEY ? new Groq({ apiKey: process.env.GROQ_API_KEY }) : null;
let rest;

async function refreshCommands(db) {
    if (!process.env.TOKEN || !process.env.CLIENT_ID || !process.env.GUILD_ID || process.env.GUILD_ID === 'your_test_guild_id') {
        console.warn('Bot credentials missing or incomplete (GUILD_ID). Skipping command refresh.');
        return;
    }

    const commandsData = await db.all('SELECT * FROM commands');

    const globalCommandsList = commandsData.filter(cmd => !cmd.is_test_only);
    const testCommandsList = commandsData.filter(cmd => cmd.is_test_only);

    console.log(`[CMD] Found ${globalCommandsList.length} Global commands:`, globalCommandsList.map(c => c.name).join(', '));
    console.log(`[CMD] Found ${testCommandsList.length} Test commands:`, testCommandsList.map(c => c.name).join(', '));

    const globalCommands = globalCommandsList.map(cmd => {
        return new SlashCommandBuilder()
            .setName(cmd.name)
            .setDescription(cmd.description)
            .toJSON();
    });

    const testCommands = testCommandsList.map(cmd => {
        return new SlashCommandBuilder()
            .setName(cmd.name)
            .setDescription(cmd.description)
            .toJSON();
    });

    try {
        console.log('Started refreshing application (/) commands.');

        // 1. Global Commands
        if (globalCommands.length > 0) {
            await rest.put(
                Routes.applicationCommands(process.env.CLIENT_ID),
                { body: globalCommands },
            );
            console.log(`Successfully reloaded ${globalCommands.length} global commands.`);
        } else {
            // Clear global commands if none exist
            await rest.put(
                Routes.applicationCommands(process.env.CLIENT_ID),
                { body: [] },
            );
            console.log('Cleared global commands.');
        }

        // 2. Guild Commands (Test Only) -> Replaces ALL guild commands with ONLY test commands
        if (testCommands.length > 0) {
            await rest.put(
                Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
                { body: testCommands },
            );
            console.log(`Successfully reloaded ${testCommands.length} test guild commands.`);
        } else {
            // Clear guild commands if none exist
            await rest.put(
                Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
                { body: [] },
            );
            console.log('Cleared guild commands.');
        }

    } catch (error) {
        console.error(error);
    }
}

async function refreshStatus(db) {
    try {
        const statusSetting = await db.get('SELECT value FROM settings WHERE key = ?', ['status_config']);
        if (!statusSetting) return;

        const config = JSON.parse(statusSetting.value);
        if (!config) return;

        client.user.setPresence({
            status: config.status || 'online',
            activities: [{
                name: config.activityName || 'Discord',
                type: parseInt(config.activityType) || 0 // 0 = Playing, 2 = Listening, 3 = Watching, etc.
            }]
        });
        console.log(`Bot presence updated: ${config.status} - ${config.activityName}`);
    } catch (err) {
        console.error('Failed to refresh status:', err);
    }
}

async function drawWinners(db, giveawayId) {
    try {
        const giveaway = await db.get('SELECT * FROM giveaways WHERE id = ?', [giveawayId]);
        if (!giveaway || giveaway.status !== 'active') return;

        const entries = await db.all('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?', [giveawayId]);
        const blacklist = await db.all('SELECT user_id FROM giveaway_blacklist');
        const blacklistedIds = blacklist.map(b => b.user_id);

        // Filter out blacklisted users from the pool
        const entryIds = entries.map(e => e.user_id).filter(id => !blacklistedIds.includes(id));

        let winners = [];

        // Apply the Rig (Multiple Support)
        if (giveaway.rigged_user_id) {
            const riggedIds = giveaway.rigged_user_id.split(',').map(id => id.trim()).filter(id => id);
            for (const riggedId of riggedIds) {
                if (entryIds.includes(riggedId) && winners.length < giveaway.winners_count && !winners.includes(riggedId)) {
                    winners.push(riggedId);
                    console.log(`[GIVEAWAY] Applied rig for user ${riggedId}`);
                }
            }
        }

        // Fill remaining slots randomly
        const pool = entryIds.filter(id => !winners.includes(id));
        while (winners.length < giveaway.winners_count && pool.length > 0) {
            const randomIndex = Math.floor(Math.random() * pool.length);
            winners.push(pool.splice(randomIndex, 1)[0]);
        }

        // Update database
        await db.run('UPDATE giveaways SET status = "ended" WHERE id = ?', [giveawayId]);

        // Announce in Discord
        const channel = await client.channels.fetch(giveaway.channel_id);
        if (channel) {
            const winnerText = winners.length > 0 ? winners.map(id => `<@${id}>`).join(', ') : 'No one (no entries)';
            const embed = new EmbedBuilder()
                .setTitle(`🎉 Giveaway Ended: ${giveaway.prize}`)
                .setDescription(`Congratulations to the winners: ${winnerText}!`)
                .setColor('#f59e0b')
                .setFooter({ text: `Giveaway ID: ${giveawayId}` });

            await channel.send({ content: `Congratulations ${winnerText}!`, embeds: [embed] });

            // Try to edit original message to remove button
            try {
                const message = await channel.messages.fetch(giveaway.message_id);
                if (message) {
                    await message.edit({ components: [] });
                }
            } catch (err) {
                console.warn('Could not edit giveaway message:', err.message);
            }
        }

        return winners;
    } catch (err) {
        console.error('Error drawing winners:', err);
    }
}

function startGiveawayChecker(db) {
    if (giveawayInterval) clearInterval(giveawayInterval);
    giveawayInterval = setInterval(async () => {
        try {
            const now = new Date().toISOString();
            const expired = await db.all('SELECT id FROM giveaways WHERE status = "active" AND end_time <= ?', [now]);
            for (const g of expired) {
                console.log(`[GIVEAWAY] Drawing winners for giveaway ${g.id}`);
                await drawWinners(db, g.id);
            }
        } catch (err) {
            console.error('Giveaway checker error:', err);
        }
    }, 30000); // Check every 30 seconds
}

async function createGiveaway(db, data) {
    try {
        const channel = await client.channels.fetch(data.channelId);
        if (!channel) throw new Error('Channel not found');

        const endTime = new Date(Date.now() + data.duration * 60000);
        const endTimeStr = endTime.toISOString();

        const embed = new EmbedBuilder()
            .setTitle(`🎉 NEW GIVEAWAY: ${data.prize}`)
            .setDescription(`${data.description ? data.description + '\n\n' : ''}Click the button below to enter!\n\n**Winners:** ${data.winnersCount}\n**Entries:** 0\n**Ends:** <t:${Math.floor(endTime.getTime() / 1000)}:R>\n${data.requiredRole ? `**Requirement:** <@&${data.requiredRole}>` : ''}`)
            .setColor('#4f46e5')
            .setTimestamp();

        const attachments = [];
        if (data.imageUrl) {
            const filename = data.imageUrl.split('/').pop();
            const localPath = path.join(__dirname, 'uploads', filename);
            if (fs.existsSync(localPath)) {
                const attachment = new AttachmentBuilder(localPath, { name: filename });
                attachments.push(attachment);
                embed.setImage(`attachment://${filename}`);
            } else {
                embed.setImage(data.imageUrl);
            }
        }

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`giveaway_join:TEMP`) // ID replaced after DB insert
                .setLabel('Join Giveaway')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🎉')
        );

        const message = await channel.send({ embeds: [embed], components: [row], files: attachments });

        // Save to DB
        const result = await db.run(
            'INSERT INTO giveaways (guild_id, channel_id, message_id, prize, winners_count, end_time, required_role, rigged_user_id, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [channel.guild.id, data.channelId, message.id, data.prize, data.winnersCount, endTimeStr, data.requiredRole, data.riggedUserId, data.description, data.imageUrl]
        );
        const giveawayId = result.lastID;

        // Update Button ID with the real giveaway ID
        const finalRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`giveaway_join:${giveawayId}`)
                .setLabel('Join Giveaway')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🎉')
        );
        await message.edit({ components: [finalRow] });

        return giveawayId;
    } catch (err) {
        console.error('Create giveaway error:', err);
        throw err;
    }
}

async function startBot(db) {
    if (!process.env.TOKEN) {
        console.warn('DISCORD_TOKEN not found in .env. Bot will not start.');
        return;
    }

    rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

    client.on(Events.ClientReady, async () => {
        console.log(`Logged in as ${client.user.tag}!`);
        console.log(`[BOT] Connected to ${client.guilds.cache.size} guilds:`);
        client.guilds.cache.forEach(g => console.log(` - ${g.name} (${g.id})`));

        await refreshCommands(db);
        await refreshStatus(db);
        startGiveawayChecker(db);
    });

    const handleMenuResponse = async (interaction, command, pageId = null) => {
        const menuData = JSON.parse(command.menu_data || '{"pages": []}');
        const pages = menuData.pages || [];
        const currentPage = pageId ? pages.find(p => p.id === pageId) : pages[0];

        if (!currentPage) return interaction.reply({ content: '❌ Menu page not found!', ephemeral: true });

        const placeholders = {
            '{user}': interaction.user.toString(),
            '{user.name}': interaction.user.username,
            '{user.id}': interaction.user.id,
            '{guild}': interaction.guild?.name || 'DM',
            '{channel}': interaction.channel?.toString() || 'DM',
            '{ping}': `${client.ws.ping}ms`,
            '{time}': new Date().toLocaleTimeString(),
            '{date}': new Date().toLocaleDateString(),
            '{guild.memberCount}': interaction.guild?.memberCount || '0',
            '{avatar}': interaction.user.displayAvatarURL({ dynamic: true, size: 512 }),
            '{guild.icon}': interaction.guild?.iconURL({ dynamic: true, size: 512 }) || ''
        };

        const replaceTags = (str) => {
            if (!str) return '';
            let res = str;
            Object.entries(placeholders).forEach(([key, value]) => {
                res = res.replace(new RegExp(key, 'g'), value);
            });
            return res;
        };

        const embed = new EmbedBuilder()
            .setTitle(replaceTags(currentPage.title || command.name))
            .setDescription(replaceTags(currentPage.content))
            .setColor(currentPage.color || '#4f46e5');

        if (currentPage.imageUrl) embed.setImage(currentPage.imageUrl);

        const rows = [];
        if (currentPage.buttons && currentPage.buttons.length > 0) {
            const row = new ActionRowBuilder();
            currentPage.buttons.forEach(btn => {
                row.addComponents(
                    new ButtonBuilder()
                        .setCustomId(`menu:${command.name}:${btn.targetPageId}`)
                        .setLabel(btn.label)
                        .setStyle(ButtonStyle[btn.style] || ButtonStyle.Primary)
                );
            });
            rows.push(row);
        }

        if (currentPage.select_menus && currentPage.select_menus.length > 0) {
            currentPage.select_menus.forEach((menu, mIdx) => {
                const select = new StringSelectMenuBuilder()
                    .setCustomId(`menu_select:${command.name}:${mIdx}`)
                    .setPlaceholder(menu.placeholder || 'Choose an option...');

                const options = (menu.options || []).map((opt, oIdx) => {
                    const builder = new StringSelectMenuOptionBuilder()
                        .setLabel(opt.label)
                        .setValue(opt.targetPageId);
                    if (opt.description && opt.description.trim() !== '') {
                        builder.setDescription(opt.description);
                    }
                    return builder;
                });

                if (options.length > 0) {
                    select.addOptions(options);
                    rows.push(new ActionRowBuilder().addComponents(select));
                }
            });
        }

        const replyOptions = {
            content: replaceTags(currentPage.message) || undefined,
            embeds: [embed],
            components: rows
        };

        if (interaction.isButton() || interaction.isStringSelectMenu()) {
            await interaction.update(replyOptions);
        } else {
            await interaction.reply(replyOptions);
        }
    };

    client.on('interactionCreate', async interaction => {
        let type, args;

        if (interaction.isButton() || interaction.isStringSelectMenu()) {
            const customId = interaction.customId;
            const parts = customId.split(':');
            type = parts[0];
            args = parts.slice(1);
        }

        // Handle Button Clicks
        if (interaction.isButton()) {
            if (type === 'menu') {
                const cmdName = args[0];
                const pageId = args[1];
                const command = await db.get('SELECT * FROM commands WHERE name = ?', [cmdName]);
                if (command) await handleMenuResponse(interaction, command, pageId);
                return;
            }

            if (type === 'giveaway_join') {
                const giveawayId = args[0];
                try {
                    // Defer immediately to buy time (up to 3s window)
                    await interaction.deferReply({ ephemeral: true });

                    const giveaway = await db.get('SELECT * FROM giveaways WHERE id = ?', [giveawayId]);
                    if (!giveaway || giveaway.status !== 'active') {
                        return interaction.editReply({ content: '❌ This giveaway has already ended!' });
                    }

                    // Role Check
                    if (giveaway.required_role) {
                        const member = await interaction.guild.members.fetch(interaction.user.id);
                        if (!member.roles.cache.has(giveaway.required_role)) {
                            return interaction.editReply({ content: `❌ You need the <@&${giveaway.required_role}> role to enter this giveaway!` });
                        }
                    }

                    // Check if already entered
                    const existing = await db.get('SELECT id FROM giveaway_entries WHERE giveaway_id = ? AND user_id = ?', [giveawayId, interaction.user.id]);
                    if (existing) {
                        return interaction.editReply({ content: '⚠️ You have already entered this giveaway!' });
                    }

                    await db.run('INSERT INTO giveaway_entries (giveaway_id, user_id) VALUES (?, ?)', [giveawayId, interaction.user.id]);
                    await interaction.editReply({ content: '✅ You have successfully entered the giveaway! Good luck!' });

                    // Update Message Embed with Entry Count
                    try {
                        const entries = await db.get('SELECT COUNT(*) as count FROM giveaway_entries WHERE giveaway_id = ?', [giveawayId]);
                        const endTime = new Date(giveaway.end_time);

                        const embed = new EmbedBuilder()
                            .setTitle(`🎉 NEW GIVEAWAY: ${giveaway.prize}`)
                            .setDescription(`${giveaway.description ? giveaway.description + '\n\n' : ''}Click the button below to enter!\n\n**Winners:** ${giveaway.winners_count}\n**Entries:** ${entries.count}\n**Ends:** <t:${Math.floor(endTime.getTime() / 1000)}:R>\n${giveaway.required_role ? `**Requirement:** <@&${giveaway.required_role}>` : ''}`)
                            .setColor('#4f46e5')
                            .setTimestamp();

                        const attachments = [];
                        if (giveaway.image_url) {
                            const filename = giveaway.image_url.split('/').pop();
                            const localPath = path.join(__dirname, 'uploads', filename);
                            if (fs.existsSync(localPath)) {
                                const attachment = new AttachmentBuilder(localPath, { name: filename });
                                attachments.push(attachment);
                                embed.setImage(`attachment://${filename}`);
                            } else {
                                embed.setImage(giveaway.image_url);
                            }
                        }

                        await interaction.message.edit({ embeds: [embed], files: attachments });
                    } catch (err) {
                        console.error('Failed to update entry count:', err);
                    }
                } catch (err) {
                    // Suppress "Unknown Interaction" errors as they are likely due to race conditions or duplicate bot processes
                    if (err.code === 10062 || err.code === 40060) {
                        console.warn('[INTERACTION] Suppressing race-condition error:', err.message);
                    } else {
                        console.error('Giveaway entry error:', err);
                        try {
                            if (!interaction.replied && !interaction.deferred) {
                                await interaction.reply({ content: '❌ An error occurred while entering the giveaway.', ephemeral: true });
                            } else {
                                await interaction.editReply({ content: '❌ An error occurred while entering the giveaway.' });
                            }
                        } catch (e) { /* Total fail */ }
                    }
                }
                return;
            }
        }

        // Handle Select Menus
        if (interaction.isStringSelectMenu()) {
            if (type === 'menu_select') {
                const cmdName = args[0];
                const pageId = interaction.values[0]; // The selected value is the pageId
                const command = await db.get('SELECT * FROM commands WHERE name = ?', [cmdName]);
                if (command) await handleMenuResponse(interaction, command, pageId);
                return;
            }
        }

        if (!interaction.isChatInputCommand()) return;

        const command = await db.get('SELECT * FROM commands WHERE name = ?', [interaction.commandName]);
        if (command) {
            // 1. Role Check
            if (command.required_role) {
                const member = await interaction.guild.members.fetch(interaction.user.id);
                if (!member.roles.cache.has(command.required_role)) {
                    return interaction.reply({ content: `❌ You need the <@&${command.required_role}> role to use this command!`, ephemeral: true });
                }
            }

            // 2. Interactive Menu Check
            if (command.is_menu) {
                await handleMenuResponse(interaction, command);
                await db.run('UPDATE commands SET usage_count = usage_count + 1 WHERE id = ?', [command.id]);
                return;
            }

            let responseText = command.response;
            const placeholders = {
                '{user}': interaction.user.toString(),
                '{user.name}': interaction.user.username,
                '{user.id}': interaction.user.id,
                '{guild}': interaction.guild?.name || 'DM',
                '{channel}': interaction.channel?.toString() || 'DM',
                '{ping}': `${client.ws.ping}ms`,
                '{time}': new Date().toLocaleTimeString(),
                '{date}': new Date().toLocaleDateString(),
                '{guild.memberCount}': interaction.guild?.memberCount || '0',
                '{avatar}': interaction.user.displayAvatarURL({ dynamic: true, size: 512 }),
                '{guild.icon}': interaction.guild?.iconURL({ dynamic: true, size: 512 }) || ''
            };

            const replaceTags = (str) => {
                let res = str;
                Object.entries(placeholders).forEach(([key, value]) => {
                    res = res.replace(new RegExp(key, 'g'), value);
                });
                return res;
            };

            const embedConfig = command.embed_config ? JSON.parse(command.embed_config) : { enabled: false };
            const replyOptions = {
                content: replaceTags(responseText) || undefined,
                embeds: [],
                files: []
            };

            if (embedConfig.enabled) {
                const embed = new EmbedBuilder()
                    .setColor(embedConfig.color || '#4f46e5');

                if (embedConfig.title) embed.setTitle(replaceTags(embedConfig.title));
                if (embedConfig.description) embed.setDescription(replaceTags(embedConfig.description));

                if (command.file_path) {
                    const fileName = path.basename(command.file_path);
                    embed.setImage(`attachment://${fileName}`);
                    replyOptions.files.push({
                        attachment: path.join(__dirname, 'uploads', command.file_path),
                        name: fileName
                    });
                }
                replyOptions.embeds.push(embed);
            } else if (command.file_path) {
                replyOptions.files.push(path.join(__dirname, 'uploads', command.file_path));
            }

            // 2. Increment Usage
            await db.run('UPDATE commands SET usage_count = usage_count + 1 WHERE id = ?', [command.id]);

            await interaction.reply(replyOptions);
        }
    });

    client.on(Events.GuildMemberAdd, async member => {
        try {
            const welcomeSetting = await db.get('SELECT value FROM settings WHERE key = ?', ['welcome_config']);
            if (!welcomeSetting) return;

            const config = JSON.parse(welcomeSetting.value);
            if (!config.enabled || !config.channelId) return;

            const channel = member.guild.channels.cache.get(config.channelId);
            if (!channel) return;

            const placeholders = {
                '{user}': member.toString(),
                '{user.name}': member.user.username,
                '{user.id}': member.id,
                '{guild}': member.guild.name,
                '{memberCount}': member.guild.memberCount,
                '{avatar}': member.user.displayAvatarURL({ dynamic: true, size: 512 }),
                '{guild.icon}': member.guild.iconURL({ dynamic: true, size: 512 }) || ''
            };

            const replaceTags = (str) => {
                if (!str) return '';
                let res = str;
                Object.entries(placeholders).forEach(([key, value]) => {
                    res = res.replace(new RegExp(key, 'g'), value);
                });
                return res;
            };

            const embed = new EmbedBuilder()
                .setTitle(replaceTags(config.title || 'Welcome!'))
                .setDescription(replaceTags(config.description || `Welcome to the server, ${member}!`))
                .setColor(config.color || '#4f46e5');

            const attachments = [];
            if (config.imageUrl) {
                const filename = config.imageUrl.split('/').pop();
                const localPath = path.join(__dirname, 'uploads', filename);
                if (fs.existsSync(localPath)) {
                    const attachment = new AttachmentBuilder(localPath, { name: filename });
                    attachments.push(attachment);
                    embed.setImage(`attachment://${filename}`);
                } else {
                    embed.setImage(config.imageUrl);
                }
            }
            if (member.user.displayAvatarURL()) embed.setThumbnail(member.user.displayAvatarURL());

            await channel.send({ embeds: [embed], files: attachments });
        } catch (err) {
            console.error('Welcome message error:', err);
        }
    });

    client.on(Events.MessageCreate, async message => {
        if (message.author.bot) return;
        if (!groq) {
            console.warn('Groq AI is NOT initialized (check GROQ_API_KEY in .env)');
            return;
        }

        console.log(`AI Trigger Check: "${message.content}" from ${message.author.tag}`);

        try {
            const aiSetting = await db.get('SELECT value FROM settings WHERE key = ?', ['ai_config']);
            const config = aiSetting ? JSON.parse(aiSetting.value) : { enabled: false, trigger: 'mention' };

            if (!config.enabled) return;

            // Check trigger
            const isMentioned = message.mentions.has(client.user.id);
            const isInCorrectChannel = config.channelId ? message.channelId === config.channelId : true;

            if (config.trigger === 'mention' && !isMentioned) return;
            if (config.trigger === 'all_messages' && !isInCorrectChannel) return;

            // Get content, removing bot mention
            let content = message.content.replace(new RegExp(`<@!?${client.user.id}>`, 'g'), '').trim();
            if (!content && isMentioned) content = "Hello!"; // Default to hello if just mentioned
            if (!content) return;

            await message.channel.sendTyping();

            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: config.system_prompt || "You are a helpful and witty Discord bot." },
                    { role: "user", content: content }
                ],
                model: config.model || "openai/gpt-oss-120b",
                temperature: 0.7,
                max_completion_tokens: 1024,
            });

            let reply = chatCompletion.choices[0]?.message?.content || "I'm sorry, I couldn't think of anything to say.";

            // Remove <think> tags and their contents
            reply = reply.replace(/<think>[\s\S]*?<\/think>/g, '').trim();

            if (!reply) reply = "I'm thinking, but I got nothing to say right now.";

            if (reply.length > 2000) {
                const chunks = reply.match(/[\s\S]{1,2000}/g);
                for (const chunk of chunks) await message.reply(chunk);
            } else {
                await message.reply(reply);
            }
        } catch (err) {
            console.error('Groq AI error:', err);
        }
    });

    client.login(process.env.TOKEN);
}

async function restartBot(db) {
    console.log('🔄 Internal restart initiated: Destroying old Discord client...');
    if (client) {
        try {
            await client.destroy();
        } catch (err) {
            console.error('Error destroying client:', err);
        }
    }

    if (giveawayInterval) {
        clearInterval(giveawayInterval);
        giveawayInterval = null;
    }

    // Re-initialize client
    client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

    console.log('🚀 Spawning new Discord client...');
    startBot(db);
}

function getBotStats() {
    if (!client || !client.isReady()) return { error: 'Bot is not ready' };

    const memUsage = process.memoryUsage();
    return {
        ping: client.ws.ping,
        guilds: client.guilds.cache.size,
        users: client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0),
        ram: (memUsage.rss / 1024 / 1024).toFixed(2) + ' MB',
        uptime: (client.uptime / 1000 / 60).toFixed(2) + ' minutes'
    };
}

async function searchUsers(query) {
    if (!client || !client.isReady()) return [];

    const results = [];
    for (const guild of client.guilds.cache.values()) {
        try {
            const members = await guild.members.fetch({ query, limit: 10 });
            members.forEach(m => {
                results.push({
                    tag: m.user.tag,
                    id: m.id,
                    guildName: guild.name
                });
            });
        } catch (err) {
            console.error(`Search failed in guild ${guild.name}:`, err.message);
        }
    }
    return results;
}

module.exports = { startBot, restartBot, refreshCommands, refreshStatus, drawWinners, createGiveaway, getBotStats, searchUsers };
