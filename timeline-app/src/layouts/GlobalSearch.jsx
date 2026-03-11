import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, CalendarDays, Target, Map, Loader2 } from 'lucide-react';
import useBoardStore from '../store/useBoardStore';
import useScheduleStore from '../store/useScheduleStore';
import useMilestoneStore from '../store/useMilestoneStore';

const ICONS = {
    board: <Map className="w-3.5 h-3.5 text-primary" />,
    timeline: <CalendarDays className="w-3.5 h-3.5 text-amber-500" />,
    milestone: <Target className="w-3.5 h-3.5 text-emerald-500" />,
};

const BADGES = {
    board: { label: 'Task', color: 'bg-primary/10 text-primary' },
    timeline: { label: 'Scheduled', color: 'bg-amber-500/10 text-amber-600' },
    milestone: { label: 'Milestone', color: 'bg-emerald-500/10 text-emerald-600' },
};

export default function GlobalSearch() {
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const inputRef = useRef(null);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    const boardTasks = useBoardStore(state => state.tasks) || [];
    const schedules = useScheduleStore(state => state.schedules) || [];
    const milestones = useMilestoneStore(state => state.milestones) || [];

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Keyboard shortcut: Ctrl + K or Cmd + K
    useEffect(() => {
        const handleKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                inputRef.current?.focus();
                setIsOpen(true);
            }
            if (e.key === 'Escape') {
                setIsOpen(false);
                setQuery('');
                inputRef.current?.blur();
            }
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, []);

    // Build a unified searchable dataset
    const allItems = useMemo(() => {
        const board = boardTasks.map(t => ({
            id: t.id,
            title: t.title || '',
            description: t.description || '',
            meta: t.status || '',
            type: 'board',
            route: '/board',
        }));

        const timeline = schedules.map(t => ({
            id: t.id,
            title: t.title || '',
            description: t.description || '',
            meta: t.date || '',
            type: 'timeline',
            route: '/timeline',
        }));

        const ms = milestones.map(m => ({
            id: m.id,
            title: m.title || m.name || '',
            description: m.description || '',
            meta: m.year || '',
            type: 'milestone',
            route: '/journey',
        }));

        return [...board, ...timeline, ...ms];
    }, [boardTasks, schedules, milestones]);

    const results = useMemo(() => {
        if (!query.trim()) return [];
        const q = query.toLowerCase();
        return allItems
            .filter(item =>
                item.title.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                String(item.meta).toLowerCase().includes(q)
            )
            .slice(0, 10);
    }, [query, allItems]);

    const handleSelect = (item) => {
        navigate(item.route);
        setIsOpen(false);
        setQuery('');
    };

    const handleFocus = () => setIsOpen(true);

    return (
        <div ref={dropdownRef} className="relative w-full max-w-sm">
            {/* Search Input */}
            <div className={`flex items-center gap-2 px-3 h-9 rounded-xl border transition-all duration-200 bg-accent/40 ${isOpen || query ? 'border-primary/60 ring-2 ring-primary/20 bg-background' : 'border-border hover:border-border/80'}`}>
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setIsOpen(true); }}
                    onFocus={handleFocus}
                    placeholder="Search tasks… (Ctrl+K)"
                    className="flex-1 bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground/60"
                />
                {query && (
                    <button onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="text-muted-foreground hover:text-foreground transition-colors">
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
                {!query && (
                    <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono font-bold text-muted-foreground border border-border rounded bg-accent">
                        ⌘K
                    </kbd>
                )}
            </div>

            {/* Results Dropdown */}
            {isOpen && query.trim() && (
                <div className="absolute top-11 left-0 right-0 z-[100] bg-card/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                    {results.length === 0 ? (
                        <div className="py-8 text-center text-muted-foreground">
                            <Search className="w-7 h-7 mx-auto mb-2 opacity-20" />
                            <p className="text-sm font-medium">No results for "{query}"</p>
                            <p className="text-xs opacity-60 mt-1">Try a different keyword</p>
                        </div>
                    ) : (
                        <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                            <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{results.length} result{results.length > 1 ? 's' : ''}</p>
                            {results.map((item) => {
                                const badge = BADGES[item.type];
                                return (
                                    <button
                                        key={`${item.type}-${item.id}`}
                                        onClick={() => handleSelect(item)}
                                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors text-left border-b border-border/20 last:border-0 group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                            {ICONS[item.type]}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-foreground truncate">{item.title}</p>
                                            {item.description && (
                                                <p className="text-xs text-muted-foreground truncate mt-0.5">{item.description}</p>
                                            )}
                                        </div>
                                        <div className="flex flex-col items-end gap-1 shrink-0">
                                            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${badge.color}`}>{badge.label}</span>
                                            {item.meta && <span className="text-[9px] text-muted-foreground">{item.meta}</span>}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
