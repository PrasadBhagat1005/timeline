import { useState, useMemo } from 'react';
import useMilestoneStore from '../../store/useMilestoneStore';
import useAuthStore from '../../store/useAuthStore';
import useNotificationStore from '../../store/useNotificationStore';
import { Plus, Target, CalendarDays, MapPin, ChevronRight, Home } from 'lucide-react';
import { format } from 'date-fns';

export default function MilestoneJourney() {
    const { user } = useAuthStore();
    const milestones = useMilestoneStore(state => state.milestones);
    const isLoading = useMilestoneStore(state => state.isLoading);
    const addMilestone = useMilestoneStore(state => state.addMilestone);
    const deleteMilestone = useMilestoneStore(state => state.deleteMilestone);
    const sendNotification = useNotificationStore(state => state.sendNotification);

    const [isCreating, setIsCreating] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'));

    // Drill-down state
    const [zoomLevel, setZoomLevel] = useState('year'); // 'year', 'month', 'day'
    const [selectedYear, setSelectedYear] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(null);

    // Group milestones natively by Year then Month for the strict drill-down aesthetic
    const groupedJourney = useMemo(() => {
        const sorted = [...(milestones || [])].sort((a, b) => new Date(b.date) - new Date(a.date));

        const groups = {};
        sorted.forEach(m => {
            const dateObj = new Date(m.date);
            const yearStr = dateObj.getFullYear().toString();
            const monthStr = dateObj.toLocaleString('default', { month: 'long' });

            if (!groups[yearStr]) groups[yearStr] = {};
            if (!groups[yearStr][monthStr]) groups[yearStr][monthStr] = [];

            groups[yearStr][monthStr].push(m);
        });
        return groups;
    }, [milestones]);

    const handleSub = async (e) => {
        e.preventDefault();
        if (!newTitle) return;
        const newId = await addMilestone({
            title: newTitle,
            date: newDate,
            createdBy: user?.phoneNumber,
            colorHex: '#3B82F6' // Default Blue for nodes
        });

        const userIdentifier = user?.uid || user?.phoneNumber;
        await sendNotification(`${userIdentifier} pinned a new milestone: '${newTitle}'`, userIdentifier, 'journey', newId);

        setIsCreating(false);
        setNewTitle('');
    };

    if (isLoading) {
        return (
            <div className="flex-1 flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
        );
    }

    const availableYears = Object.keys(groupedJourney).sort((a, b) => Number(b) - Number(a));

    return (
        <div className="p-4 sm:p-8 w-full max-w-5xl mx-auto flex flex-col h-full overflow-y-auto custom-scrollbar relative">

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 gap-4 flex-shrink-0 sticky top-0 z-20 bg-background/80 backdrop-blur-md py-4 border-b border-border/50">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
                        <Target className="w-8 h-8 text-primary" />
                        Milestone Journey
                    </h1>

                    {/* Breadcrumbs Navigation */}
                    <div className="flex items-center gap-2 mt-3 text-sm font-semibold text-muted-foreground">
                        <button
                            onClick={() => { setZoomLevel('year'); setSelectedYear(null); setSelectedMonth(null); }}
                            className={`flex items-center gap-1 hover:text-primary transition-colors ${zoomLevel === 'year' ? 'text-primary' : ''}`}
                        >
                            <Home className="w-4 h-4" /> Home
                        </button>

                        {selectedYear && (
                            <>
                                <ChevronRight className="w-4 h-4 opacity-50" />
                                <button
                                    onClick={() => { setZoomLevel('month'); setSelectedMonth(null); }}
                                    className={`hover:text-primary transition-colors ${zoomLevel === 'month' ? 'text-primary' : ''}`}
                                >
                                    {selectedYear}
                                </button>
                            </>
                        )}

                        {selectedMonth && (
                            <>
                                <ChevronRight className="w-4 h-4 opacity-50" />
                                <span className={`text-foreground`}>{selectedMonth}</span>
                            </>
                        )}
                    </div>
                </div>

                <button
                    onClick={() => setIsCreating(true)}
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-full hover:bg-primary/90 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center gap-2 font-medium"
                >
                    <Plus className="w-4 h-4" />
                    Record Milestone
                </button>
            </div>

            {isCreating && (
                <div className="bg-card border border-primary/50 shadow-xl rounded-2xl p-6 mb-10 animate-in slide-in-from-top flex flex-col gap-4">
                    <h3 className="font-bold text-lg">Pin a New Milestone</h3>
                    <form onSubmit={handleSub} className="flex flex-col sm:flex-row gap-4 items-end">
                        <div className="flex-1 w-full">
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 block">Achievement Title</label>
                            <input
                                required
                                type="text"
                                value={newTitle}
                                onChange={e => setNewTitle(e.target.value)}
                                className="w-full bg-accent border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                                placeholder="e.g. Launched Beta App V1"
                            />
                        </div>
                        <div className="w-full sm:w-[200px]">
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 block">Date Achieved</label>
                            <input
                                required
                                type="date"
                                value={newDate}
                                onChange={e => setNewDate(e.target.value)}
                                className="w-full bg-accent border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                            />
                        </div>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => setIsCreating(false)} className="px-5 py-3 rounded-lg text-sm font-bold bg-accent text-muted-foreground hover:bg-accent/80 transition-colors">Cancel</button>
                            <button type="submit" className="px-5 py-3 rounded-lg text-sm font-bold bg-primary text-primary-foreground shadow-md hover:bg-primary/90 transition-colors">Pin the map</button>
                        </div>
                    </form>
                </div>
            )}

            {Object.keys(groupedJourney).length === 0 ? (
                <div className="flex flex-col items-center justify-center p-16 text-center border-2 border-dashed border-border rounded-3xl bg-card/20">
                    <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mb-6 shadow-inner cursor-pointer" onClick={() => setIsCreating(true)}>
                        <MapPin className="w-10 h-10 text-primary opacity-80" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground">The journey begins now.</h3>
                    <p className="text-muted-foreground mt-2 max-w-md">
                        Drop your first pin to start tracking the long-term milestones of your workspace.
                    </p>
                </div>
            ) : (
                <div className="relative pb-20 mt-8">

                    {/* Level 1: YEARS */}
                    {zoomLevel === 'year' && (
                        <div className="flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-300">
                            {availableYears.map(year => (
                                <div
                                    key={year}
                                    onClick={() => { setSelectedYear(year); setZoomLevel('month'); }}
                                    className="group flex flex-col items-center bg-card border border-border/50 hover:border-primary/50 shadow-sm hover:shadow-xl rounded-2xl p-8 cursor-pointer transition-all duration-300 hover:-translate-y-1 relative overflow-hidden"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <h2 className="text-5xl font-black text-foreground group-hover:text-primary tracking-tighter transition-colors">{year}</h2>
                                    <p className="text-muted-foreground font-medium mt-2">
                                        {Object.values(groupedJourney[year]).flat().length} Milestones
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Level 2: MONTHS */}
                    {zoomLevel === 'month' && selectedYear && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in slide-in-from-right-8 duration-300">
                            {Object.entries(groupedJourney[selectedYear]).map(([month, monthMilestones]) => (
                                <div
                                    key={month}
                                    onClick={() => { setSelectedMonth(month); setZoomLevel('day'); }}
                                    className="group flex flex-col items-start bg-card border border-border/50 hover:border-primary/50 shadow-sm hover:shadow-md rounded-2xl p-6 cursor-pointer transition-all duration-300 hover:-translate-y-1 relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -z-10 transition-transform group-hover:scale-110" />
                                    <h3 className="text-2xl font-black text-foreground group-hover:text-primary uppercase tracking-widest transition-colors">{month}</h3>
                                    <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-muted-foreground bg-accent/50 px-3 py-1.5 rounded-full border border-border">
                                        <Target className="w-4 h-4 text-primary" /> {monthMilestones.length} Events
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Level 3: DAYS / EXACT MILESTONES */}
                    {zoomLevel === 'day' && selectedYear && selectedMonth && (
                        <div className="relative pl-6 sm:pl-10 space-y-12 animate-in fade-in slide-in-from-right-8 duration-300">
                            {/* The continuous vertical SVG line connecting everything */}
                            <div className="absolute top-0 bottom-0 left-[34px] sm:left-[50px] w-1 bg-gradient-to-b from-primary via-primary/50 to-transparent rounded-full z-0" />

                            <div className="space-y-6">
                                {groupedJourney[selectedYear][selectedMonth].map(milestone => (
                                    <div key={milestone.id} className="relative flex items-center group">
                                        {/* The individual node dot */}
                                        <div className="absolute -left-[35px] sm:-left-[55px] w-6 h-6 rounded-full bg-background border-[5px] border-primary z-10 transition-transform duration-300 group-hover:scale-125 shadow-[0_0_15px_rgba(59,130,246,0.5)]" />

                                        {/* The Card */}
                                        <div className="bg-card w-full max-w-2xl border border-border/60 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ml-4 relative overflow-hidden flex flex-col hover:border-primary/50">
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -z-10 transition-transform group-hover:scale-110" />

                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-2 text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full uppercase tracking-wider">
                                                    <CalendarDays className="w-3.5 h-3.5" />
                                                    {format(new Date(milestone.date), 'MMMM d, yyyy')}
                                                </div>
                                                <button
                                                    onClick={() => deleteMilestone(milestone.id)}
                                                    className="text-xs font-semibold text-muted-foreground hover:text-destructive transition-colors px-2 py-1 rounded hover:bg-destructive/10"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                            <h4 className="text-lg font-black text-foreground mt-3 transition-colors">{milestone.title}</h4>

                                            <div className="items-center flex mt-4 pt-4 border-t border-border/50">
                                                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground bg-accent/30 rounded-full px-3 py-1.5 border border-border/50">
                                                    <span>Achieved by</span>
                                                    <span className="text-foreground font-bold">{milestone.createdBy === user?.phoneNumber ? 'You' : milestone.createdBy}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
