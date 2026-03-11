import { useState, useRef, useEffect } from 'react';
import { Bell, Check, Info, Target, CalendarDays, Map } from 'lucide-react';
import useNotificationStore from '../store/useNotificationStore';
import useAuthStore from '../store/useAuthStore';
import useProfileStore from '../store/useProfileStore';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export default function ActivityFeedDropdown() {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    const { user } = useAuthStore();
    const notifications = useNotificationStore(state => state.notifications);
    const getUnreadCount = useNotificationStore(state => state.getUnreadCount);
    const markAsRead = useNotificationStore(state => state.markAsRead);
    const markAllAsRead = useNotificationStore(state => state.markAllAsRead);
    const profiles = useProfileStore(state => state.profiles);

    const unreadCount = getUnreadCount(user?.uid || user?.phoneNumber);
    const userIdentifier = user?.uid || user?.phoneNumber;

    // Helper to replace phone numbers in notification messages with actual names
    const formatMessage = (message) => {
        if (!message) return '';
        // Look for typical phone number patterns like "+911234567890" or "911234567890"
        return message.replace(/\+?\d{8,15}/g, (match) => {
            if (match === user?.phoneNumber && user?.displayName) return user.displayName;
            const profileMatch = Object.values(profiles).find(p => p.phoneNumber === match);
            if (profileMatch?.displayName) return profileMatch.displayName;
            // Fallback: format obscure digits if no match
            return `User •${match.slice(-4)}`;
        });
    };

    // Handle click outside to close
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleNotificationClick = async (notif) => {
        if (!notif.readByUids?.includes(userIdentifier)) {
            await markAsRead(notif.id, userIdentifier);
        }
        setIsOpen(false);

        // Routing based on module
        if (notif.targetModule === 'board') {
            navigate('/board');
        } else if (notif.targetModule === 'timeline') {
            navigate('/timeline');
        } else if (notif.targetModule === 'journey') {
            navigate('/journey');
        }
    };

    const getIcon = (module) => {
        switch (module) {
            case 'board': return <Map className="w-4 h-4 text-primary" />;
            case 'timeline': return <CalendarDays className="w-4 h-4 text-amber-500" />;
            case 'journey': return <Target className="w-4 h-4 text-emerald-500" />;
            default: return <Info className="w-4 h-4 text-blue-500" />;
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 rounded-full hover:bg-accent text-muted-foreground transition-colors group focus:outline-none"
                aria-label="Activity Feed"
            >
                <Bell className="w-5 h-5 group-hover:text-foreground transition-colors" />
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-destructive border-2 border-card"></span>
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute top-12 right-0 z-50 w-[340px] bg-card/95 backdrop-blur-xl border border-border/60 shadow-2xl rounded-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 origin-top-right">
                    <div className="flex justify-between items-center p-4 border-b border-border/50 bg-accent/20">
                        <h3 className="font-bold text-sm">Activity Feed</h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={() => markAllAsRead(userIdentifier)}
                                className="text-xs text-primary font-semibold flex items-center gap-1 hover:text-primary/80 transition-colors"
                            >
                                <Check className="w-3 h-3" /> Mark all
                            </button>
                        )}
                    </div>

                    <div className="max-h-[400px] overflow-y-auto custom-scrollbar flex flex-col">
                        {notifications.length === 0 ? (
                            <div className="p-8 text-center text-muted-foreground">
                                <Bell className="w-8 h-8 opacity-20 mx-auto mb-3" />
                                <p className="text-sm font-medium">No recent activity.</p>
                            </div>
                        ) : (
                            notifications.map(notif => {
                                const isRead = notif.readByUids?.includes(userIdentifier);
                                return (
                                    <div
                                        key={notif.id}
                                        onClick={() => handleNotificationClick(notif)}
                                        className={`p-4 border-b border-border/30 hover:bg-accent/40 cursor-pointer transition-colors flex gap-3 relative ${isRead ? 'opacity-70' : 'bg-primary/5'}`}
                                    >
                                        {!isRead && (
                                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full" />
                                        )}
                                        <div className="w-8 h-8 rounded-full bg-card border border-border shadow-sm flex items-center justify-center shrink-0">
                                            {getIcon(notif.targetModule)}
                                        </div>
                                        <div className="flex flex-col flex-1">
                                            <p className="text-sm text-foreground/90 leading-snug">
                                                {formatMessage(notif.message)}
                                            </p>
                                            <span className="text-[10px] text-muted-foreground mt-1 font-medium">
                                                {formatDistanceToNow(new Date(notif.timestamp), { addSuffix: true })}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
