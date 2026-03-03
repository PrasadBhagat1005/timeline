import { LogOut, CalendarIcon, Users } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import useDateStore from '../store/useDateStore';
import { format } from 'date-fns';
import SlothDatePicker from '../components/SlothDatePicker';
import ActivityFeedDropdown from './ActivityFeedDropdown';

export default function Header() {
    const { logout, user } = useAuthStore();
    const { currentDate, setDate, setToday } = useDateStore();

    // Parse the allowed numbers to generate "Team Avatars"
    const envNumbers = import.meta.env.VITE_APPROVED_PHONE_NUMBERS || "";
    const teamList = envNumbers ? envNumbers.split(',').map(n => n.trim()) : [];

    // Convert a phone string to a cool 2-letter avatar if possible, or just digits
    const getInitials = (phone) => {
        if (!phone) return "?";
        // Strip "+" and take the last 2 digits for a pseudo-avatar
        const digits = phone.replace(/[^0-9]/g, '');
        return digits.slice(-2);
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
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-6 flex-shrink-0 shadow-sm z-20">

            {/* Left: Global Date Controls */}
            <div className="flex items-center gap-4">
                <SlothDatePicker />
            </div>

            {/* Right: Team Presence & Profile */}
            <div className="flex items-center gap-6">

                {/* Team Presence (The Shared Group) */}
                <div className="hidden sm:flex items-center gap-2 border-r border-border pr-6">
                    <Users className="w-4 h-4 text-muted-foreground mr-1" />
                    <div className="flex -space-x-2">
                        {teamList.map((teamMember, index) => {
                            const isMe = teamMember === user?.phoneNumber;
                            return (
                                <div
                                    key={index}
                                    title={isMe ? `${teamMember} (You)` : teamMember}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold border-2 border-card shadow-sm transition-transform hover:scale-110 cursor-help ${isMe
                                        ? 'bg-primary text-primary-foreground ring-2 ring-primary/20 ring-offset-2 ring-offset-background z-10'
                                        : 'bg-accent text-muted-foreground'
                                        }`}
                                >
                                    {getInitials(teamMember)}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Module 7: The Bell */}
                <div className="flex items-center justify-center border-r border-border pr-6">
                    <ActivityFeedDropdown />
                </div>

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
