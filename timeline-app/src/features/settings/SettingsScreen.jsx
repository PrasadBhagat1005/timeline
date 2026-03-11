import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import useThemeStore from '../../store/useThemeStore';
import useAuthStore from '../../store/useAuthStore';
import useProfileStore from '../../store/useProfileStore';
import useSettingsStore from '../../store/useSettingsStore';
import {
    Sun, Moon, Bell, BellOff, Shield, User, Palette, Info,
    ChevronRight, Check, Volume2, VolumeX, Eye,
    Smartphone, Globe, Lock, LogOut, RefreshCw, Zap
} from 'lucide-react';
import { toast } from 'sonner';

const SECTION = {
    APPEARANCE: 'appearance',
    NOTIFICATIONS: 'notifications',
    ACCOUNT: 'account',
    PRIVACY: 'privacy',
    ABOUT: 'about',
};

function SettingToggle({ label, description, checked, onChange, icon: Icon, badge }) {
    return (
        <div className="flex items-center justify-between py-4 border-b border-border/50 last:border-0 group hover:bg-accent/20 px-2 rounded-lg -mx-2 transition-colors">
            <div className="flex items-center gap-3">
                {Icon && (
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${checked ? 'bg-primary/15' : 'bg-accent/60'}`}>
                        <Icon className={`w-4 h-4 transition-colors ${checked ? 'text-primary' : 'text-muted-foreground'}`} />
                    </div>
                )}
                <div>
                    <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">{label}</p>
                        {badge && <span className="text-[9px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-full uppercase tracking-wide">{badge}</span>}
                    </div>
                    {description && <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{description}</p>}
                </div>
            </div>
            <button
                onClick={() => onChange(!checked)}
                className={`relative w-12 h-6 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/40 shrink-0 ml-4 ${checked ? 'bg-primary shadow-[0_0_10px_rgba(59,130,246,0.4)]' : 'bg-border'}`}
                aria-checked={checked}
                role="switch"
            >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 ${checked ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
        </div>
    );
}

function SettingCard({ title, children, className = '' }) {
    return (
        <div className={`bg-card border border-border rounded-xl p-6 shadow-sm mb-6 ${className}`}>
            <h2 className="text-base font-bold text-foreground mb-4 pb-3 border-b border-border/40 flex items-center gap-2">{title}</h2>
            {children}
        </div>
    );
}

export default function SettingsScreen() {
    const { theme, setTheme } = useThemeStore();
    const { user, logout } = useAuthStore();
    const profiles = useProfileStore(state => state.profiles);
    const settings = useSettingsStore();
    const { setSetting, resetAll } = settings;
    const myProfile = user ? (profiles[user.uid] || {}) : {};

    const [section, setSection] = useState(SECTION.APPEARANCE);

    // Apply compact mode to <html>
    useEffect(() => {
        document.documentElement.classList.toggle('compact', settings.display_compactMode);
    }, [settings.display_compactMode]);

    // Apply dark mode from theme store
    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
    }, [theme]);

    const handleTheme = (t) => {
        setTheme(t);
        document.documentElement.classList.toggle('dark', t === 'dark');
        toast.success(`${t === 'dark' ? '🌙 Dark' : '☀️ Light'} mode activated`);
    };

    const handleLogout = async () => {
        await logout();
        toast.success('Signed out successfully');
    };

    const handleReset = () => {
        resetAll();
        toast.success('All settings reset to defaults');
    };

    const toggle = (key) => (val) => {
        setSetting(key, val);
        toast.success(val ? `${key.split('_')[1]} enabled` : `${key.split('_')[1]} disabled`, { duration: 1500 });
    };

    const sections = [
        { id: SECTION.APPEARANCE, label: 'Appearance', icon: Palette },
        { id: SECTION.NOTIFICATIONS, label: 'Notifications', icon: Bell },
        { id: SECTION.ACCOUNT, label: 'Account', icon: User },
        { id: SECTION.PRIVACY, label: 'Privacy', icon: Shield },
        { id: SECTION.ABOUT, label: 'About', icon: Info },
    ];

    return (
        <div className="p-4 sm:p-8 w-full max-w-5xl mx-auto h-full overflow-y-auto custom-scrollbar">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings</h1>
                <p className="text-muted-foreground mt-1 text-sm">
                    Customize your workspace — changes are saved automatically.
                </p>
            </div>

            <div className="flex flex-col md:flex-row gap-6">

                {/* ── Left Sidebar Nav ── */}
                <div className="w-full md:w-56 shrink-0">
                    <nav className="bg-card border border-border rounded-xl p-2 shadow-sm flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-x-visible">
                        {sections.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                onClick={() => setSection(id)}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap w-full text-left relative
                                    ${section === id
                                        ? 'bg-primary/10 text-primary shadow-sm font-semibold'
                                        : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                                    }`}
                            >
                                {section === id && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full" />}
                                <Icon className="w-4 h-4 shrink-0" />
                                {label}
                                {section === id && <ChevronRight className="w-3.5 h-3.5 ml-auto text-primary hidden md:block" />}
                            </button>
                        ))}
                    </nav>

                    {/* Quick save indicator */}
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground px-2">
                        <Zap className="w-3 h-3 text-green-500" />
                        Changes saved automatically
                    </div>
                </div>

                {/* ── Right Content ── */}
                <div className="flex-1 min-w-0">

                    {/* ─── APPEARANCE ──────────────────── */}
                    {section === SECTION.APPEARANCE && (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-200">
                            <SettingCard title="🎨 Color Theme">
                                <p className="text-xs text-muted-foreground mb-5 leading-relaxed">
                                    Choose your preferred workspace appearance. Automatically saved and applied instantly.
                                </p>
                                <div className="grid grid-cols-2 gap-4">
                                    {[
                                        { key: 'light', label: 'Light', icon: Sun, iconColor: 'text-amber-500', preview: { bg: 'bg-white border-gray-200', bar1: 'bg-gray-200', bar2: 'bg-blue-200' } },
                                        { key: 'dark', label: 'Dark', icon: Moon, iconColor: 'text-indigo-400', preview: { bg: 'bg-gray-900 border-gray-700', bar1: 'bg-gray-700', bar2: 'bg-blue-900' } },
                                    ].map(t => (
                                        <button
                                            key={t.key}
                                            onClick={() => handleTheme(t.key)}
                                            className={`relative flex flex-col items-center gap-3 p-5 rounded-2xl border-2 transition-all duration-300
                                                ${theme === t.key
                                                    ? 'border-primary bg-primary/5 shadow-lg shadow-primary/10'
                                                    : 'border-border hover:border-primary/40 hover:bg-accent/30'
                                                }`}
                                        >
                                            {theme === t.key && (
                                                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-primary flex items-center justify-center shadow-sm">
                                                    <Check className="w-3 h-3 text-white" />
                                                </div>
                                            )}
                                            {/* Mini preview */}
                                            <div className={`w-20 h-12 rounded-lg border ${t.preview.bg} flex flex-col p-2 gap-1.5 shadow-sm`}>
                                                <div className="flex gap-1">
                                                    <div className={`w-5 h-1.5 rounded-sm ${t.preview.bar1}`} />
                                                    <div className={`flex-1 h-1.5 rounded-sm ${t.preview.bar2}`} />
                                                </div>
                                                <div className={`w-full h-1.5 rounded-sm ${t.preview.bar1}`} />
                                                <div className={`w-3/4 h-1.5 rounded-sm ${t.preview.bar1} opacity-60`} />
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <t.icon className={`w-3.5 h-3.5 ${t.iconColor}`} />
                                                <span className="text-sm font-semibold">{t.label}</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </SettingCard>

                            <SettingCard title="🖥️ Display Preferences">
                                <SettingToggle
                                    label="Show Team Avatars"
                                    description="Display profile pictures and names on the Gantt timeline chart"
                                    checked={settings.display_showTeamAvatars}
                                    onChange={toggle('display_showTeamAvatars')}
                                    icon={Eye}
                                    badge="Live"
                                />
                                <SettingToggle
                                    label="Compact Mode"
                                    description="Reduce layout padding for a denser workspace view"
                                    checked={settings.display_compactMode}
                                    onChange={toggle('display_compactMode')}
                                    icon={Globe}
                                />
                                <SettingToggle
                                    label="Show Week Numbers"
                                    description="Display ISO week numbers alongside dates in pickers"
                                    checked={settings.display_showWeekNumbers}
                                    onChange={toggle('display_showWeekNumbers')}
                                    icon={Smartphone}
                                />
                            </SettingCard>
                        </div>
                    )}

                    {/* ─── NOTIFICATIONS ───────────────── */}
                    {section === SECTION.NOTIFICATIONS && (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-200">
                            <SettingCard title="🔔 Notification Channels">
                                <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                                    Control which events trigger activity feed notifications.
                                </p>
                                <SettingToggle
                                    label="Task Updates"
                                    description="When tasks are created, moved, or marked as done"
                                    checked={settings.notif_taskUpdates}
                                    onChange={toggle('notif_taskUpdates')}
                                    icon={Bell}
                                />
                                <SettingToggle
                                    label="Milestone Alerts"
                                    description="When milestones are added, edited, or receive media"
                                    checked={settings.notif_milestoneAlerts}
                                    onChange={toggle('notif_milestoneAlerts')}
                                    icon={Bell}
                                />
                                <SettingToggle
                                    label="Team Activity"
                                    description="When teammates upload files or change task statuses"
                                    checked={settings.notif_teamActivity}
                                    onChange={toggle('notif_teamActivity')}
                                    icon={Bell}
                                />
                                <SettingToggle
                                    label="Quiz Mode Reminders"
                                    description="Periodic reminders to review your Milestone Journey quiz"
                                    checked={settings.notif_quizReminders}
                                    onChange={toggle('notif_quizReminders')}
                                    icon={BellOff}
                                    badge="Beta"
                                />
                            </SettingCard>

                            <SettingCard title="🔊 Audio">
                                <SettingToggle
                                    label="Notification Sounds"
                                    description="Play a subtle sound when a new notification arrives"
                                    checked={settings.notif_soundEnabled}
                                    onChange={toggle('notif_soundEnabled')}
                                    icon={settings.notif_soundEnabled ? Volume2 : VolumeX}
                                />
                            </SettingCard>
                        </div>
                    )}

                    {/* ─── ACCOUNT ─────────────────────── */}
                    {section === SECTION.ACCOUNT && (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-200">
                            <SettingCard title="👤 Your Profile">
                                <div className="flex items-center gap-4 mb-6 p-4 bg-gradient-to-r from-primary/5 to-transparent rounded-2xl border border-border/50">
                                    {user?.photoURL ? (
                                        <img src={user.photoURL} alt="Avatar" className="w-16 h-16 rounded-full object-cover border-2 border-primary/20 shadow-md" />
                                    ) : (
                                        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-black text-primary border-2 border-primary/20">
                                            {user?.displayName ? user.displayName.substring(0, 2).toUpperCase() : 'U'}
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-foreground text-base truncate">{user?.displayName || '— No name set —'}</p>
                                        <p className="text-sm text-muted-foreground">{user?.phoneNumber}</p>
                                        {myProfile.bio && (
                                            <p className="text-xs text-muted-foreground/80 mt-1.5 italic line-clamp-2">
                                                "{myProfile.bio}"
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <NavLink
                                    to="/account"
                                    className="flex items-center gap-2 justify-center w-full py-3 px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shadow-md hover:shadow-lg hover:-translate-y-0.5"
                                >
                                    <User className="w-4 h-4" /> Edit Profile & Avatar
                                </NavLink>
                            </SettingCard>

                            <SettingCard title="⚙️ Session Management">
                                <div className="space-y-3">
                                    <button
                                        onClick={handleReset}
                                        className="flex items-center gap-3 w-full text-left px-4 py-3.5 rounded-xl border border-border hover:bg-blue-500/5 hover:border-blue-500/30 transition-all text-sm font-medium text-muted-foreground hover:text-foreground group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                                            <RefreshCw className="w-4 h-4 text-blue-500" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-foreground">Reset All Settings</p>
                                            <p className="text-xs text-muted-foreground">Restore notifications, display & privacy defaults</p>
                                        </div>
                                    </button>
                                    <button
                                        onClick={handleLogout}
                                        className="flex items-center gap-3 w-full text-left px-4 py-3.5 rounded-xl border border-border hover:bg-red-500/5 hover:border-red-500/30 transition-all text-sm font-medium group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center group-hover:bg-red-500/20 transition-colors">
                                            <LogOut className="w-4 h-4 text-red-500" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-red-600 dark:text-red-400">Sign Out</p>
                                            <p className="text-xs text-muted-foreground">End your workspace session</p>
                                        </div>
                                    </button>
                                </div>
                            </SettingCard>
                        </div>
                    )}

                    {/* ─── PRIVACY ─────────────────────── */}
                    {section === SECTION.PRIVACY && (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-200">
                            <SettingCard title="🔒 Visibility & Sharing">
                                <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                                    Control what information is visible to your teammates.
                                </p>
                                <SettingToggle
                                    label="Show Online Status"
                                    description="Let team members see when you are actively using the workspace"
                                    checked={settings.privacy_showOnlineStatus}
                                    onChange={toggle('privacy_showOnlineStatus')}
                                    icon={Eye}
                                />
                                <SettingToggle
                                    label="Share Workload Data"
                                    description="Allow others to see your daily and weekly workload heatmap"
                                    checked={settings.privacy_shareWorkloadData}
                                    onChange={toggle('privacy_shareWorkloadData')}
                                    icon={Shield}
                                />
                                <SettingToggle
                                    label="Allow Followers"
                                    description="Let other workspace members follow your profile activity"
                                    checked={settings.privacy_allowFollowers}
                                    onChange={toggle('privacy_allowFollowers')}
                                    icon={Lock}
                                />
                            </SettingCard>
                        </div>
                    )}

                    {/* ─── ABOUT ───────────────────────── */}
                    {section === SECTION.ABOUT && (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-200">
                            <SettingCard title="ℹ️ Timeline Workspace">
                                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-primary/5 to-transparent rounded-2xl border border-border/50 mb-6">
                                    <img src="/logo.png" alt="Logo" className="w-14 h-14 rounded-2xl shadow-md border border-border/60 object-cover" onError={e => { e.target.style.display = 'none'; }} />
                                    <div>
                                        <p className="font-black text-foreground text-lg tracking-tight">Timeline Workspace</p>
                                        <p className="text-xs text-muted-foreground mt-0.5">Version 1.0.0 · React + Firebase</p>
                                        <p className="text-xs text-muted-foreground">Built for collaborative project management</p>
                                    </div>
                                </div>

                                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Features</h3>
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { label: 'Gantt Timeline', icon: '📅', desc: 'Visualize daily workload' },
                                        { label: 'Task Board', icon: '🗂️', desc: 'Kanban-style management' },
                                        { label: 'Milestone Journey', icon: '🎯', desc: 'Track long-term goals' },
                                        { label: 'Quiz Mode', icon: '🧠', desc: 'Educational reflection' },
                                        { label: 'Team Profiles', icon: '👥', desc: 'Manage team identities' },
                                        { label: 'Media Attachments', icon: '📎', desc: 'Upload photos & docs' },
                                        { label: 'Parallel Universe', icon: '🌐', desc: 'Historical context view' },
                                        { label: 'Dark Mode', icon: '🌙', desc: 'Eye-friendly theming' },
                                    ].map(f => (
                                        <div key={f.label} className="flex items-start gap-2.5 p-3 bg-accent/20 rounded-xl border border-border/50 hover:bg-accent/40 transition-colors">
                                            <span className="text-base mt-0.5">{f.icon}</span>
                                            <div>
                                                <p className="text-xs font-bold text-foreground">{f.label}</p>
                                                <p className="text-[10px] text-muted-foreground">{f.desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </SettingCard>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
