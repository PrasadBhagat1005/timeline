import { X, Sparkles, Palette, FlaskConical, Globe } from 'lucide-react';
import { getParallelEvents } from '../../lib/historyFactEngine';
import { format } from 'date-fns';

export default function ParallelUniversePanel({ milestone, onClose }) {
    if (!milestone) return null;

    const parallelData = getParallelEvents(milestone.date);
    const year = new Date(milestone.date).getFullYear();

    return (
        <div className="absolute right-0 top-0 bottom-0 w-full sm:w-[450px] bg-card/95 backdrop-blur-xl border-l border-border/50 shadow-2xl z-40 flex flex-col animate-in slide-in-from-right-full duration-500 overflow-hidden">

            {/* Header */}
            <div className="p-6 border-b border-border/50 flex items-center justify-between bg-accent/20 sticky top-0 z-10 backdrop-blur-sm">
                <div>
                    <h2 className="text-xl font-black flex items-center gap-2 text-foreground">
                        <Sparkles className="w-5 h-5 text-purple-500" />
                        Parallel Universe
                    </h2>
                    <p className="text-sm text-muted-foreground font-medium mt-1">What else happened in {year}?</p>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 bg-background border border-border/50 rounded-full hover:bg-accent hover:border-border transition-colors shadow-sm"
                >
                    <X className="w-5 h-5 text-muted-foreground" />
                </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-8">

                {/* The Target Milestone Context */}
                <div className="p-5 rounded-2xl bg-primary/10 border border-primary/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -z-10 transition-transform group-hover:scale-110" />
                    <span className="text-[10px] uppercase font-black tracking-widest text-primary mb-2 block">Your Timeline</span>
                    <h3 className="text-lg text-foreground font-bold leading-tight">{milestone.title}</h3>
                    <p className="text-xs text-muted-foreground font-semibold mt-2">{format(new Date(milestone.date), 'MMMM d, yyyy')}</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="h-px bg-border flex-1" />
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest bg-background px-3 py-1 rounded-full border border-border">MeanWhile</span>
                    <div className="h-px bg-border flex-1" />
                </div>

                {/* Parallel Cards */}
                <div className="space-y-4">

                    {/* Science & Tech */}
                    <div className="p-5 rounded-xl bg-card border border-border/50 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group hover:border-blue-500/50">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-bl-full -z-10 transition-transform group-hover:scale-110" />
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                                <FlaskConical className="w-5 h-5" />
                            </div>
                            <h4 className="font-bold text-foreground">Science & Tech</h4>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            {parallelData.science}
                        </p>
                    </div>

                    {/* Art & Culture */}
                    <div className="p-5 rounded-xl bg-card border border-border/50 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group hover:border-rose-500/50">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-bl-full -z-10 transition-transform group-hover:scale-110" />
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-500">
                                <Palette className="w-5 h-5" />
                            </div>
                            <h4 className="font-bold text-foreground">Art & Culture</h4>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            {parallelData.art}
                        </p>
                    </div>

                    {/* World Politics */}
                    <div className="p-5 rounded-xl bg-card border border-border/50 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group hover:border-amber-500/50">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-bl-full -z-10 transition-transform group-hover:scale-110" />
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-500">
                                <Globe className="w-5 h-5" />
                            </div>
                            <h4 className="font-bold text-foreground">World Politics</h4>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            {parallelData.politics}
                        </p>
                    </div>

                </div>
            </div>

        </div>
    );
}
