const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const { setup } = require('./database');
const { startBot, restartBot, refreshCommands, refreshStatus, drawWinners, createGiveaway, getBotStats, searchUsers } = require('./bot');
const session = require('express-session');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

process.on('uncaughtException', (err) => console.error('UNCAUGHT:', err));
process.on('unhandledRejection', (reason) => console.error('UNHANDLED:', reason));

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: process.env.NODE_ENV === 'production' ? false : 'http://localhost:5173',
        credentials: true
    }
});
const port = 3001;

// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../dashboard/dist')));

// --- SOCKET.IO LOG STREAMING ---
const originalLog = console.log;
const originalError = console.error;

const streamLog = (type, args) => {
    const message = args.map(arg =>
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
    ).join(' ');

    io.emit('server_log', {
        type,
        message,
        timestamp: new Date().toLocaleTimeString()
    });
};

console.log = (...args) => {
    originalLog(...args);
    streamLog('info', args);
};

console.error = (...args) => {
    originalError(...args);
    streamLog('error', args);
};

io.on('connection', (socket) => {
    originalLog(`[SOCKET] Client connected: ${socket.id}`);
    socket.emit('server_log', {
        type: 'info',
        message: 'Connected to PERCOCET® Live Console.',
        timestamp: new Date().toLocaleTimeString()
    });

    socket.on('restart_bot', () => {
        console.log('🔄 Restart signal received from dashboard...');
        restartBot(db);
    });

    socket.on('console_command', async (cmd) => {
        const input = cmd.trim();
        const args = input.split(' ');
        const command = args[0].toLowerCase();

        console.log(`> ${input}`);

        switch (command) {
            case 'help':
                console.log('--- Available Commands ---');
                console.log('• reload - Refresh slash commands');
                console.log('• restart / rs - Reboot the bot client');
                console.log('• ping - Check API latency');
                console.log('• stats - Show bot performance metrics');
                console.log('• status <online|idle|dnd> <text> - Set bot presence');
                console.log('• users <query> - Search for guild members');
                console.log('--------------------------');
                break;

            case 'ping':
                const info = getBotStats();
                console.log(info.error ? `❌ ${info.error}` : `🏓 Pong! API Latency: ${info.ping}ms`);
                break;

            case 'reload':
                console.log('🔄 Manually refreshing application commands...');
                await refreshCommands(db);
                break;

            case 'restart':
            case 'rs':
                console.log('🔄 Restarting bot client via command...');
                restartBot(db);
                break;

            case 'stats':
                const s = getBotStats();
                if (s.error) {
                    console.log(`❌ ${s.error}`);
                } else {
                    console.log('--- Bot Stats ---');
                    console.log(`• RAM: ${s.ram}`);
                    console.log(`• Ping: ${s.ping}ms`);
                    console.log(`• Uptime: ${s.uptime}`);
                    console.log(`• Guilds: ${s.guilds}`);
                    console.log(`• Users: ${s.users}`);
                }
                break;

            case 'status':
                if (args.length < 3) {
                    console.log('❌ Usage: status <online|idle|dnd> <activity text>');
                } else {
                    const type = args[1];
                    const text = args.slice(2).join(' ');
                    // Mock small config to trigger status update
                    await db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
                        ['status_config', JSON.stringify({ status: type, activityName: text, activityType: '0' })]);
                    await refreshStatus(db);
                    console.log(`✅ Status updated to: ${type} - ${text}`);
                }
                break;

            case 'users':
                if (args.length < 2) {
                    console.log('❌ Usage: users <query>');
                } else {
                    const query = args.slice(1).join(' ');
                    console.log(`🔍 Searching for "${query}"...`);
                    const matches = await searchUsers(query);
                    if (matches.length === 0) {
                        console.log('❌ No members found.');
                    } else {
                        matches.forEach(m => console.log(`• ${m.tag} (${m.id}) [${m.guildName}]`));
                    }
                }
                break;

            default:
                console.log(`❌ Unknown command: ${command}. Type "help" for a list of commands.`);
        }
    });
});
// ------------------------------

// 1. Basic Middleware
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 2. Passport and Session config
app.use(session({
    secret: process.env.SESSION_SECRET || 'perc_bot_secret_session_778899',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
}));

app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser((id, done) => {
    if (id === 'admin') {
        done(null, { id: 'admin', username: process.env.ADMIN_USERNAME || 'admin' });
    } else {
        done(new Error('User not found'), null);
    }
});

passport.use(new LocalStrategy((username, password, done) => {
    const adminUser = process.env.ADMIN_USERNAME || 'admin';
    const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

    console.log('--- Login Attempt ---');
    console.log('Username Received:', username);
    console.log('Match Status:', username === adminUser && password === adminPass);
    console.log('---------------------');

    if (username === adminUser && password === adminPass) {
        return done(null, { id: 'admin', username: adminUser });
    }
    return done(null, false, { message: 'Invalid credentials' });
}));

// 3. Auth Middleware
const isAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) return next();
    res.status(401).json({ error: 'Unauthorized. Please login.' });
};

