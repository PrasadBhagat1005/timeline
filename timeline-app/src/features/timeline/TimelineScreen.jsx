import { useState, useMemo, useEffect } from 'react';
import useAuthStore from '../../store/useAuthStore';
import useDateStore from '../../store/useDateStore';
import useScheduleStore from '../../store/useScheduleStore';
import { Plus, User2 } from 'lucide-react';
import QuickScheduleModal from './QuickScheduleModal';
import { getTimelineBarStyles, timeToPercent } from '../../lib/utils';
import { format } from 'date-fns';

export default function TimelineScreen() {
    const { user } = useAuthStore();
    const currentDate = useDateStore(state => state.currentDate);
    const tasks = useScheduleStore(state => state.schedules);
    const isLoading = useScheduleStore(state => state.isLoading);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalData, setModalData] = useState({ assignee: null, time: null });
    const [currentTime, setCurrentTime] = useState(new Date());

    // Only update the "Now" line every minute
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const targetDateISO = format(currentDate, 'yyyy-MM-dd');
    const displayDate = format(currentDate, 'MMMM d, yyyy');
    const isToday = targetDateISO === format(new Date(), 'yyyy-MM-dd');
    const nowPercent = isToday ? timeToPercent(format(currentTime, 'HH:mm')) : -1;

    // Only tasks for this day THAT HAVE BOTH a Start and End time appear on the timeline.
    const timelineTasks = useMemo(() => {
        return (tasks || []).filter(t => t.date === targetDateISO && t.startTime && t.endTime);
    }, [tasks, targetDateISO]);

    // Parse the allowed numbers to generate "Team Avatars" layout
    const envNumbers = import.meta.env.VITE_APPROVED_PHONE_NUMBERS || "";
    const teamList = envNumbers ? envNumbers.split(',').map(n => n.trim()) : [];

    // Group tasks by assignee for the Y-Axis and calculate workload
    const groupedTasks = useMemo(() => {
        const groups = teamList.map(member => {
            const memberTasks = timelineTasks.filter(t => t.assignees?.includes(member));

            // Calculate total hours exactly
            let totalMinutes = 0;
            memberTasks.forEach(t => {
                const start = timeToPercent(t.startTime);
                const end = timeToPercent(t.endTime);
                if (end > start) {
                    totalMinutes += ((end - start) / 100) * 1440;
                }
            });
            const workloadHours = totalMinutes / 60;

            return {
                assignee: member,
                tasks: memberTasks,
                workloadHours
            };
        });

        const unassignedTasks = timelineTasks.filter(t => !t.assignees || t.assignees.length === 0);
        if (unassignedTasks.length > 0) {
            groups.push({ assignee: 'Unassigned', tasks: unassignedTasks, workloadHours: 0 });
        }
        return groups;
    }, [timelineTasks, teamList]);

    const handleCreateTask = () => {
        setModalData({ assignee: null, time: null });
        setIsModalOpen(true);
    };

    const handleGridClick = (e, assignee) => {
        // Calculate the relative X coordinate of the click within the row
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const totalWidth = rect.width;

        // Map the X pixel coordinate to a 24-hour time block
        const percentage = clickX / totalWidth;
        const clickedHour = Math.floor(percentage * 24);

        // Format to HH:00
        const formattedTime = `${clickedHour.toString().padStart(2, '0')}:00`;

        setModalData({ assignee, time: formattedTime });
        setIsModalOpen(true);
    };

    // Generate 24 hours of column markers
    const hours = Array.from({ length: 24 }, (_, i) => i);

    if (isLoading) {
        return (
            <div className="flex-1 flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-8 w-full max-w-[1600px] mx-auto overflow-hidden flex flex-col h-full">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 flex-shrink-0">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Team Schedule Gantt</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Visualizing workload for <span className="font-semibold text-foreground">{displayDate}</span>
                    </p>
                </div>

                <button
                    onClick={handleCreateTask}
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors flex items-center gap-2 font-medium shadow-sm"
                >
                    <Plus className="w-4 h-4" />
                    Schedule Task
                </button>
            </div>

            {/* Gantt Chart Container */}
            <div className="flex-1 border border-border rounded-xl bg-card overflow-hidden flex flex-col relative shadow-sm min-h-[500px]">
                {/* Scrollable Area Wrapping Both Header and Content */}
                <div className="flex-1 overflow-auto custom-scrollbar relative">
                    <div className="min-w-[1440px] sm:min-w-full flex flex-col relative min-h-full">
                        {/* Header Row: Blank top-left corner + 24 Hour timeline */}
                        <div className="flex bg-accent/40 border-b border-border z-30 sticky top-0">
                            <div className="w-[200px] border-r border-border shrink-0 bg-accent/40 backdrop-blur z-40 p-3 flex items-center shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] sticky left-0">
                                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Team Member</span>
                            </div>
                            <div className="flex-1 flex relative">
                                {hours.map(hour => (
                                    <div key={hour} className="flex-1 border-r border-border/50 text-[10px] text-muted-foreground font-semibold flex items-center justify-center relative min-w-[60px] h-12 bg-accent/40">
                                        {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Content Rows */}
                        <div className="flex flex-col pb-10 relative flex-1">
                            {/* Background Grid Lines (Span full height behind rows) */}
                            <div className="absolute top-0 bottom-0 left-[200px] right-0 flex pointer-events-none z-0">
                                {hours.map(hour => (
                                    <div key={hour} className="flex-1 border-r border-dashed border-border/30 h-full min-w-[60px]" />
                                ))}
                            </div>

                            {/* "Now" Vertical Marker */}
                            {isToday && nowPercent >= 0 && (
                                <div
                                    className="absolute top-0 bottom-0 w-px bg-blue-500 z-30 pointer-events-none border-l border-dashed border-blue-500"
                                    style={{ left: `calc(200px + ${nowPercent}% * calc(100% - 200px) / 100)` }}
                                >
                                    <div className="absolute -top-3 -translate-x-1/2 bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md whitespace-nowrap">
                                        {format(currentTime, 'HH:mm')}
                                    </div>
                                    {/* Pulsing dot at the bottom of the line (optional visual flair) */}
                                    <div className="absolute bottom-4 -translate-x-1/2 w-2 h-2 rounded-full bg-blue-500 animate-ping" />
                                </div>
                            )}

                            {groupedTasks.length === 0 ? (
                                <div className="flex items-center justify-center h-[300px] pointer-events-none z-10">
                                    <p className="text-muted-foreground/60 font-medium">No scheduled tasks on the timeline today.</p>
                                </div>
                            ) : (
                                groupedTasks.map((group, index) => (
                                    <div key={group.assignee} className="flex border-b border-border/50 hover:bg-accent/10 transition-colors group relative z-10">
                                        {/* Y-Axis Label */}
                                        <div className="w-[200px] border-r border-border shrink-0 bg-card group-hover:bg-accent/30 transition-colors p-3 flex items-center gap-3 sticky left-0 z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">

                                            {/* Workload Heatmap Dot */}
                                            <div
                                                className={`w-2 h-2 rounded-full shrink-0 shadow-sm ${group.workloadHours > 8 ? 'bg-red-500' :
                                                    group.workloadHours > 5 ? 'bg-amber-500' :
                                                        'bg-green-500'
                                                    }`}
                                                title={`Workload: ${group.workloadHours.toFixed(1)} hrs`}
                                            />

                                            {group.assignee === 'Unassigned' ? (
                                                <div className="w-8 h-8 rounded-full border border-dashed border-border flex items-center justify-center bg-accent text-muted-foreground">
                                                    <User2 className="w-4 h-4" />
                                                </div>
                                            ) : (
                                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary border border-primary/20 shrink-0">
                                                    {group.assignee.replace(/[^0-9]/g, '').slice(-2)}
                                                </div>
                                            )}
                                            <div className="flex flex-col w-full overflow-hidden">
                                                <span className="text-[13px] font-semibold text-foreground truncate">{group.assignee === 'Unassigned' ? 'Unassigned' : group.assignee === user?.phoneNumber ? 'You' : group.assignee}</span>
                                                <span className="text-[10px] text-muted-foreground font-medium">{group.tasks.length} Task(s)</span>
                                            </div>
                                        </div>

                                        {/* Row Data */}
                                        <div
                                            className="flex-1 relative min-h-[72px] py-1 cursor-crosshair hover:bg-primary/5"
                                            onClick={(e) => handleGridClick(e, group.assignee)}
                                        >
                                            {group.tasks.map(task => {
                                                const style = getTimelineBarStyles(task.startTime, task.endTime);
                                                return (
                                                    <div
                                                        key={task.id}
                                                        className={`absolute top-2 bottom-2 rounded-lg border 
                                                        cursor-pointer hover:ring-2 hover:ring-primary hover:z-30 transition-all 
                                                        flex flex-col items-start justify-center px-3 overflow-hidden shadow-sm hover:shadow-md group/card
                                                        ${task.priority === 'High' ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800' :
                                                                task.priority === 'Medium' ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800' :
                                                                    'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'}
                                                      `}
                                                        style={style}
                                                        title={`${task.title} (${task.startTime} - ${task.endTime})`}
                                                        onClick={(e) => e.stopPropagation()} // Prevent triggering grid click when clicking a task
                                                    >
                                                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${task.priority === 'High' ? 'bg-red-500' : task.priority === 'Medium' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                                                        <span className="font-semibold text-[11px] truncate leading-tight ml-1 w-full">{task.title}</span>
                                                        <span className="text-[9px] font-medium opacity-80 truncate ml-1 w-full hidden sm:block">
                                                            {task.startTime} - {task.endTime}
                                                        </span>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {isModalOpen && (
                <QuickScheduleModal
                    isOpen={isModalOpen}
                    initialDate={targetDateISO}
                    initialAssignee={modalData.assignee}
                    initialTime={modalData.time}
                    onClose={() => setIsModalOpen(false)}
                />
            )}
        </div>
    );
}
