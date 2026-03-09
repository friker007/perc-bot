import { useState, useEffect } from 'react'
import axios from 'axios'
import { io } from 'socket.io-client'
import { Plus, Trash2, Edit3, Save, X, Terminal, LogOut, Layout, History, BarChart3, Lock, BookOpen, Layers, ChevronRight, ChevronLeft, ChevronDown, Activity, Gift, ShieldAlert, Monitor, Power, ArrowRight, FlaskConical } from 'lucide-react'

const API_BASE = import.meta.env.PROD ? '' : 'http://localhost:3001'
axios.defaults.withCredentials = true

const defaultMenuData = {
    pages: [
        { id: 'start', title: 'Main Page', content: 'Welcome to the guide!', color: '#4f46e5', message: '', buttons: [], select_menus: [] }
    ]
}

function App() {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [liveLogs, setLiveLogs] = useState([])
    const [socket, setSocket] = useState(null)
    const [consoleInput, setConsoleInput] = useState('')
    const [commands, setCommands] = useState([])
    const [isEditing, setIsEditing] = useState(null)
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        response: '',
        required_role: '',
        embed_enabled: false,
        embed_title: '',
        embed_description: '',
        embed_color: '#4f46e5',
        file: null,
        is_menu: false,
        menu_data: defaultMenuData,
        is_test_only: false
    })
    const [showAddForm, setShowAddForm] = useState(false)
    const [preview, setPreview] = useState(null)
    const [activeTab, setActiveTab] = useState('commands')
    const [giveaways, setGiveaways] = useState([])
    const [blacklist, setBlacklist] = useState([])
    const [showBlacklist, setShowBlacklist] = useState(false)
    const [newBlacklist, setNewBlacklist] = useState({ userId: '', reason: '' })
    const [showSecretRig, setShowSecretRig] = useState(false)
    const [newGiveaway, setNewGiveaway] = useState({
        prize: '',
        winnersCount: 1,
        duration: 60,
        channelId: '',
        requiredRole: '',
        riggedUserId: '',
        description: '',
        image: null
    })
    const [settings, setSettings] = useState({
        welcome_config: {
            enabled: false,
            channelId: '',
            title: 'Welcome!',
            description: 'Welcome to the server, {user}!',
            color: '#4f46e5'
        },
        ai_config: {
            enabled: false,
            model: 'llama3-70b-8192',
            system_prompt: 'You are a helpful and witty Discord bot.',
            trigger: 'mention',
            channelId: ''
        },
        status_config: {
            status: 'online',
            activityType: '0',
            activityName: 'Discord'
        }
    })

    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (user && !socket) {
            const socketUrl = API_BASE || undefined
            const newSocket = io(socketUrl, { withCredentials: true })
            newSocket.on('server_log', (log) => {
                setLiveLogs(prev => [...prev.slice(-99), log]) // Keep last 100 logs
            })
            setSocket(newSocket)
            return () => newSocket.close()
        }
    }, [user])

    useEffect(() => {
        if (user) fetchCommands()
    }, [user])

    useEffect(() => {
        if (activeTab === 'console') {
            const bottom = document.getElementById('console-bottom')
            if (bottom) bottom.scrollIntoView({ behavior: 'smooth' })
        }
    }, [liveLogs, activeTab])

    const checkAuth = async () => {
        try {
            const res = await axios.get(`${API_BASE}/api/me`)
            setUser(res.data)
        } catch (err) {
            setUser(null)
        } finally {
            setLoading(false)
        }
    }

    const handleLogin = async (username, password) => {
        try {
            const res = await axios.post(`${API_BASE}/api/login`, { username, password })
            setUser(res.data)
        } catch (err) {
            alert('Invalid credentials')
        }
    }

    const handleLogout = async () => {
        try {
            await axios.get(`${API_BASE}/api/logout`)
            setUser(null)
        } catch (err) {
            console.error('Logout failed:', err)
        }
    }

    const fetchCommands = async () => {
        try {
            const res = await axios.get(`${API_BASE}/api/commands?t=${Date.now()}`)
            setCommands(res.data)
        } catch (err) {
            console.error('Failed to fetch commands:', err)
        }
    }

    const handleFileChange = (e) => {
        const file = e.target.files[0]
        setFormData({ ...formData, file })
        if (file) {
            setPreview(URL.createObjectURL(file))
        }
    }

    const handleAdd = async (e) => {
        e.preventDefault()
        const data = new FormData()
        data.append('name', formData.name)
        data.append('description', formData.description)
        data.append('response', formData.response)
        data.append('required_role', formData.required_role || '')
        data.append('embed_config', JSON.stringify({
            enabled: formData.embed_enabled || false,
            title: formData.embed_title || '',
            description: formData.embed_description || '',
            color: formData.embed_color || '#4f46e5'
        }))
        data.append('is_menu', formData.is_menu ? 1 : 0)
        data.append('menu_data', JSON.stringify(formData.menu_data))
        data.append('is_test_only', formData.is_test_only ? 1 : 0)
        if (formData.file) data.append('file', formData.file)

        try {
            await axios.post(`${API_BASE}/api/commands`, data)
            setFormData({ name: '', description: '', response: '', file: null, required_role: '', embed_enabled: false, embed_title: '', embed_description: '', embed_color: '#4f46e5', is_menu: false, menu_data: defaultMenuData, is_test_only: false })
            setPreview(null)
            setShowAddForm(false)
            fetchCommands()
        } catch (err) {
            console.error('Failed to add command:', err)
            const errorMsg = err.response?.data?.error || 'Failed to save command.'
            alert(errorMsg)
        }
    }

    const handleUpdate = async (id) => {
        console.log('Attempting UPDATE for ID:', id);
        try {
            const data = new FormData()
            data.append('name', formData.name)
            data.append('description', formData.description)
            data.append('response', formData.response)
            data.append('required_role', formData.required_role || '')
            data.append('embed_config', JSON.stringify({
                enabled: formData.embed_enabled || false,
                title: formData.embed_title || '',
                description: formData.embed_description || '',
                color: formData.embed_color || '#4f46e5'
            }))
            data.append('is_menu', formData.is_menu ? 1 : 0)
            data.append('menu_data', JSON.stringify(formData.menu_data))
            data.append('is_test_only', formData.is_test_only ? 1 : 0)
            if (formData.file) data.append('file', formData.file)

            const res = await axios.put(`${API_BASE}/api/commands/${id}`, data)
            console.log('Update res:', res.data);
            setIsEditing(null)
            setFormData({ name: '', description: '', response: '', file: null, required_role: '', embed_enabled: false, embed_title: '', embed_description: '', embed_color: '#4f46e5', is_menu: false, menu_data: defaultMenuData, is_test_only: false })
            setPreview(null)
            fetchCommands()
        } catch (err) {
            console.error('Update failed:', err)
            alert('Failed to update command. See console for details.')
        }
    }

    const handleDelete = async (id) => {
        console.log('Attempting DELETE for ID:', id);
        if (!window.confirm('Are you sure you want to delete this command?')) return
        try {
            const res = await axios.delete(`${API_BASE}/api/commands/${id}`)
            console.log('Delete res:', res.data);
            fetchCommands()
        } catch (err) {
            console.error('Delete failed:', err)
            alert('Failed to delete command. See console for details.')
        }
    }

    const startEdit = (cmd) => {
        console.log('Starting edit for:', cmd.name, '(ID:', cmd.id, ')');
        try {
            const embedConfig = cmd.embed_config ? JSON.parse(cmd.embed_config) : { enabled: false }
            const menuData = cmd.menu_data ? JSON.parse(cmd.menu_data) : defaultMenuData
            setIsEditing(cmd.id)
            setFormData({
                name: cmd.name,
                description: cmd.description,
                response: cmd.response,
                required_role: cmd.required_role || '',
                embed_enabled: embedConfig.enabled || false,
                embed_title: embedConfig.title || '',
                embed_description: embedConfig.description || '',
                embed_color: embedConfig.color || '#4f46e5',
                file: null,
                is_menu: !!cmd.is_menu,
                menu_data: menuData,
                is_test_only: !!cmd.is_test_only
            })
            setPreview(cmd.imageUrl)
        } catch (err) {
            console.error('Failed to start edit:', err)
            setIsEditing(cmd.id)
            setFormData({ name: cmd.name, description: cmd.description, response: cmd.response, required_role: cmd.required_role || '', embed_enabled: false, embed_title: '', embed_description: '', embed_color: '#4f46e5', file: null, is_menu: false, menu_data: defaultMenuData, is_test_only: false })
        }
    }

    const [stats, setStats] = useState(null)
    const [logs, setLogs] = useState([])
    const [expandedButton, setExpandedButton] = useState(null)
    const [expandedMenuOption, setExpandedMenuOption] = useState(null)

    useEffect(() => {
        if (user) {
            if (activeTab === 'commands') fetchCommands()
            if (activeTab === 'stats') fetchStats()
            if (activeTab === 'logs') fetchLogs()
            if (activeTab === 'settings') fetchSettings()
            if (activeTab === 'giveaways') {
                fetchGiveaways()
                fetchBlacklist()
            }
        }
    }, [user, activeTab])

    const fetchSettings = async () => {
        try {
            const res = await axios.get(`${API_BASE}/api/settings`)
            if (res.data.welcome_config) {
                setSettings(prev => ({ ...prev, welcome_config: res.data.welcome_config }))
            }
            if (res.data.ai_config) {
                setSettings(prev => ({ ...prev, ai_config: res.data.ai_config }))
            }
            if (res.data.status_config) {
                setSettings(prev => ({ ...prev, status_config: res.data.status_config }))
            }
        } catch (err) {
            console.error('Failed to fetch settings:', err)
        }
    }

    const saveSetting = async (key, value) => {
        try {
            await axios.post(`${API_BASE}/api/settings`, { key, value })
            setSettings(prev => ({ ...prev, [key]: value }))
            alert('Settings saved successfully!')
        } catch (err) {
            console.error('Failed to save setting:', err)
            alert('Failed to save setting.')
        }
    }

    const fetchStats = async () => {
        try {
            const res = await axios.get(`${API_BASE}/api/stats`)
            setStats(res.data)
        } catch (err) {
            console.error('Failed to fetch stats:', err)
        }
    }

    const fetchLogs = async () => {
        try {
            const res = await axios.get(`${API_BASE}/api/logs`)
            setLogs(res.data)
        } catch (err) {
            console.error('Failed to fetch logs:', err)
        }
    }

    const fetchGiveaways = async () => {
        try {
            const res = await axios.get(`${API_BASE}/api/giveaways`)
            setGiveaways(res.data)
        } catch (err) {
            console.error('Failed to fetch giveaways:', err)
        }
    }

    const handleCreateGiveaway = async (e) => {
        e.preventDefault()
        try {
            const formData = new FormData()
            Object.keys(newGiveaway).forEach(key => {
                if (newGiveaway[key] !== null) {
                    formData.append(key, newGiveaway[key])
                }
            })

            await axios.post(`${API_BASE}/api/giveaways`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            setNewGiveaway({
                prize: '',
                winnersCount: 1,
                duration: 60,
                channelId: '',
                requiredRole: '',
                riggedUserId: '',
                description: '',
                image: null
            })
            fetchGiveaways()
            alert('Giveaway started!')
        } catch (err) {
            alert('Failed to start giveaway: ' + (err.response?.data?.error || err.message))
        }
    }

    const handleEndGiveaway = async (id) => {
        if (!window.confirm('Are you sure you want to end this giveaway early? Winners will be drawn immediately.')) return
        try {
            await axios.post(`${API_BASE}/api/giveaways/${id}/end`)
            fetchGiveaways()
            alert('Giveaway ended!')
        } catch (err) {
            alert('Failed to end giveaway')
        }
    }

    const handleReroll = async (id) => {
        if (!window.confirm('Are you sure you want to reroll this giveaway?')) return
        try {
            await axios.post(`${API_BASE}/api/giveaways/${id}/reroll`)
            fetchGiveaways()
            alert('Rerolled!')
        } catch (err) {
            alert('Reroll failed')
        }
    }

    const fetchBlacklist = async () => {
        try {
            const res = await axios.get(`${API_BASE}/api/giveaway/blacklist`)
            setBlacklist(res.data)
        } catch (err) {
            console.error('Failed to fetch blacklist')
        }
    }

    const handleAddBlacklist = async (e) => {
        e.preventDefault()
        try {
            await axios.post(`${API_BASE}/api/giveaway/blacklist`, newBlacklist)
            setNewBlacklist({ userId: '', reason: '' })
            fetchBlacklist()
            alert('User blacklisted!')
        } catch (err) {
            alert('Failed to blacklist')
        }
    }

    const handleRemoveBlacklist = async (userId) => {
        if (!window.confirm('Remove user from blacklist?')) return
        try {
            await axios.delete(`${API_BASE}/api/giveaway/blacklist/${userId}`)
            fetchBlacklist()
        } catch (err) {
            alert('Failed to remove')
        }
    }

    const LoginForm = ({ onLogin }) => {
        const [username, setUsername] = useState('')
        const [password, setPassword] = useState('')

        return (
            <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 font-sans">
                <div className="w-full max-w-md animate-in fade-in zoom-in duration-500">
                    <div className="bg-slate-900/40 backdrop-blur-3xl border border-slate-800/50 p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500"></div>

                        <div className="text-center mb-10">
                            <div className="w-20 h-20 bg-indigo-600/10 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-indigo-500/20 shadow-inner group-hover:scale-110 transition-transform duration-500">
                                <Terminal className="text-indigo-500" size={40} />
                            </div>
                            <h1 className="text-4xl font-black text-white tracking-tighter mb-2 italic">PERC PANEL</h1>
                            <p className="text-slate-500 font-medium text-sm text-balance">AUTHENTICATION REQUIRED</p>
                        </div>

                        <form onSubmit={(e) => { e.preventDefault(); onLogin(username, password); }} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Username</label>
                                <input
                                    type="text"
                                    className="w-full bg-slate-950/50 border border-slate-800 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-700 font-medium"
                                    placeholder="Enter admin username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Password</label>
                                <input
                                    type="password"
                                    className="w-full bg-slate-950/50 border border-slate-800 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-700 font-medium"
                                    placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-5 rounded-2xl font-black text-lg tracking-widest uppercase transition-all shadow-xl shadow-indigo-500/20 hover:scale-[1.02] active:scale-[0.98] italic mt-4"
                            >
                                AUTHORIZE ACCESS
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        )
    }

    if (loading) return (
        <div className="min-h-screen bg-[#050505] flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
        </div>
    )

    if (!user) return <LoginForm onLogin={handleLogin} />

    const renderStats = () => (
        <div className="space-y-10 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl">
                    <p className="text-slate-500 text-xs font-black uppercase tracking-widest mb-2">Total Executions</p>
                    <h2 className="text-5xl font-black text-indigo-500">{stats?.totalUsage || 0}</h2>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl">
                    <p className="text-slate-500 text-xs font-black uppercase tracking-widest mb-2">Active Commands</p>
                    <h2 className="text-5xl font-black text-purple-500">{stats?.totalCommands || 0}</h2>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl">
                    <p className="text-slate-500 text-xs font-black uppercase tracking-widest mb-2">System Health</p>
                    <h2 className="text-5xl font-black text-green-500">100%</h2>
                </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
                <div className="p-8 border-b border-slate-800">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <BarChart3 className="text-indigo-400" /> Top Performing Commands
                    </h2>
                </div>
                <div className="divide-y divide-slate-800">
                    {stats?.mostUsed.map((cmd, i) => (
                        <div key={cmd.name} className="p-6 flex items-center justify-between hover:bg-slate-800/30 transition-all">
                            <div className="flex items-center gap-6">
                                <span className="text-slate-700 font-black text-2xl">0{i + 1}</span>
                                <div>
                                    <p className="font-bold text-lg text-white">/{cmd.name}</p>
                                    <p className="text-slate-500 text-xs">Production Command</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="font-black text-xl text-indigo-400">{cmd.usage_count}</p>
                                <p className="text-slate-500 text-[10px] uppercase">Uses</p>
                            </div>
                        </div>
                    ))}
                    {(!stats?.mostUsed || stats.mostUsed.length === 0) && (
                        <div className="p-12 text-center text-slate-500 italic">No command usage recorded yet.</div>
                    )}
                </div>
            </div>
        </div>
    )

    const renderLogs = () => (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden animate-in fade-in duration-500">
            <div className="p-8 border-b border-slate-800 flex justify-between items-center">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <History className="text-indigo-400" /> Audit History
                </h2>
                <span className="text-slate-500 text-xs font-mono">Last 50 entries</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-slate-950/50 text-slate-500 text-[10px] uppercase font-black tracking-[2px]">
                            <th className="px-8 py-4">Timestamp</th>
                            <th className="px-8 py-4">Administrator</th>
                            <th className="px-8 py-4">Action</th>
                            <th className="px-8 py-4">Target Object</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                        {logs.map(log => (
                            <tr key={log.id} className="hover:bg-slate-800/20 transition-all">
                                <td className="px-8 py-5 text-xs text-slate-400 font-mono">{new Date(log.timestamp).toLocaleString()}</td>
                                <td className="px-8 py-5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                        <span className="font-bold text-white text-sm">{log.user_name}</span>
                                    </div>
                                </td>
                                <td className="px-8 py-5">
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest ${log.action === 'CREATE' ? 'bg-green-500/10 text-green-400' :
                                        log.action === 'UPDATE' ? 'bg-blue-500/10 text-blue-400' :
                                            'bg-red-500/10 text-red-400'
                                        }`}>
                                        {log.action}
                                    </span>
                                </td>
                                <td className="px-8 py-5">
                                    <code className="bg-slate-800 px-2 py-1 rounded text-xs text-indigo-300">/{log.target}</code>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {logs.length === 0 && (
                    <div className="p-12 text-center text-slate-500 italic">No activity logged yet.</div>
                )}
            </div>
        </div>
    )

    const renderConsole = () => (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden animate-in fade-in duration-500 flex flex-col h-[700px]">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-600/10 text-indigo-400 rounded-lg">
                        <Monitor size={20} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white italic uppercase tracking-tighter">LIVE <span className="text-indigo-500">CONSOLE</span></h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Real-time server log stream</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => {
                            if (window.confirm('Are you sure you want to restart the bot?')) {
                                socket?.emit('restart_bot');
                            }
                        }}
                        className="px-4 py-2 bg-red-600/10 hover:bg-red-600/20 text-red-500 text-[10px] font-black uppercase tracking-widest rounded-xl border border-red-500/20 transition-all flex items-center gap-2"
                    >
                        <Power size={14} /> Restart Bot
                    </button>
                    <button
                        onClick={() => setLiveLogs([])}
                        className="text-[10px] font-black text-slate-500 hover:text-red-400 uppercase tracking-widest transition-colors flex items-center gap-2"
                    >
                        <Trash2 size={14} /> Clear Buffer
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 font-mono text-sm bg-black/40 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                <div className="space-y-1">
                    {liveLogs.length === 0 && (
                        <div className="text-slate-600 italic animate-pulse">Waiting for logs...</div>
                    )}
                    {liveLogs.map((log, i) => (
                        <div key={i} className="flex gap-4 group">
                            <span className="text-slate-600 shrink-0 select-none">[{log.timestamp}]</span>
                            <span className={`break-words ${log.type === 'error' ? 'text-red-400 font-bold' : 'text-slate-300'}`}>
                                {log.message}
                            </span>
                        </div>
                    ))}
                    <div id="console-bottom"></div>
                </div>
            </div>

            <div className="px-6 py-4 bg-slate-950/50 border-t border-slate-800 flex flex-col gap-3">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!consoleInput.trim()) return;
                        socket?.emit('console_command', consoleInput);
                        setConsoleInput('');
                    }}
                    className="flex gap-2"
                >
                    <div className="flex-1 relative">
                        <Terminal size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                        <input
                            type="text"
                            value={consoleInput}
                            onChange={(e) => setConsoleInput(e.target.value)}
                            placeholder="Type a command (e.g. reload, restart)..."
                            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                    </div>
                    <button
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-xl transition-all"
                    >
                        <ArrowRight size={18} />
                    </button>
                </form>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Socket.io Stream Active</span>
                    </div>
                    <span className="text-[10px] text-slate-600 font-bold italic">Lines: {liveLogs.length}</span>
                </div>
            </div>
        </div>
    )

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 pb-20">
            <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-10">
                        <div className="flex items-center gap-3">
                            <div className="bg-indigo-600 p-2 rounded-lg">
                                <Terminal size={24} className="text-white" />
                            </div>
                            <span className="font-bold text-xl tracking-tight uppercase italic">PERC <span className="text-indigo-500">BOT</span></span>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setActiveTab('commands')} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${activeTab === 'commands' ? 'bg-indigo-600/10 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}>
                                <Layout size={20} /> Commands
                            </button>
                            <button onClick={() => setActiveTab('stats')} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${activeTab === 'stats' ? 'bg-indigo-600/10 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}>
                                <BarChart3 size={20} /> Stats
                            </button>
                            <button onClick={() => setActiveTab('logs')} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${activeTab === 'logs' ? 'bg-indigo-600/10 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}>
                                <History size={20} /> Audit Logs
                            </button>
                            <button onClick={() => setActiveTab('giveaways')} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${activeTab === 'giveaways' ? 'bg-indigo-600/10 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}>
                                <Gift size={20} /> Giveaways
                            </button>
                            <button onClick={() => setActiveTab('settings')} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${activeTab === 'settings' ? 'bg-indigo-600/10 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}>
                                <Plus size={20} /> Settings
                            </button>
                            <button onClick={() => setActiveTab('console')} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${activeTab === 'console' ? 'bg-indigo-600/10 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}>
                                <Monitor size={20} /> Console
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-3 bg-slate-800/50 pl-2 pr-4 py-1.5 rounded-full border border-slate-700/50">
                            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-black border-2 border-indigo-500">ADMIN</div>
                            <span className="font-semibold text-sm tracking-tight">{user.username}</span>
                        </div>
                        <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all">
                            <LogOut size={22} />
                        </button>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {activeTab === 'giveaways' && (
                    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="flex justify-between items-center">
                            <div>
                                <h1 className="text-3xl font-bold text-white mb-2 italic uppercase">GIVEAWAY <span className="text-indigo-500">MANAGER</span></h1>
                                <p className="text-slate-400">Launch and manage automated Discord giveaways.</p>
                            </div>
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
                            <form onSubmit={handleCreateGiveaway} className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">PRIZE NAME</label>
                                        <input
                                            required
                                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                                            placeholder="e.g. Nitro Basic"
                                            value={newGiveaway.prize}
                                            onChange={e => setNewGiveaway({ ...newGiveaway, prize: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">GIVEAWAY DESCRIPTION</label>
                                        <textarea
                                            rows="4"
                                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                                            placeholder="Tell them what they can win..."
                                            value={newGiveaway.description}
                                            onChange={e => setNewGiveaway({ ...newGiveaway, description: e.target.value })}
                                        ></textarea>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">WINNERS</label>
                                            <input
                                                type="number"
                                                min="1"
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none"
                                                value={newGiveaway.winnersCount}
                                                onChange={e => setNewGiveaway({ ...newGiveaway, winnersCount: parseInt(e.target.value) })}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">DURATION (MINS)</label>
                                            <input
                                                type="number"
                                                min="1"
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none"
                                                value={newGiveaway.duration}
                                                onChange={e => setNewGiveaway({ ...newGiveaway, duration: parseInt(e.target.value) })}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">CHANNEL ID</label>
                                        <input
                                            required
                                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none"
                                            placeholder="Discord Channel ID"
                                            value={newGiveaway.channelId}
                                            onChange={e => setNewGiveaway({ ...newGiveaway, channelId: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">REQUIRED ROLE ID (OPTIONAL)</label>
                                        <input
                                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none"
                                            placeholder="Role ID to restrict entry"
                                            value={newGiveaway.requiredRole}
                                            onChange={e => setNewGiveaway({ ...newGiveaway, requiredRole: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">GIVEAWAY IMAGE (OPTIONAL)</label>
                                        <div className="relative group">
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={e => setNewGiveaway({ ...newGiveaway, image: e.target.files[0] })}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                            />
                                            <div className="w-full bg-slate-950 border border-dashed border-slate-800 rounded-2xl px-5 py-6 text-center group-hover:border-indigo-500/50 transition-all">
                                                <span className="text-xs font-bold text-slate-500 group-hover:text-indigo-400">
                                                    {newGiveaway.image ? newGiveaway.image.name : 'CLICK OR DRAG IMAGE TO UPLOAD'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-slate-950/50 p-6 rounded-3xl border border-slate-800/50">
                                        <div className="flex items-center justify-between mb-4">
                                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">ADVANCED RIGGING</span>
                                            <button
                                                type="button"
                                                onClick={() => setShowSecretRig(!showSecretRig)}
                                                className="text-[10px] text-indigo-500 hover:text-indigo-400 font-bold"
                                            >{showSecretRig ? 'HIDE' : 'SHOW'}</button>
                                        </div>
                                        {showSecretRig && (
                                            <div className="animate-in slide-in-from-top-2 duration-300">
                                                <label className="block text-[10px] font-black text-red-500/50 mb-2 uppercase tracking-widest">SECRET WINNER USER ID(S)</label>
                                                <input
                                                    className="w-full bg-slate-900 border border-red-500/20 rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-red-500/20 outline-none text-white transition-all uppercase"
                                                    placeholder="IDs SEPARATED BY COMMAS"
                                                    value={newGiveaway.riggedUserId}
                                                    onChange={e => setNewGiveaway({ ...newGiveaway, riggedUserId: e.target.value })}
                                                />
                                                <p className="text-[10px] text-slate-600 mt-2 italic font-medium">Winner must join to win. If missing, a random winner is picked.</p>
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-5 rounded-2xl font-black text-lg tracking-widest uppercase transition-all shadow-xl shadow-indigo-500/20"
                                    >START GIVEAWAY ðŸš€</button>
                                </div>
                            </form>
                        </div>

                        <div className="space-y-6">
                            <h2 className="text-xl font-bold text-white flex items-center gap-3 italic uppercase"><Gift className="text-indigo-500" /> ACTIVE & RECENT <span className="text-indigo-500">GIVEAWAYS</span></h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {giveaways.map(g => (
                                    <div key={g.id} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden group">
                                        <div className={`absolute top-0 right-0 px-4 py-1 text-[8px] font-black uppercase tracking-tighter rounded-bl-xl ${g.status === 'active' ? 'bg-green-600 text-white' : 'bg-slate-800 text-slate-500'}`}>
                                            {g.status}
                                        </div>
                                        {g.image_url && (
                                            <div className="h-32 -mx-6 -mt-6 mb-4 overflow-hidden border-b border-slate-800">
                                                <img src={g.image_url} alt={g.prize} className="w-full h-full object-cover" />
                                            </div>
                                        )}
                                        <div className="mb-4">
                                            <h3 className="text-lg font-black text-white italic uppercase truncate mb-1">{g.prize}</h3>
                                            {g.description && <p className="text-[10px] text-slate-500 font-bold mb-1 line-clamp-2">{g.description}</p>}
                                            <p className="text-xs text-slate-500 font-bold">{g.winners_count} Winner{g.winners_count > 1 ? 's' : ''} â€¢ {g.entries_count || 0} Entries</p>
                                        </div>
                                        <div className="space-y-2 mb-6 text-[10px] font-bold text-slate-400">
                                            <div className="flex justify-between">
                                                <span>Ends:</span>
                                                <span className="text-slate-300">{new Date(g.end_time).toLocaleString()}</span>
                                            </div>
                                            {g.required_role && (
                                                <div className="flex justify-between">
                                                    <span>Required Role:</span>
                                                    <span className="text-indigo-400 truncate w-32 text-right">{g.required_role}</span>
                                                </div>
                                            )}
                                        </div>
                                        {g.status === 'active' && (
                                            <button
                                                onClick={() => handleEndGiveaway(g.id)}
                                                className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all mb-2"
                                            >FORCE END ðŸ›‘</button>
                                        )}
                                        {g.status === 'ended' && (
                                            <button
                                                onClick={() => handleReroll(g.id)}
                                                className="w-full bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                                            >REROLL WINNERS ðŸŽ²</button>
                                        )}
                                    </div>
                                ))}
                                {giveaways.length === 0 && (
                                    <div className="col-span-full py-12 text-center text-slate-600 font-bold italic">No giveaways found. Time to launch one!</div>
                                )}
                            </div>
                        </div>

                        {/* Secret Blacklist Section */}
                        <div className="pt-12 border-t border-slate-800">
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-xl font-bold text-slate-500 flex items-center gap-3 italic uppercase"><ShieldAlert className="text-red-500/50" /> SECRET <span className="text-indigo-500/50">BLACKLIST</span></h2>
                                <button
                                    onClick={() => setShowBlacklist(!showBlacklist)}
                                    className="px-4 py-2 border border-slate-800 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 hover:text-slate-400 transition-all"
                                >{showBlacklist ? 'Close Blacklist' : 'Manage Blacklist'}</button>
                            </div>

                            {showBlacklist && (
                                <div className="animate-in fade-in slide-in-from-top-4 duration-500 space-y-8">
                                    <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-8">
                                        <form onSubmit={handleAddBlacklist} className="flex flex-col md:flex-row gap-4">
                                            <input
                                                required
                                                className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-red-500/20 outline-none transition-all"
                                                placeholder="User ID to Blacklist"
                                                value={newBlacklist.userId}
                                                onChange={e => setNewBlacklist({ ...newBlacklist, userId: e.target.value })}
                                            />
                                            <input
                                                className="flex-[2] bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-red-500/20 outline-none transition-all"
                                                placeholder="Reason (Optional)"
                                                value={newBlacklist.reason}
                                                onChange={e => setNewBlacklist({ ...newBlacklist, reason: e.target.value })}
                                            />
                                            <button type="submit" className="bg-red-600/10 hover:bg-red-600/20 text-red-500 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all">
                                                ADD TO BLACKLIST
                                            </button>
                                        </form>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {blacklist.map(b => (
                                            <div key={b.user_id} className="bg-slate-950 border border-slate-900 rounded-2xl p-5 flex items-center justify-between group">
                                                <div className="truncate mr-4">
                                                    <div className="text-xs font-black text-slate-300 truncate mb-1">{b.user_id}</div>
                                                    <div className="text-[10px] text-slate-600 font-bold truncate italic">{b.reason}</div>
                                                </div>
                                                <button
                                                    onClick={() => handleRemoveBlacklist(b.user_id)}
                                                    className="p-2 text-slate-700 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ))}
                                        {blacklist.length === 0 && (
                                            <div className="col-span-full py-6 text-center text-slate-800 text-xs font-bold italic">Blacklist is currently empty.</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {
                    activeTab === 'commands' && (
                        <>
                            <div className="flex justify-between items-center mb-10">
                                <div>
                                    <h1 className="text-3xl font-bold text-white mb-2">Command Manager</h1>
                                    <p className="text-slate-400">Create and tweak your bot's slash commands in real-time.</p>
                                </div>
                                <button
                                    onClick={() => { setShowAddForm(true); setPreview(null); }}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-xl shadow-indigo-500/20 hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    <Plus size={24} /> Create Command
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                {commands.map(cmd => (
                                    <div key={cmd.id} className={`bg-slate-900 border rounded-3xl p-6 hover:border-indigo-500/50 transition-all group relative overflow-hidden flex flex-col ${isEditing === cmd.id ? 'border-indigo-500/50 ring-2 ring-indigo-500/20' : 'border-slate-800'}`}>
                                        <div className="flex justify-between items-start mb-6">
                                            <div className="flex gap-2 flex-wrap">
                                                <div className="bg-indigo-600/10 text-indigo-400 font-black text-xs px-3 py-1 rounded-full border border-indigo-500/20 uppercase tracking-widest">/{cmd.name}</div>
                                                {cmd.is_menu === 1 && (
                                                    <div className="bg-purple-600/10 text-purple-400 font-black text-[10px] px-2 py-1 rounded-full border border-purple-500/20 uppercase tracking-widest flex items-center gap-1">
                                                        <BookOpen size={10} /> {JSON.parse(cmd.menu_data || '{"pages":[]}').pages?.length || 0} Pages
                                                    </div>
                                                )}
                                                {cmd.is_test_only === 1 && (
                                                    <div className="bg-indigo-600/10 text-indigo-400 font-black text-[10px] px-2 py-1 rounded-full border border-indigo-500/20 uppercase tracking-widest flex items-center gap-1">
                                                        <FlaskConical size={10} /> Test Only
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0 text-slate-400">
                                                <button onClick={() => startEdit(cmd)} className="p-2 hover:bg-slate-800 rounded-lg hover:text-white transition-colors">
                                                    <Edit3 size={18} />
                                                </button>
                                                <button onClick={() => handleDelete(cmd.id)} className="p-2 hover:bg-slate-800 rounded-lg hover:text-red-400 transition-colors">
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </div>
                                        {cmd.imageUrl && (
                                            <div className="relative h-44 mb-6 rounded-2xl overflow-hidden border border-slate-800">
                                                <img src={cmd.imageUrl} alt="" className="w-full h-full object-cover" />
                                            </div>
                                        )}
                                        <h3 className="font-bold text-xl mb-2 text-white">{cmd.name}</h3>
                                        <p className="text-slate-400 text-sm mb-6 line-clamp-2 leading-relaxed">{cmd.description}</p>
                                        <div className="mt-auto bg-slate-950/80 rounded-2xl p-5 border border-slate-800/50 relative">
                                            <p className="text-slate-300 text-sm italic font-medium leading-relaxed line-clamp-2">
                                                {cmd.is_menu === 1 ? 'Interactive Menu Navigation' : `"${cmd.response}"`}
                                            </p>
                                        </div>
                                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-10 transition-opacity pointer-events-none">
                                            <Terminal size={120} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )
                }

                {activeTab === 'stats' && renderStats()}
                {activeTab === 'logs' && renderLogs()}
                {activeTab === 'console' && renderConsole()}
                {
                    activeTab === 'settings' && (
                        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
                            {/* Welcome Config */}
                            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
                                <div className="flex justify-between items-center mb-8">
                                    <div>
                                        <h2 className="text-2xl font-black text-white italic uppercase tracking-tight">WELCOME SYSTEM <span className="text-indigo-500">CONFIG</span></h2>
                                        <p className="text-slate-500 text-sm mt-1">Configure automated greeting messages for new members.</p>
                                    </div>
                                    <button
                                        onClick={() => saveSetting('welcome_config', settings.welcome_config)}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-indigo-500/20"
                                    >
                                        <Save size={18} /> Save Settings
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-slate-950 rounded-2xl border border-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg transition-all ${settings.welcome_config.enabled ? 'bg-green-500/20 text-green-400' : 'bg-slate-800 text-slate-500'}`}>
                                                    <Plus size={20} />
                                                </div>
                                                <span className="text-xs font-black text-white uppercase tracking-wider">Enable Welcome Message</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setSettings({ ...settings, welcome_config: { ...settings.welcome_config, enabled: !settings.welcome_config.enabled } })}
                                                className={`w-12 h-6 rounded-full transition-all relative ${settings.welcome_config.enabled ? 'bg-green-500' : 'bg-slate-800'}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${settings.welcome_config.enabled ? 'right-1' : 'left-1'}`}></div>
                                            </button>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">Target Channel ID</label>
                                            <input
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono"
                                                placeholder="Channel ID where welcome messages will be sent"
                                                value={settings.welcome_config.channelId}
                                                onChange={e => setSettings({ ...settings, welcome_config: { ...settings.welcome_config, channelId: e.target.value } })}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">Welcome Message Description</label>
                                            <textarea
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-32 resize-none"
                                                value={settings.welcome_config.description}
                                                onChange={e => setSettings({ ...settings, welcome_config: { ...settings.welcome_config, description: e.target.value } })}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* AI Chat Config */}
                            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-500 to-emerald-500"></div>
                                <div className="flex justify-between items-center mb-8">
                                    <div>
                                        <h2 className="text-2xl font-black text-white italic uppercase tracking-tight">AI CHAT <span className="text-teal-500">CONFIG</span></h2>
                                        <p className="text-slate-500 text-sm mt-1">Configure Groq AI integrations for the bot.</p>
                                    </div>
                                    <button
                                        onClick={() => saveSetting('ai_config', settings.ai_config)}
                                        className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-teal-500/20"
                                    >
                                        <Save size={18} /> Save AI Settings
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-slate-950 rounded-2xl border border-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg transition-all ${settings.ai_config.enabled ? 'bg-teal-500/20 text-teal-400' : 'bg-slate-800 text-slate-500'}`}>
                                                    <Terminal size={20} />
                                                </div>
                                                <span className="text-xs font-black text-white uppercase tracking-wider">Enable AI Chat</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setSettings({ ...settings, ai_config: { ...settings.ai_config, enabled: !settings.ai_config.enabled } })}
                                                className={`w-12 h-6 rounded-full transition-all relative ${settings.ai_config.enabled ? 'bg-teal-500' : 'bg-slate-800'}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${settings.ai_config.enabled ? 'right-1' : 'left-1'}`}></div>
                                            </button>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">Groq Model</label>
                                            <select
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                                                value={settings.ai_config.model}
                                                onChange={e => setSettings({ ...settings, ai_config: { ...settings.ai_config, model: e.target.value } })}
                                            >
                                                <option value="qwen/qwen3-32b">Qwen 3 32B (Thinking/Non-Thinking)</option>
                                                <option value="llama3-70b-8192">Llama 3 70B</option>
                                                <option value="llama3-8b-8192">Llama 3 8B</option>
                                                <option value="mixtral-8x7b-32768">Mixtral 8x7B</option>
                                                <option value="gemma-7b-it">Gemma 7B</option>
                                                <option value="gemma2-9b-it">Gemma 2 9B</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">Chat Trigger</label>
                                            <select
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                                                value={settings.ai_config.trigger}
                                                onChange={e => setSettings({ ...settings, ai_config: { ...settings.ai_config, trigger: e.target.value } })}
                                            >
                                                <option value="mention">On Bot Mention</option>
                                                <option value="all_messages">All Messages (Requires Channel ID)</option>
                                            </select>
                                        </div>

                                        {settings.ai_config.trigger === 'all_messages' && (
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">Limit to Channel ID</label>
                                                <input
                                                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-teal-500 outline-none transition-all font-mono"
                                                    placeholder="Channel ID"
                                                    value={settings.ai_config.channelId}
                                                    onChange={e => setSettings({ ...settings, ai_config: { ...settings.ai_config, channelId: e.target.value } })}
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">System Prompt (AI Personality)</label>
                                            <textarea
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-teal-500 outline-none transition-all h-48 resize-none"
                                                placeholder="Introduce the AI here..."
                                                value={settings.ai_config.system_prompt}
                                                onChange={e => setSettings({ ...settings, ai_config: { ...settings.ai_config, system_prompt: e.target.value } })}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Bot Status Config */}
                            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-red-500"></div>
                                <div className="flex justify-between items-center mb-8">
                                    <div>
                                        <h2 className="text-2xl font-black text-white italic uppercase tracking-tight">BOT STATUS <span className="text-orange-500">MANAGER</span></h2>
                                        <p className="text-slate-500 text-sm mt-1">Change your bot's presence and activity in real-time.</p>
                                    </div>
                                    <button
                                        onClick={() => saveSetting('status_config', settings.status_config)}
                                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-orange-500/20"
                                    >
                                        <Save size={18} /> Update Status
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-6">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 mb-4 uppercase tracking-widest">Global Status</label>
                                            <div className="grid grid-cols-2 gap-3">
                                                {[
                                                    { label: 'Online', val: 'online', color: 'bg-green-500' },
                                                    { label: 'Idle', val: 'idle', color: 'bg-yellow-500' },
                                                    { label: 'DND', val: 'dnd', color: 'bg-red-500' },
                                                    { label: 'Invisible', val: 'invisible', color: 'bg-slate-500' }
                                                ].map(s => (
                                                    <button
                                                        key={s.val}
                                                        type="button"
                                                        onClick={() => setSettings({ ...settings, status_config: { ...settings.status_config, status: s.val } })}
                                                        className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${settings.status_config.status === s.val ? 'bg-slate-800 border-orange-500/50 text-white' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'}`}
                                                    >
                                                        <div className={`w-3 h-3 rounded-full ${s.color}`}></div>
                                                        <span className="text-xs font-black uppercase tracking-wider">{s.label}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">Activity Type</label>
                                            <select
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                                                value={settings.status_config.activityType}
                                                onChange={e => setSettings({ ...settings, status_config: { ...settings.status_config, activityType: e.target.value } })}
                                            >
                                                <option value="0">Playing</option>
                                                <option value="1">Streaming</option>
                                                <option value="2">Listening</option>
                                                <option value="3">Watching</option>
                                                <option value="5">Competing</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">Activity Name</label>
                                            <input
                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                                                placeholder="e.g. with your hearts"
                                                value={settings.status_config.activityName}
                                                onChange={e => setSettings({ ...settings, status_config: { ...settings.status_config, activityName: e.target.value } })}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-orange-600/5 border border-orange-500/20 p-6 rounded-3xl">
                                <h3 className="text-sm font-bold text-orange-400 flex items-center gap-2 mb-2">
                                    <Activity size={16} /> Live Update
                                </h3>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    Changes to the bot's status and activity are applied instantly when you click <b>Update Status</b>.
                                </p>
                            </div>

                            <div className="bg-indigo-600/5 border border-indigo-500/20 p-6 rounded-3xl">
                                <h3 className="text-sm font-bold text-indigo-400 flex items-center gap-2 mb-2">
                                    <BookOpen size={16} /> Pro Tip
                                </h3>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    Use the <b>System Prompt</b> to define how your bot acts. For example: "You are a professional security consultant named Perc" or "You are a sarcastic AI assistant."
                                </p>
                            </div>
                        </div>
                    )
                }
            </main >

            {
                showAddForm && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                        <form onSubmit={handleAdd} className="bg-slate-900 border border-slate-800 p-10 rounded-3xl w-full max-w-xl shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-300">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
                            <div className="flex justify-between items-center mb-8">
                                <h2 className="text-2xl font-black tracking-tight text-white uppercase italic">NEW COMMAND <span className="text-indigo-500">INIT</span></h2>
                                <button type="button" onClick={() => { setShowAddForm(false); setPreview(null); }} className="p-2 hover:bg-slate-800 rounded-full transition-all text-slate-500 hover:text-white">
                                    <X size={32} />
                                </button>
                            </div>
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">COMMAND NAME</label>
                                        <input
                                            required
                                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono"
                                            placeholder="e.g. hello"
                                            value={formData.name}
                                            onChange={e => setFormData({ ...formData, name: e.target.value.toLowerCase() })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">REQUIRED ROLE ID (OPTIONAL)</label>
                                        <input
                                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono"
                                            placeholder="e.g. 123456789"
                                            value={formData.required_role || ''}
                                            onChange={e => setFormData({ ...formData, required_role: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">DESCRIPTION</label>
                                    <input
                                        required
                                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                                        placeholder="What does it do?"
                                        value={formData.description}
                                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                                    />
                                </div>

                                <div className="bg-slate-950/50 p-6 rounded-3xl border border-slate-800/50">
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg transition-all ${formData.is_test_only ? 'bg-indigo-600/20 text-indigo-400' : 'bg-slate-800 text-slate-500'}`}>
                                                    <FlaskConical size={20} />
                                                </div>
                                                <div>
                                                    <div className="text-xs font-black text-white uppercase tracking-wider">TEST MODE ONLY</div>
                                                    <div className="text-[10px] text-slate-500 font-bold">Only visible in Test Guild</div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, is_test_only: !formData.is_test_only })}
                                                className={`w-12 h-6 rounded-full transition-all relative ${formData.is_test_only ? 'bg-indigo-600' : 'bg-slate-800'}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.is_test_only ? 'right-1' : 'left-1'}`}></div>
                                            </button>
                                        </div>

                                        <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg transition-all ${formData.is_menu ? 'bg-indigo-600/20 text-indigo-400' : 'bg-slate-800 text-slate-500'}`}>
                                                    <BookOpen size={20} />
                                                </div>
                                                <div>
                                                    <div className="text-xs font-black text-white uppercase tracking-wider">INTERACTIVE MENU MODE</div>
                                                    <div className="text-[10px] text-slate-500 font-bold">Create multi-page guides with buttons</div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, is_menu: !formData.is_menu })}
                                                className={`w-12 h-6 rounded-full transition-all relative ${formData.is_menu ? 'bg-indigo-600' : 'bg-slate-800'}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.is_menu ? 'right-1' : 'left-1'}`}></div>
                                            </button>
                                        </div>

                                        {formData.is_menu ? (
                                            <div className="space-y-6 animate-in slide-in-from-top-2 duration-300">
                                                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                                                    {formData.menu_data.pages.map((p, idx) => (
                                                        <button
                                                            key={p.id}
                                                            type="button"
                                                            onClick={() => setFormData({ ...formData, active_page_idx: idx })}
                                                            className={`flex-shrink-0 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${formData.active_page_idx === idx ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'}`}
                                                        >
                                                            {p.title || `Page ${idx + 1}`}
                                                        </button>
                                                    ))}
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const newId = `page_${Date.now()}`;
                                                            const newPage = { id: newId, title: 'New Page', content: 'Page content...', color: '#4f46e5', buttons: [] };
                                                            setFormData({
                                                                ...formData,
                                                                menu_data: { pages: [...formData.menu_data.pages, newPage] },
                                                                active_page_idx: formData.menu_data.pages.length
                                                            });
                                                        }}
                                                        className="flex-shrink-0 w-8 h-8 rounded-xl bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-slate-700 transition-all"
                                                    >
                                                        <Plus size={16} />
                                                    </button>
                                                </div>

                                                {formData.menu_data.pages[formData.active_page_idx || 0] && (
                                                    <div className="space-y-4 p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
                                                        <div className="flex justify-between items-center mb-2">
                                                            <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-[2px]">Edit Page: {formData.menu_data.pages[formData.active_page_idx || 0].title}</h3>
                                                            {formData.menu_data.pages.length > 1 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newPages = formData.menu_data.pages.filter((_, i) => i !== (formData.active_page_idx || 0));
                                                                        setFormData({
                                                                            ...formData,
                                                                            menu_data: { pages: newPages },
                                                                            active_page_idx: 0
                                                                        });
                                                                    }}
                                                                    className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest"
                                                                >Delete Page</button>
                                                            )}
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-4">
                                                            <input
                                                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                                                                placeholder="Page Title"
                                                                value={formData.menu_data.pages[formData.active_page_idx || 0].title}
                                                                onChange={e => {
                                                                    const newPages = [...formData.menu_data.pages];
                                                                    newPages[formData.active_page_idx || 0].title = e.target.value;
                                                                    setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                }}
                                                            />
                                                            <input
                                                                type="color"
                                                                className="w-full h-8 bg-slate-950 border border-slate-800 rounded-xl px-1 cursor-pointer"
                                                                value={formData.menu_data.pages[formData.active_page_idx || 0].color || '#4f46e5'}
                                                                onChange={e => {
                                                                    const newPages = [...formData.menu_data.pages];
                                                                    newPages[formData.active_page_idx || 0].color = e.target.value;
                                                                    setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                }}
                                                            />
                                                        </div>

                                                        <textarea
                                                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-indigo-500 outline-none h-24 resize-none"
                                                            placeholder="Embed Content (Supports Placeholders)"
                                                            value={formData.menu_data.pages[formData.active_page_idx || 0].content}
                                                            onChange={e => {
                                                                const newPages = [...formData.menu_data.pages];
                                                                newPages[formData.active_page_idx || 0].content = e.target.value;
                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                            }}
                                                        />

                                                        <div className="space-y-3">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Buttons</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newPages = [...formData.menu_data.pages];
                                                                        const currentPage = newPages[formData.active_page_idx || 0];
                                                                        currentPage.buttons = [...(currentPage.buttons || []), { label: 'New Button', style: 'Primary', targetPageId: 'start' }];
                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                        setExpandedButton((currentPage.buttons.length).toString()); // Auto-expand new button
                                                                    }}
                                                                    className="text-indigo-400 hover:text-indigo-300 text-[10px] font-bold"
                                                                >+ Add Button</button>
                                                            </div>
                                                            <div className="space-y-2">
                                                                {(formData.menu_data.pages[formData.active_page_idx || 0].buttons || []).map((btn, bidx) => (
                                                                    <div key={bidx} className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden transition-all">
                                                                        {/* Card Header (Always Visible) */}
                                                                        <div
                                                                            className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-900/50 transition-colors"
                                                                            onClick={() => setExpandedButton(expandedButton === bidx.toString() ? null : bidx.toString())}
                                                                        >
                                                                            <div className="flex items-center gap-3">
                                                                                <div className={`w-2 h-8 rounded-full ${btn.style === 'Primary' ? 'bg-indigo-500' : btn.style === 'Secondary' ? 'bg-slate-500' : btn.style === 'Success' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                                                                <div>
                                                                                    <div className="text-xs font-bold text-white">{btn.label || 'Untitled Button'}</div>
                                                                                    <div className="text-[10px] text-slate-500 font-mono">To: {formData.menu_data.pages.find(p => p.id === btn.targetPageId)?.title || 'Unknown Page'}</div>
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex items-center gap-2">
                                                                                <div className={`transform transition-transform ${expandedButton === bidx.toString() ? 'rotate-180' : ''}`}>
                                                                                    <ChevronDown size={14} className="text-slate-500" />
                                                                                </div>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        const newPages = [...formData.menu_data.pages];
                                                                                        newPages[formData.active_page_idx || 0].buttons = newPages[formData.active_page_idx || 0].buttons.filter((_, i) => i !== bidx);
                                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                    }}
                                                                                    className="w-6 h-6 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 flex items-center justify-center transition-colors"
                                                                                >
                                                                                    <Trash2 size={12} />
                                                                                </button>
                                                                            </div>
                                                                        </div>

                                                                        {/* Expanded Editor */}
                                                                        {expandedButton === bidx.toString() && (
                                                                            <div className="p-3 pt-0 space-y-3 border-t border-slate-800/50 mt-2">
                                                                                <div>
                                                                                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Button Label</label>
                                                                                    <input
                                                                                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 outline-none text-white font-bold"
                                                                                        value={btn.label}
                                                                                        onChange={e => {
                                                                                            const newPages = [...formData.menu_data.pages];
                                                                                            newPages[formData.active_page_idx || 0].buttons[bidx].label = e.target.value;
                                                                                            setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                        }}
                                                                                        placeholder="Click me!"
                                                                                    />
                                                                                </div>

                                                                                <div className="grid grid-cols-2 gap-3">
                                                                                    <div>
                                                                                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Style</label>
                                                                                        <select
                                                                                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 outline-none text-white"
                                                                                            value={btn.style}
                                                                                            onChange={e => {
                                                                                                const newPages = [...formData.menu_data.pages];
                                                                                                newPages[formData.active_page_idx || 0].buttons[bidx].style = e.target.value;
                                                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                            }}
                                                                                        >
                                                                                            <option value="Primary">Indigo (Primary)</option>
                                                                                            <option value="Secondary">Grey (Secondary)</option>
                                                                                            <option value="Success">Green (Success)</option>
                                                                                            <option value="Danger">Red (Danger)</option>
                                                                                        </select>
                                                                                    </div>
                                                                                    <div>
                                                                                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Target Page</label>
                                                                                        <select
                                                                                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 outline-none text-white"
                                                                                            value={btn.targetPageId}
                                                                                            onChange={e => {
                                                                                                const newPages = [...formData.menu_data.pages];
                                                                                                newPages[formData.active_page_idx || 0].buttons[bidx].targetPageId = e.target.value;
                                                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                            }}
                                                                                        >
                                                                                            {formData.menu_data.pages.map(p => (
                                                                                                <option key={p.id} value={p.id}>{p.title}</option>
                                                                                            ))}
                                                                                        </select>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <div className="space-y-3 pt-2 border-t border-slate-800/50">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Menus (Dropdowns)</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newPages = [...formData.menu_data.pages];
                                                                        const page = newPages[formData.active_page_idx || 0];
                                                                        if (!page.select_menus) page.select_menus = [];
                                                                        page.select_menus.push({ placeholder: 'Select an option...', options: [{ label: 'Option 1', description: '', targetPageId: 'start' }] });
                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                    }}
                                                                    className="text-indigo-400 hover:text-indigo-300 text-[10px] font-bold"
                                                                >+ Add Dropdown</button>
                                                            </div>
                                                            <div className="space-y-4">
                                                                {(formData.menu_data.pages[formData.active_page_idx || 0].select_menus || []).map((menu, mIdx) => (
                                                                    <div key={mIdx} className="space-y-3 p-4 bg-slate-950 rounded-2xl border border-slate-800">
                                                                        <div className="flex justify-between items-center bg-slate-900/50 p-2 rounded-xl border border-slate-800">
                                                                            <input
                                                                                className="bg-transparent text-[11px] text-white font-bold outline-none flex-1 px-1"
                                                                                placeholder="Dropdown Placeholder..."
                                                                                value={menu.placeholder}
                                                                                onChange={e => {
                                                                                    const newPages = [...formData.menu_data.pages];
                                                                                    newPages[formData.active_page_idx || 0].select_menus[mIdx].placeholder = e.target.value;
                                                                                    setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                }}
                                                                            />
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    const newPages = [...formData.menu_data.pages];
                                                                                    newPages[formData.active_page_idx || 0].select_menus.splice(mIdx, 1);
                                                                                    setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                }}
                                                                                className="text-red-500 hover:text-red-400 p-1"
                                                                            ><Trash2 size={14} /></button>
                                                                        </div>
                                                                        <div className="space-y-2 pl-4 border-l-2 border-slate-800">
                                                                            <div className="flex justify-between items-center mb-1">
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase">Options</span>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        const newPages = [...formData.menu_data.pages];
                                                                                        newPages[formData.active_page_idx || 0].select_menus[mIdx].options.push({ label: 'New Option', description: '', targetPageId: 'start' });
                                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                    }}
                                                                                    className="text-[9px] text-indigo-400 font-bold hover:text-indigo-300"
                                                                                >+ Add Option</button>
                                                                            </div>
                                                                            <div className="space-y-2">
                                                                                <div className="space-y-2">
                                                                                    {menu.options.map((opt, oIdx) => (
                                                                                        <div key={oIdx} className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden transition-all">
                                                                                            {/* Option Card Header */}
                                                                                            <div
                                                                                                className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-900/50 transition-colors"
                                                                                                onClick={() => setExpandedMenuOption(expandedMenuOption === `${mIdx}-${oIdx}` ? null : `${mIdx}-${oIdx}`)}
                                                                                            >
                                                                                                <div className="flex items-center gap-3">
                                                                                                    <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-slate-500 font-bold text-[10px] border border-slate-800">
                                                                                                        {oIdx + 1}
                                                                                                    </div>
                                                                                                    <div>
                                                                                                        <div className="text-xs font-bold text-white">{opt.label || 'Untitled Option'}</div>
                                                                                                        <div className="text-[10px] text-slate-500 font-mono">To: {formData.menu_data.pages.find(p => p.id === opt.targetPageId)?.title || 'Unknown Page'}</div>
                                                                                                    </div>
                                                                                                </div>
                                                                                                <div className="flex items-center gap-2">
                                                                                                    <div className={`transform transition-transform ${expandedMenuOption === `${mIdx}-${oIdx}` ? 'rotate-180' : ''}`}>
                                                                                                        <ChevronDown size={14} className="text-slate-500" />
                                                                                                    </div>
                                                                                                    <button
                                                                                                        type="button"
                                                                                                        onClick={(e) => {
                                                                                                            e.stopPropagation();
                                                                                                            const newPages = [...formData.menu_data.pages];
                                                                                                            newPages[formData.active_page_idx || 0].select_menus[mIdx].options.splice(oIdx, 1);
                                                                                                            setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                                        }}
                                                                                                        className="w-6 h-6 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 flex items-center justify-center transition-colors"
                                                                                                    >
                                                                                                        <Trash2 size={12} />
                                                                                                    </button>
                                                                                                </div>
                                                                                            </div>

                                                                                            {/* Expanded Option Editor */}
                                                                                            {expandedMenuOption === `${mIdx}-${oIdx}` && (
                                                                                                <div className="p-3 pt-0 space-y-3 border-t border-slate-800/50 mt-2">
                                                                                                    <div>
                                                                                                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Label</label>
                                                                                                        <input
                                                                                                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 outline-none text-white font-bold"
                                                                                                            value={opt.label}
                                                                                                            onChange={e => {
                                                                                                                const newPages = [...formData.menu_data.pages];
                                                                                                                newPages[formData.active_page_idx || 0].select_menus[mIdx].options[oIdx].label = e.target.value;
                                                                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                                            }}
                                                                                                            placeholder="Option Label"
                                                                                                        />
                                                                                                    </div>
                                                                                                    <div>
                                                                                                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Description (Optional)</label>
                                                                                                        <input
                                                                                                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 outline-none text-slate-400"
                                                                                                            value={opt.description || ''}
                                                                                                            onChange={e => {
                                                                                                                const newPages = [...formData.menu_data.pages];
                                                                                                                newPages[formData.active_page_idx || 0].select_menus[mIdx].options[oIdx].description = e.target.value;
                                                                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                                            }}
                                                                                                            placeholder="Helper text for this option"
                                                                                                        />
                                                                                                    </div>
                                                                                                    <div>
                                                                                                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Target Page</label>
                                                                                                        <select
                                                                                                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 outline-none text-white"
                                                                                                            value={opt.targetPageId}
                                                                                                            onChange={e => {
                                                                                                                const newPages = [...formData.menu_data.pages];
                                                                                                                newPages[formData.active_page_idx || 0].select_menus[mIdx].options[oIdx].targetPageId = e.target.value;
                                                                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                                            }}
                                                                                                        >
                                                                                                            {formData.menu_data.pages.map(p => (
                                                                                                                <option key={p.id} value={p.id}>{p.title}</option>
                                                                                                            ))}
                                                                                                        </select>
                                                                                                    </div>
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <>
                                                <div>
                                                    <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">MESSAGE CONTENT</label>
                                                    <textarea
                                                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-24 resize-none font-medium text-indigo-100"
                                                        placeholder="Plain text response (Supports Placeholders)"
                                                        value={formData.response}
                                                        onChange={e => setFormData({ ...formData, response: e.target.value })}
                                                    />
                                                </div>

                                                <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`p-2 rounded-lg transition-all ${formData.embed_enabled ? 'bg-indigo-600/20 text-indigo-400' : 'bg-slate-800 text-slate-500'}`}>
                                                            <Layout size={20} />
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-black text-white uppercase tracking-wider">ENABLE RICH EMBED</div>
                                                            <div className="text-[10px] text-slate-500 font-bold">Add a structured embed to your response</div>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setFormData({ ...formData, embed_enabled: !formData.embed_enabled })}
                                                        className={`w-12 h-6 rounded-full transition-all relative ${formData.embed_enabled ? 'bg-indigo-600' : 'bg-slate-800'}`}
                                                    >
                                                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.embed_enabled ? 'right-1' : 'left-1'}`}></div>
                                                    </button>
                                                </div>

                                                {formData.embed_enabled && (
                                                    <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div>
                                                                <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase">EMBED TITLE</label>
                                                                <input
                                                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                                                    placeholder="Optional Title"
                                                                    value={formData.embed_title || ''}
                                                                    onChange={e => setFormData({ ...formData, embed_title: e.target.value })}
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase">EMBED COLOR</label>
                                                                <input
                                                                    type="color"
                                                                    className="w-full h-10 bg-slate-950 border border-slate-800 rounded-xl px-2 cursor-pointer"
                                                                    value={formData.embed_color || '#4f46e5'}
                                                                    onChange={e => setFormData({ ...formData, embed_color: e.target.value })}
                                                                />
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase">EMBED DESCRIPTION</label>
                                                            <textarea
                                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-28 resize-none font-medium text-indigo-100"
                                                                placeholder="Embed Description (Supports Placeholders)"
                                                                value={formData.embed_description}
                                                                onChange={e => setFormData({ ...formData, embed_description: e.target.value })}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800/50">
                                            <div className="flex flex-wrap gap-2">
                                                {['{user}', '{user.name}', '{ping}', '{time}'].map(tag => (
                                                    <code key={tag} className="text-[10px] bg-indigo-500/5 text-indigo-400/60 px-2 py-1 rounded-lg border border-indigo-500/10 font-mono">{tag}</code>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">ATTACHMENT (IMAGE/GIF)</label>
                                    <div className="flex gap-4 items-center">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl p-2 text-xs file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
                                        />
                                        {preview && (
                                            <div className="relative w-24 h-16 rounded-xl overflow-hidden shadow-lg border border-slate-800 group">
                                                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                                                <button onClick={() => setPreview(null)} className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                                    <X size={16} className="text-white" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-5 rounded-2xl font-black text-lg tracking-widest uppercase transition-all shadow-xl shadow-indigo-500/20 hover:scale-[1.01] active:scale-[0.99] mt-4 italic">
                                    CONFIGURE COMMAND
                                </button>
                            </div>
                        </form>
                    </div>
                )
            }
            {
                isEditing && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                        <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-300 max-h-[85vh] flex flex-col">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-orange-500 z-10"></div>
                            <div className="flex justify-between items-center px-6 pt-6 pb-4 border-b border-slate-800 flex-shrink-0">
                                <h2 className="text-xl font-black tracking-tight text-white uppercase italic">EDIT <span className="text-amber-500">COMMAND</span></h2>
                                <button type="button" onClick={() => { setIsEditing(null); setPreview(null); }} className="p-1.5 hover:bg-slate-800 rounded-full transition-all text-slate-500 hover:text-white">
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">COMMAND NAME</label>
                                        <input
                                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-amber-500 outline-none transition-all font-mono"
                                            placeholder="e.g. hello"
                                            value={formData.name}
                                            onChange={e => setFormData({ ...formData, name: e.target.value.toLowerCase() })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">REQUIRED ROLE ID (OPTIONAL)</label>
                                        <input
                                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-amber-500 outline-none transition-all font-mono"
                                            placeholder="e.g. 123456789"
                                            value={formData.required_role || ''}
                                            onChange={e => setFormData({ ...formData, required_role: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">DESCRIPTION</label>
                                    <input
                                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                                        placeholder="What does it do?"
                                        value={formData.description}
                                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                                    />
                                </div>

                                <div className="bg-slate-950/50 p-6 rounded-3xl border border-slate-800/50">
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg transition-all ${formData.is_test_only ? 'bg-amber-600/20 text-amber-400' : 'bg-slate-800 text-slate-500'}`}>
                                                    <FlaskConical size={20} />
                                                </div>
                                                <div>
                                                    <div className="text-xs font-black text-white uppercase tracking-wider">TEST MODE ONLY</div>
                                                    <div className="text-[10px] text-slate-500 font-bold">Only visible in Test Guild</div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, is_test_only: !formData.is_test_only })}
                                                className={`w-12 h-6 rounded-full transition-all relative ${formData.is_test_only ? 'bg-amber-600' : 'bg-slate-800'}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.is_test_only ? 'right-1' : 'left-1'}`}></div>
                                            </button>
                                        </div>

                                        <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg transition-all ${formData.is_menu ? 'bg-amber-600/20 text-amber-400' : 'bg-slate-800 text-slate-500'}`}>
                                                    <BookOpen size={20} />
                                                </div>
                                                <div>
                                                    <div className="text-xs font-black text-white uppercase tracking-wider">INTERACTIVE MENU MODE</div>
                                                    <div className="text-[10px] text-slate-500 font-bold">Create multi-page guides with buttons</div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, is_menu: !formData.is_menu })}
                                                className={`w-12 h-6 rounded-full transition-all relative ${formData.is_menu ? 'bg-amber-600' : 'bg-slate-800'}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.is_menu ? 'right-1' : 'left-1'}`}></div>
                                            </button>
                                        </div>

                                        {formData.is_menu ? (
                                            <div className="space-y-6 animate-in slide-in-from-top-2 duration-300">
                                                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                                                    {formData.menu_data.pages.map((p, idx) => (
                                                        <button
                                                            key={p.id}
                                                            type="button"
                                                            onClick={() => setFormData({ ...formData, active_page_idx: idx })}
                                                            className={`flex-shrink-0 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${formData.active_page_idx === idx ? 'bg-amber-600 border-amber-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'}`}
                                                        >
                                                            {p.title || `Page ${idx + 1}`}
                                                        </button>
                                                    ))}
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const newId = `page_${Date.now()}`;
                                                            const newPage = { id: newId, title: 'New Page', content: 'Page content...', color: '#4f46e5', buttons: [], select_menus: [] };
                                                            setFormData({
                                                                ...formData,
                                                                menu_data: { pages: [...formData.menu_data.pages, newPage] },
                                                                active_page_idx: formData.menu_data.pages.length
                                                            });
                                                        }}
                                                        className="flex-shrink-0 w-8 h-8 rounded-xl bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-slate-700 transition-all"
                                                    >
                                                        <Plus size={16} />
                                                    </button>
                                                </div>

                                                {formData.menu_data.pages[formData.active_page_idx || 0] && (
                                                    <div className="space-y-4 p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
                                                        <div className="flex justify-between items-center mb-2">
                                                            <h3 className="text-[10px] font-black text-amber-400 uppercase tracking-[2px]">Edit Page: {formData.menu_data.pages[formData.active_page_idx || 0].title}</h3>
                                                            {formData.menu_data.pages.length > 1 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newPages = formData.menu_data.pages.filter((_, i) => i !== (formData.active_page_idx || 0));
                                                                        setFormData({
                                                                            ...formData,
                                                                            menu_data: { pages: newPages },
                                                                            active_page_idx: 0
                                                                        });
                                                                    }}
                                                                    className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest"
                                                                >Delete Page</button>
                                                            )}
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-4">
                                                            <input
                                                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                                                                placeholder="Page Title"
                                                                value={formData.menu_data.pages[formData.active_page_idx || 0].title}
                                                                onChange={e => {
                                                                    const newPages = [...formData.menu_data.pages];
                                                                    newPages[formData.active_page_idx || 0].title = e.target.value;
                                                                    setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                }}
                                                            />
                                                            <input
                                                                type="color"
                                                                className="w-full h-8 bg-slate-950 border border-slate-800 rounded-xl px-1 cursor-pointer"
                                                                value={formData.menu_data.pages[formData.active_page_idx || 0].color || '#4f46e5'}
                                                                onChange={e => {
                                                                    const newPages = [...formData.menu_data.pages];
                                                                    newPages[formData.active_page_idx || 0].color = e.target.value;
                                                                    setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                }}
                                                            />
                                                        </div>

                                                        <textarea
                                                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-amber-500 outline-none h-24 resize-none"
                                                            placeholder="Embed Content (Supports Placeholders)"
                                                            value={formData.menu_data.pages[formData.active_page_idx || 0].content}
                                                            onChange={e => {
                                                                const newPages = [...formData.menu_data.pages];
                                                                newPages[formData.active_page_idx || 0].content = e.target.value;
                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                            }}
                                                        />

                                                        {/* Buttons Section */}
                                                        <div className="space-y-3">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Buttons</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newPages = [...formData.menu_data.pages];
                                                                        const currentPage = newPages[formData.active_page_idx || 0];
                                                                        currentPage.buttons = [...(currentPage.buttons || []), { label: 'New Button', style: 'Primary', targetPageId: 'start' }];
                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                        setExpandedButton((currentPage.buttons.length - 1).toString());
                                                                    }}
                                                                    className="text-amber-400 hover:text-amber-300 text-[10px] font-bold"
                                                                >+ Add Button</button>
                                                            </div>
                                                            <div className="space-y-2">
                                                                {(formData.menu_data.pages[formData.active_page_idx || 0].buttons || []).map((btn, bidx) => (
                                                                    <div key={bidx} className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden transition-all">
                                                                        <div
                                                                            className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-900/50 transition-colors"
                                                                            onClick={() => setExpandedButton(expandedButton === bidx.toString() ? null : bidx.toString())}
                                                                        >
                                                                            <div className="flex items-center gap-3">
                                                                                <div className={`w-2 h-8 rounded-full ${btn.style === 'Primary' ? 'bg-indigo-500' : btn.style === 'Secondary' ? 'bg-slate-500' : btn.style === 'Success' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                                                                <div>
                                                                                    <div className="text-xs font-bold text-white">{btn.label || 'Untitled Button'}</div>
                                                                                    <div className="text-[10px] text-slate-500 font-mono">To: {formData.menu_data.pages.find(p => p.id === btn.targetPageId)?.title || 'Unknown Page'}</div>
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex items-center gap-2">
                                                                                <div className={`transform transition-transform ${expandedButton === bidx.toString() ? 'rotate-180' : ''}`}>
                                                                                    <ChevronDown size={14} className="text-slate-500" />
                                                                                </div>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        const newPages = [...formData.menu_data.pages];
                                                                                        newPages[formData.active_page_idx || 0].buttons = newPages[formData.active_page_idx || 0].buttons.filter((_, i) => i !== bidx);
                                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                    }}
                                                                                    className="w-6 h-6 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 flex items-center justify-center transition-colors"
                                                                                >
                                                                                    <Trash2 size={12} />
                                                                                </button>
                                                                            </div>
                                                                        </div>

                                                                        {expandedButton === bidx.toString() && (
                                                                            <div className="p-3 pt-0 space-y-3 border-t border-slate-800/50 mt-2">
                                                                                <div>
                                                                                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Button Label</label>
                                                                                    <input
                                                                                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none text-white font-bold"
                                                                                        value={btn.label}
                                                                                        onChange={e => {
                                                                                            const newPages = [...formData.menu_data.pages];
                                                                                            newPages[formData.active_page_idx || 0].buttons[bidx].label = e.target.value;
                                                                                            setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                        }}
                                                                                        placeholder="Click me!"
                                                                                    />
                                                                                </div>
                                                                                <div className="grid grid-cols-2 gap-3">
                                                                                    <div>
                                                                                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Style</label>
                                                                                        <select
                                                                                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none text-white"
                                                                                            value={btn.style}
                                                                                            onChange={e => {
                                                                                                const newPages = [...formData.menu_data.pages];
                                                                                                newPages[formData.active_page_idx || 0].buttons[bidx].style = e.target.value;
                                                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                            }}
                                                                                        >
                                                                                            <option value="Primary">Indigo (Primary)</option>
                                                                                            <option value="Secondary">Grey (Secondary)</option>
                                                                                            <option value="Success">Green (Success)</option>
                                                                                            <option value="Danger">Red (Danger)</option>
                                                                                        </select>
                                                                                    </div>
                                                                                    <div>
                                                                                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Target Page</label>
                                                                                        <select
                                                                                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none text-white"
                                                                                            value={btn.targetPageId}
                                                                                            onChange={e => {
                                                                                                const newPages = [...formData.menu_data.pages];
                                                                                                newPages[formData.active_page_idx || 0].buttons[bidx].targetPageId = e.target.value;
                                                                                                setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                            }}
                                                                                        >
                                                                                            {formData.menu_data.pages.map(p => (
                                                                                                <option key={p.id} value={p.id}>{p.title}</option>
                                                                                            ))}
                                                                                        </select>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        {/* Select Menus Section */}
                                                        <div className="space-y-3 pt-2 border-t border-slate-800/50">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Menus (Dropdowns)</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newPages = [...formData.menu_data.pages];
                                                                        const page = newPages[formData.active_page_idx || 0];
                                                                        if (!page.select_menus) page.select_menus = [];
                                                                        page.select_menus.push({ placeholder: 'Select an option...', options: [{ label: 'Option 1', description: '', targetPageId: 'start' }] });
                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                    }}
                                                                    className="text-amber-400 hover:text-amber-300 text-[10px] font-bold"
                                                                >+ Add Dropdown</button>
                                                            </div>
                                                            <div className="space-y-4">
                                                                {(formData.menu_data.pages[formData.active_page_idx || 0].select_menus || []).map((menu, mIdx) => (
                                                                    <div key={mIdx} className="space-y-3 p-4 bg-slate-950 rounded-2xl border border-slate-800">
                                                                        <div className="flex justify-between items-center bg-slate-900/50 p-2 rounded-xl border border-slate-800">
                                                                            <input
                                                                                className="bg-transparent text-[11px] text-white font-bold outline-none flex-1 px-1"
                                                                                placeholder="Dropdown Placeholder..."
                                                                                value={menu.placeholder}
                                                                                onChange={e => {
                                                                                    const newPages = [...formData.menu_data.pages];
                                                                                    newPages[formData.active_page_idx || 0].select_menus[mIdx].placeholder = e.target.value;
                                                                                    setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                }}
                                                                            />
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    const newPages = [...formData.menu_data.pages];
                                                                                    newPages[formData.active_page_idx || 0].select_menus.splice(mIdx, 1);
                                                                                    setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                }}
                                                                                className="text-red-500 hover:text-red-400 p-1"
                                                                            ><Trash2 size={14} /></button>
                                                                        </div>
                                                                        <div className="space-y-2 pl-4 border-l-2 border-slate-800">
                                                                            <div className="flex justify-between items-center mb-1">
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase">Options</span>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        const newPages = [...formData.menu_data.pages];
                                                                                        newPages[formData.active_page_idx || 0].select_menus[mIdx].options.push({ label: 'New Option', description: '', targetPageId: 'start' });
                                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                    }}
                                                                                    className="text-[9px] text-amber-400 font-bold hover:text-amber-300"
                                                                                >+ Add Option</button>
                                                                            </div>
                                                                            <div className="space-y-2">
                                                                                {menu.options.map((opt, oIdx) => (
                                                                                    <div key={oIdx} className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden transition-all">
                                                                                        <div
                                                                                            className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-900/50 transition-colors"
                                                                                            onClick={() => setExpandedMenuOption(expandedMenuOption === `${mIdx}-${oIdx}` ? null : `${mIdx}-${oIdx}`)}
                                                                                        >
                                                                                            <div className="flex items-center gap-3">
                                                                                                <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-slate-500 font-bold text-[10px] border border-slate-800">
                                                                                                    {oIdx + 1}
                                                                                                </div>
                                                                                                <div>
                                                                                                    <div className="text-xs font-bold text-white">{opt.label || 'Untitled Option'}</div>
                                                                                                    <div className="text-[10px] text-slate-500 font-mono">To: {formData.menu_data.pages.find(p => p.id === opt.targetPageId)?.title || 'Unknown Page'}</div>
                                                                                                </div>
                                                                                            </div>
                                                                                            <div className="flex items-center gap-2">
                                                                                                <div className={`transform transition-transform ${expandedMenuOption === `${mIdx}-${oIdx}` ? 'rotate-180' : ''}`}>
                                                                                                    <ChevronDown size={14} className="text-slate-500" />
                                                                                                </div>
                                                                                                <button
                                                                                                    type="button"
                                                                                                    onClick={(e) => {
                                                                                                        e.stopPropagation();
                                                                                                        const newPages = [...formData.menu_data.pages];
                                                                                                        newPages[formData.active_page_idx || 0].select_menus[mIdx].options.splice(oIdx, 1);
                                                                                                        setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                                    }}
                                                                                                    className="w-6 h-6 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 flex items-center justify-center transition-colors"
                                                                                                >
                                                                                                    <Trash2 size={12} />
                                                                                                </button>
                                                                                            </div>
                                                                                        </div>

                                                                                        {expandedMenuOption === `${mIdx}-${oIdx}` && (
                                                                                            <div className="p-3 pt-0 space-y-3 border-t border-slate-800/50 mt-2">
                                                                                                <div>
                                                                                                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Label</label>
                                                                                                    <input
                                                                                                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none text-white font-bold"
                                                                                                        value={opt.label}
                                                                                                        onChange={e => {
                                                                                                            const newPages = [...formData.menu_data.pages];
                                                                                                            newPages[formData.active_page_idx || 0].select_menus[mIdx].options[oIdx].label = e.target.value;
                                                                                                            setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                                        }}
                                                                                                        placeholder="Option Label"
                                                                                                    />
                                                                                                </div>
                                                                                                <div>
                                                                                                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Description (Optional)</label>
                                                                                                    <input
                                                                                                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none text-slate-400"
                                                                                                        value={opt.description || ''}
                                                                                                        onChange={e => {
                                                                                                            const newPages = [...formData.menu_data.pages];
                                                                                                            newPages[formData.active_page_idx || 0].select_menus[mIdx].options[oIdx].description = e.target.value;
                                                                                                            setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                                        }}
                                                                                                        placeholder="Helper text for this option"
                                                                                                    />
                                                                                                </div>
                                                                                                <div>
                                                                                                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Target Page</label>
                                                                                                    <select
                                                                                                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none text-white"
                                                                                                        value={opt.targetPageId}
                                                                                                        onChange={e => {
                                                                                                            const newPages = [...formData.menu_data.pages];
                                                                                                            newPages[formData.active_page_idx || 0].select_menus[mIdx].options[oIdx].targetPageId = e.target.value;
                                                                                                            setFormData({ ...formData, menu_data: { pages: newPages } });
                                                                                                        }}
                                                                                                    >
                                                                                                        {formData.menu_data.pages.map(p => (
                                                                                                            <option key={p.id} value={p.id}>{p.title}</option>
                                                                                                        ))}
                                                                                                    </select>
                                                                                                </div>
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <>
                                                <div>
                                                    <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">MESSAGE CONTENT</label>
                                                    <textarea
                                                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-amber-500 outline-none transition-all h-24 resize-none font-medium text-indigo-100"
                                                        placeholder="Plain text response (Supports Placeholders)"
                                                        value={formData.response}
                                                        onChange={e => setFormData({ ...formData, response: e.target.value })}
                                                    />
                                                </div>

                                                <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`p-2 rounded-lg transition-all ${formData.embed_enabled ? 'bg-amber-600/20 text-amber-400' : 'bg-slate-800 text-slate-500'}`}>
                                                            <Layout size={20} />
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-black text-white uppercase tracking-wider">ENABLE RICH EMBED</div>
                                                            <div className="text-[10px] text-slate-500 font-bold">Add a structured embed to your response</div>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setFormData({ ...formData, embed_enabled: !formData.embed_enabled })}
                                                        className={`w-12 h-6 rounded-full transition-all relative ${formData.embed_enabled ? 'bg-amber-600' : 'bg-slate-800'}`}
                                                    >
                                                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.embed_enabled ? 'right-1' : 'left-1'}`}></div>
                                                    </button>
                                                </div>

                                                {formData.embed_enabled && (
                                                    <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div>
                                                                <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase">EMBED TITLE</label>
                                                                <input
                                                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                                                                    placeholder="Optional Title"
                                                                    value={formData.embed_title || ''}
                                                                    onChange={e => setFormData({ ...formData, embed_title: e.target.value })}
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase">EMBED COLOR</label>
                                                                <input
                                                                    type="color"
                                                                    className="w-full h-10 bg-slate-950 border border-slate-800 rounded-xl px-2 cursor-pointer"
                                                                    value={formData.embed_color || '#4f46e5'}
                                                                    onChange={e => setFormData({ ...formData, embed_color: e.target.value })}
                                                                />
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase">EMBED DESCRIPTION</label>
                                                            <textarea
                                                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-amber-500 outline-none transition-all h-28 resize-none font-medium text-indigo-100"
                                                                placeholder="Embed Description (Supports Placeholders)"
                                                                value={formData.embed_description}
                                                                onChange={e => setFormData({ ...formData, embed_description: e.target.value })}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800/50">
                                            <div className="flex flex-wrap gap-2">
                                                {['{user}', '{user.name}', '{ping}', '{time}'].map(tag => (
                                                    <code key={tag} className="text-[10px] bg-amber-500/5 text-amber-400/60 px-2 py-1 rounded-lg border border-amber-500/10 font-mono">{tag}</code>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">ATTACHMENT (IMAGE/GIF)</label>
                                    <div className="flex gap-4 items-center">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl p-2 text-xs file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-amber-600 file:text-white hover:file:bg-amber-700 cursor-pointer"
                                        />
                                        {preview && (
                                            <div className="relative w-24 h-16 rounded-xl overflow-hidden shadow-lg border border-slate-800 group">
                                                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                                                <button onClick={() => setPreview(null)} className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                                    <X size={16} className="text-white" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="px-6 py-4 border-t border-slate-800 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => handleUpdate(isEditing)}
                                    className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white py-3 rounded-2xl font-black text-sm tracking-widest uppercase transition-all shadow-xl shadow-amber-500/20 hover:scale-[1.01] active:scale-[0.99] italic"
                                >
                                    SAVE CHANGES
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    )
}

export default App