// 4. Routes
app.post('/api/login', (req, res, next) => {
    console.log('--- Login Route Hit ---');
    console.log('Body:', req.body);
    next();
}, passport.authenticate('local'), (req, res) => {
    res.json(req.user);
});

app.get('/api/me', (req, res) => {
    if (req.isAuthenticated()) {
        res.json(req.user);
    } else {
        res.status(401).json({ error: 'Not authenticated' });
    }
});

app.get('/api/logout', (req, res) => {
    req.logout((err) => {
        if (err) return res.status(500).json({ error: 'Logout failed' });
        res.status(200).json({ message: 'Logged out' });
    });
});

// Multer setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

let db;

app.get('/api/commands', isAuthenticated, async (req, res) => {
    try {
        const commands = await db.all('SELECT * FROM commands');
        const updatedCommands = commands.map(cmd => ({
            ...cmd,
            imageUrl: cmd.file_path ? `http://localhost:${port}/uploads/${cmd.file_path}` : null
        }));
        res.json(updatedCommands);
    } catch (err) {
        console.error('GET /api/commands error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/api/commands', isAuthenticated, upload.single('file'), async (req, res) => {
    const { name, description, response, required_role, embed_config, is_menu, menu_data, is_test_only } = req.body;
    const filePath = req.file ? req.file.filename : null;
    try {
        await db.run(
            'INSERT INTO commands (name, description, response, file_path, required_role, embed_config, is_menu, menu_data, is_test_only) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [name, description, response, filePath, required_role, embed_config, is_menu || 0, menu_data, is_test_only || 0]
        );

        // Audit Log
        await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'CREATE', name]);

        await refreshCommands(db);
        res.status(201).json({ message: 'Command created' });
    } catch (err) {
        console.error('POST /api/commands error:', err);
        if (err.code === 'SQLITE_CONSTRAINT' || err.errno === 19) {
            return res.status(400).json({ error: `Command "/${name}" already exists. Please use a unique name.` });
        }
        res.status(400).json({ error: 'Invalid data' });
    }
});

app.put('/api/commands/:id', isAuthenticated, upload.single('file'), async (req, res) => {
    const { name, description, response, required_role, embed_config, is_menu, menu_data, is_test_only } = req.body;
    const { id } = req.params;
    let filePath = req.body.file_path;

    if (req.file) {
        filePath = req.file.filename;
    }

    try {
        await db.run(
            'UPDATE commands SET name = ?, description = ?, response = ?, file_path = ?, required_role = ?, embed_config = ?, is_menu = ?, menu_data = ?, is_test_only = ? WHERE id = ?',
            [name, description, response, filePath, required_role, embed_config, is_menu || 0, menu_data, is_test_only || 0, id]
        );

        // Audit Log
        await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'UPDATE', name]);

        await refreshCommands(db);
        res.json({ message: 'Command updated' });
    } catch (err) {
        console.error('PUT /api/commands error:', err);
        res.status(400).json({ error: 'Invalid data' });
    }
});

app.delete('/api/commands/:id', isAuthenticated, async (req, res) => {
    const { id } = req.params;
    const cmd = await db.get('SELECT name FROM commands WHERE id = ?', [id]);
    await db.run('DELETE FROM commands WHERE id = ?', [id]);

    // Audit Log
    if (cmd) await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'DELETE', cmd.name]);

    await refreshCommands(db);
    res.json({ message: 'Command deleted' });
});

app.get('/api/stats', isAuthenticated, async (req, res) => {
    try {
        const totalUsage = await db.get('SELECT SUM(usage_count) as total FROM commands');
        const mostUsed = await db.all('SELECT name, usage_count FROM commands ORDER BY usage_count DESC LIMIT 5');
        const totalCommands = await db.get('SELECT COUNT(*) as count FROM commands');
        res.json({
            totalUsage: totalUsage.total || 0,
            mostUsed,
            totalCommands: totalCommands.count
        });
    } catch (err) {
        res.status(500).json({ error: 'Stats error' });
    }
});

app.get('/api/logs', isAuthenticated, async (req, res) => {
    try {
        const logs = await db.all('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 50');
        res.json(logs);
    } catch (err) {
        res.status(500).json({ error: 'Logs error' });
    }
});

app.get('/api/settings', isAuthenticated, async (req, res) => {
    try {
        const settings = await db.all('SELECT * FROM settings');
        const config = {};
        settings.forEach(s => config[s.key] = JSON.parse(s.value));
        res.json(config);
    } catch (err) {
        res.status(500).json({ error: 'Settings fetch error' });
    }
});

app.post('/api/settings', isAuthenticated, async (req, res) => {
    const { key, value } = req.body;
    try {
        await db.run(
            'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
            [key, JSON.stringify(value)]
        );
        // Audit Log
        await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'SETTING_UPDATE', key]);
        if (key === 'status_config') {
            await refreshStatus(db);
        }

        res.json({ message: 'Setting updated' });
    } catch (err) {
        console.error('POST /api/settings error:', err);
        res.status(500).json({ error: 'Settings update error' });
    }
});

