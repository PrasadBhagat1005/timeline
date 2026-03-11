import { LogOut, Users, Moon, Sun, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import useDateStore from '../store/useDateStore';
import useThemeStore from '../store/useThemeStore';
import { format } from 'date-fns';
import SlothDatePicker from '../components/SlothDatePicker';
import ActivityFeedDropdown from './ActivityFeedDropdown';
import useProfileStore from '../store/useProfileStore';

export default function Header() {
    const { logout, user } = useAuthStore();
    const { currentDate, setDate, setToday } = useDateStore();
    const { theme, toggleTheme } = useThemeStore();
    const profiles = useProfileStore(state => state.profiles);

    // Parse the allowed numbers to generate "Team Avatars"
    const envNumbers = import.meta.env.VITE_APPROVED_PHONE_NUMBERS || "";
    const teamList = envNumbers ? envNumbers.split(',').map(n => n.trim()) : [];

    // Resolve display name from phone number
    const getDisplayName = (phone) => {
        if (phone === user?.phoneNumber && user?.displayName) return user.displayName;
        const match = Object.values(profiles).find(p => p.phoneNumber === phone);
        if (match?.displayName) return match.displayName;
        const digits = phone?.replace(/\D/g, '') || '';
        return digits.length >= 4 ? `User •${digits.slice(-4)}` : phone;
    };

    const getInitials = (name) => {
        const parts = name.trim().split(' ').filter(Boolean);
        return parts.length >= 2
            ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
            : name.substring(0, 2).toUpperCase();
    };

    const handleDateChange = (e) => {
        const rawDate = e.target.value; // YYYY-MM-DD format
        if (rawDate) {
            // Create date adjusted for completely local time parsing to avoid timezone zeroing issues
            const [year, month, day] = rawDate.split('-');
            setDate(new Date(Number(year), Number(month) - 1, Number(day)));
        }
    };

    return (
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-6 flex-shrink-0 shadow-sm z-20 relative">

            {/* Left: Global Date Controls */}
            <div className="flex items-center gap-4 shrink-0">
                <SlothDatePicker />
            </div>

            {/* Right: Team Presence & Profile */}
            <div className="flex items-center gap-6">

                {/* Team Presence */}
                <div className="hidden sm:flex items-center gap-2 border-r border-border pr-6">
                    <Users className="w-4 h-4 text-muted-foreground mr-1" />
                    <div className="flex items-center gap-4">
                        {teamList.map((teamMember, index) => {
                            const isMe = teamMember === user?.phoneNumber;
                            const displayName = getDisplayName(teamMember);
                            const initials = getInitials(displayName);
                            return (
                                <div key={index} className="flex items-center gap-2 py-1 px-2 rounded-full hover:bg-accent/50 transition-colors">
                                    <div
                                        title={isMe ? `${displayName} (You)` : displayName}
                                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm ${isMe
                                            ? 'bg-primary text-primary-foreground ring-2 ring-primary/20'
                                            : 'bg-accent border border-border text-muted-foreground'
                                            }`}
                                    >
                                        {initials}
                                    </div>
                                    <span className="text-sm font-bold text-foreground">
                                        {displayName}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Notification Bell */}
                <div className="flex items-center justify-center border-r border-border pr-6">
                    <ActivityFeedDropdown />
                </div>

                {/* Theme Toggle */}
                <button
                    onClick={toggleTheme}
                    className="flex items-center justify-center w-9 h-9 rounded-full bg-accent/50 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors border border-border"
                    title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
                >
                    {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                </button>

                {/* Account Profile Link */}
                <Link
                    to="/account"
                    className="flex items-center gap-2 text-sm font-semibold text-foreground bg-primary/10 hover:bg-primary/20 px-4 py-1.5 rounded-full transition-colors border border-primary/20"
                >
                    <UserCircle className="w-4 h-4 text-primary" />
                    <span className="hidden sm:inline">Profile</span>
                </Link>

                {/* Current User Action */}
                <button
                    onClick={logout}
                    className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-destructive transition-colors group"
                >
                    <LogOut className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                    <span className="hidden sm:inline">Sign Out</span>
                </button>
            </div>

        </header>
    );
}
