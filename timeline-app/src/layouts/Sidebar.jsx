import { NavLink } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, Map, Settings, Target } from 'lucide-react';

export default function Sidebar() {
    const navItems = [
        { name: 'General Tasks', path: '/', icon: LayoutDashboard },
        { name: 'Task Board', path: '/board', icon: Map },
        { name: 'Daily Timeline', path: '/timeline', icon: CalendarDays },
        { name: 'Milestone Journey', path: '/journey', icon: Target },
    ];

    return (
        <aside className="w-64 border-r border-border bg-card/50 backdrop-blur-xl flex flex-col h-full flex-shrink-0 relative overflow-hidden">
            {/* Decorative Gradient */}
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none"></div>

            <div className="p-6 pb-2 z-10 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold shadow-sm">
                    T
                </div>
                <div>
                    <h2 className="text-lg font-bold tracking-tight text-foreground leading-none">Timeline</h2>
                    <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Workspace</span>
                </div>
            </div>

            <nav className="flex-1 px-4 py-8 space-y-2 z-10">
                <div className="mb-4 px-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Views</p>
                </div>
                {navItems.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 group relative ${isActive
                                ? 'bg-primary/10 text-primary shadow-sm'
                                : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                {/* Active Indicator bar */}
                                {isActive && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary rounded-r-full" />
                                )}
                                <item.icon className={`w-4 h-4 transition-transform duration-200 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                                {item.name}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            <div className="p-4 border-t border-border z-10">
                <button className="flex items-center w-full gap-3 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent/50 rounded-md transition-colors">
                    <Settings className="w-4 h-4" />
                    Settings
                </button>
            </div>
        </aside>
    );
}