app.get('/api/giveaways', isAuthenticated, async (req, res) => {
    try {
        const giveaways = await db.all('SELECT * FROM giveaways ORDER BY created_at DESC');
        // Get entry counts for each giveaway
        for (const g of giveaways) {
            const entries = await db.get('SELECT COUNT(*) as count FROM giveaway_entries WHERE giveaway_id = ?', [g.id]);
            g.entries_count = entries.count;
        }
        res.json(giveaways);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch giveaways' });
    }
});

app.post('/api/giveaways', isAuthenticated, upload.single('image'), async (req, res) => {
    console.log('[API] Create Giveaway Request:', {
        body: req.body,
        file: req.file ? {
            filename: req.file.filename,
            path: req.file.path,
            size: req.file.size
        } : 'No file'
    });
    try {
        const giveawayData = {
            ...req.body,
            winnersCount: parseInt(req.body.winnersCount || 1),
            duration: parseInt(req.body.duration || 60),
            imageUrl: req.file ? `http://localhost:3001/uploads/${req.file.filename}` : req.body.imageUrl
        };
        const giveawayId = await createGiveaway(db, giveawayData);
        await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'CREATE_GIVEAWAY', req.body.prize]);
        res.status(201).json({ id: giveawayId });
    } catch (err) {
        console.error('Create giveaway error:', err);
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/giveaways/:id/end', isAuthenticated, async (req, res) => {
    try {
        await drawWinners(db, req.params.id);
        await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'FORCE_END_GIVEAWAY', req.params.id]);
        res.json({ message: 'Giveaway ended' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to end giveaway' });
    }
});

app.post('/api/giveaways/:id/reroll', isAuthenticated, async (req, res) => {
    try {
        // Reset status to active temporarily to redraw
        await db.run('UPDATE giveaways SET status = "active" WHERE id = ?', [req.params.id]);
        await drawWinners(db, req.params.id);
        await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'REROLL_GIVEAWAY', req.params.id]);
        res.json({ message: 'Giveaway rerolled' });
    } catch (err) {
        res.status(500).json({ error: 'Reroll failed' });
    }
});

app.get('/api/giveaway/blacklist', isAuthenticated, async (req, res) => {
    try {
        const blacklist = await db.all('SELECT * FROM giveaway_blacklist ORDER BY created_at DESC');
        res.json(blacklist);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch blacklist' });
    }
});

app.post('/api/giveaway/blacklist', isAuthenticated, async (req, res) => {
    const { userId, reason } = req.body;
    if (!userId) return res.status(400).json({ error: 'User ID is required' });
    try {
        await db.run('INSERT OR REPLACE INTO giveaway_blacklist (user_id, reason) VALUES (?, ?)', [userId, reason || 'No reason provided']);
        await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'ADD_BLACKLIST', userId]);
        res.status(201).json({ message: 'User blacklisted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to blacklist user' });
    }
});

app.delete('/api/giveaway/blacklist/:userId', isAuthenticated, async (req, res) => {
    try {
        await db.run('DELETE FROM giveaway_blacklist WHERE user_id = ?', [req.params.userId]);
        await db.run('INSERT INTO audit_logs (user_name, action, target) VALUES (?, ?, ?)', [req.user.username, 'REMOVE_BLACKLIST', req.params.userId]);
        res.json({ message: 'User removed from blacklist' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to remove user from blacklist' });
    }
});

async function start() {
    console.log('--- Startup Diagnostics ---');
    console.log('CLIENT_ID:', process.env.CLIENT_ID);
    console.log('CALLBACK_URL:', process.env.CALLBACK_URL);
    console.log('GUILD_ID:', process.env.GUILD_ID);
    console.log('CLIENT_SECRET present:', !!process.env.CLIENT_SECRET);
    console.log('GROQ_API_KEY present:', !!process.env.GROQ_API_KEY);
    if (process.env.GROQ_API_KEY) {
        console.log('GROQ_API_KEY (first 4):', process.env.GROQ_API_KEY.substring(0, 4) + '...');
    }
    console.log('---------------------------');

    if (!process.env.CLIENT_SECRET) {
        console.error('CRITICAL: CLIENT_SECRET is missing in .env! Discord login will fail.');
    }
    db = await setup();
    // --- SPA CATCH-ALL ---
    // Handle React routing, return all requests to React app
    app.get(/(.*)/, (req, res) => {
        res.sendFile(path.join(__dirname, '../dashboard/dist/index.html'));
    });

    server.listen(port, '0.0.0.0', () => {
        const os = require('os');
        const interfaces = os.networkInterfaces();
        let ip = 'localhost';
        for (const name of Object.keys(interfaces)) {
            for (const iface of interfaces[name]) {
                if (iface.family === 'IPv4' && !iface.internal) {
                    ip = iface.address;
                    break;
                }
            }
        }
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        console.log(`🚀 Server running on port ${port}`);
        console.log(`📡 Local:   http://localhost:${port}`);
        console.log(`🌐 Network: http://${ip}:${port}`);
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    });
    startBot(db);
}

start();
