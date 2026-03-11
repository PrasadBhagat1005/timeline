import { useState, useMemo, useEffect } from 'react';
import useAuthStore from '../../store/useAuthStore';
import useDateStore from '../../store/useDateStore';
import useScheduleStore from '../../store/useScheduleStore';
import useBoardStore from '../../store/useBoardStore';
import useProfileStore from '../../store/useProfileStore';
import { Plus, User2, Edit2 } from 'lucide-react';
import QuickScheduleModal from './QuickScheduleModal';
import TaskModal from '../dashboard/TaskModal';
import { getTimelineBarStyles, timeToPercent } from '../../lib/utils';
import { format, startOfWeek, endOfWeek, isWithinInterval, addDays } from 'date-fns';

export default function TimelineScreen() {
    const { user } = useAuthStore();
    const currentDate = useDateStore(state => state.currentDate);

    const schedules = useScheduleStore(state => state.schedules);
    const isSchedulesLoading = useScheduleStore(state => state.isLoading);

    const boardTasks = useBoardStore(state => state.tasks);
    const isBoardLoading = useBoardStore(state => state.isLoading);

    const profiles = useProfileStore(state => state.profiles);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalData, setModalData] = useState({ assignee: null, date: null, task: null });

    // For editing heavy tasks that originated from the task board
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [selectedBoardTask, setSelectedBoardTask] = useState(null);

    const targetDateISO = format(currentDate, 'yyyy-MM-dd');
    const displayDate = format(currentDate, 'MMMM d, yyyy');

    // Use 24-hour horizontal view for the targeted date
    const hours = Array.from({ length: 24 }, (_, i) => i);

    // Tasks that fall into the single focused day
    const timelineTasks = useMemo(() => {
        const mappedBoardTasks = (boardTasks || []).map(t => ({ ...t, isBoardTask: true }));
        const unifiedTasks = [...(schedules || []), ...mappedBoardTasks];
        return unifiedTasks.filter(t => t.date === targetDateISO);
    }, [schedules, boardTasks, targetDateISO]);

    // Gather tasks for the *entire week* to calculate the Capacity Heatmap
    const weeklyTasks = useMemo(() => {
        const mappedBoardTasks = (boardTasks || []).map(t => ({ ...t, isBoardTask: true }));
        const unifiedTasks = [...(schedules || []), ...mappedBoardTasks];

        const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday start
        const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });

        return unifiedTasks.filter(t => {
            if (!t.date || !t.startTime || !t.endTime) return false;
            const taskDate = new Date(t.date);
            return isWithinInterval(taskDate, { start: weekStart, end: weekEnd });
        });
    }, [schedules, boardTasks, currentDate]);

    // Parse the allowed numbers to generate "Team Avatars" layout
    const envNumbers = import.meta.env.VITE_APPROVED_PHONE_NUMBERS || "";
    let teamList = envNumbers ? envNumbers.split(',').map(n => n.trim()) : [];

    // Safety Net: If the user is authenticated, guarantee their exact formatted number has a row in the Timeline Gantt
    if (user?.phoneNumber && !teamList.includes(user.phoneNumber)) {
        teamList.push(user.phoneNumber);
    }

    // Helper: get a friendly display label from a phone number
    const getDisplayInfo = (phone) => {
        // Current user: use their actual Firebase Auth profile
        if (phone === user?.phoneNumber) {
            return {
                displayName: user.displayName || 'You',
                photoURL: user.photoURL || null,
                initials: user.displayName ? user.displayName.substring(0, 2).toUpperCase() : 'ME'
            };
        }
        // Other users: look them up in the synced profiles map
        const profile = Object.values(profiles).find(p => p.phoneNumber === phone);
        if (profile?.displayName) {
            return {
                displayName: profile.displayName,
                photoURL: profile.photoURL || null,
                initials: profile.displayName.substring(0, 2).toUpperCase()
            };
        }
        // Fallback: format phone nicely e.g. "+91 •••• 8765"
        const digits = phone.replace(/[^0-9]/g, '');
        const last4 = digits.slice(-4);
        const countryCode = phone.startsWith('+') ? phone.split('').slice(0, 3).join('') : '';
        return {
            displayName: countryCode ? `${countryCode} •••• ${last4}` : `••••${last4}`,
            photoURL: null,
            initials: last4.slice(-2)
        };
    };

    // Group tasks by assignee for the Y-Axis and calculate daily & weekly workload
    const groupedTasks = useMemo(() => {
        const groups = teamList.map(member => {
            const memberTasks = timelineTasks.filter(t => t.assignees?.includes(member));
            const memberWeeklyTasks = weeklyTasks.filter(t => t.assignees?.includes(member));

            let totalDailyMinutes = 0;
            memberTasks.forEach(t => {
                const start = timeToPercent(t.startTime);
                const end = timeToPercent(t.endTime);
                if (end > start) totalDailyMinutes += ((end - start) / 100) * 1440;
            });

            let totalWeeklyMinutes = 0;
            memberWeeklyTasks.forEach(t => {
                const start = timeToPercent(t.startTime);
                const end = timeToPercent(t.endTime);
                if (end > start) totalWeeklyMinutes += ((end - start) / 100) * 1440;
            });

            return {
                assignee: member,
                tasks: memberTasks,
                workloadHours: totalDailyMinutes / 60,
                weeklyWorkloadHours: totalWeeklyMinutes / 60,
                displayInfo: getDisplayInfo(member)
            };
        });

        const unassignedTasks = timelineTasks.filter(t => !t.assignees || t.assignees.length === 0);
        if (unassignedTasks.length > 0) {
            groups.push({ assignee: 'Unassigned', tasks: unassignedTasks, workloadHours: 0, weeklyWorkloadHours: 0, displayInfo: null });
        }
        return groups;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timelineTasks, weeklyTasks, teamList, profiles, user]);

    const handleCreateTask = () => {
        setModalData({ assignee: null, date: targetDateISO, task: null });
        setIsModalOpen(true);
    };

    const handleGridClick = (e, assignee, dateIso) => {
        setModalData({ assignee, date: dateIso, task: null });
        setIsModalOpen(true);
    };

    if (isSchedulesLoading || isBoardLoading) {
        return (
            <div className="flex-1 flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-8 w-full max-w-[1600px] mx-auto flex flex-col" style={{ minHeight: '100%' }}>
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

            {/* Gantt Chart Container — 5-day view fits on one screen */}
            <div className="border border-border rounded-xl bg-card flex flex-col relative shadow-sm" style={{ minHeight: 420 }}>
                <div className="flex-1 overflow-x-auto overflow-y-hidden block custom-scrollbar relative">
                    <div className="w-[2120px] min-w-[2120px] flex flex-col min-h-full">
                        {/* Sticky Header Row: Team Member label + 5 dates */}
                        <div className="flex bg-accent/40 border-b border-border z-40 sticky top-0">
                            {/* Sticky left name label */}
                            <div className="w-[200px] min-w-[200px] border-r border-border shrink-0 bg-accent/40 backdrop-blur z-50 p-3 flex items-center shadow-sm sticky left-0">
                                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Team Member</span>
                            </div>
                            {/* 24 Hour Columns wrapper -> allows horizontal scrolling for exactly 1920px */}
                            <div className="flex w-[1920px] min-w-[1920px] shrink-0">
                                {hours.map(h => (
                                    <div
                                        key={h}
                                        className={`w-[80px] min-w-[80px] shrink-0 border-r border-border/50 text-[10px] font-bold flex items-center justify-center h-12 bg-accent/40 text-muted-foreground`}
                                    >
                                        {h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Content Rows */}
                        <div className="flex flex-col pb-10 relative flex-1">
                            {groupedTasks.length === 0 ? (
                                <div className="flex items-center justify-center h-[300px] pointer-events-none z-10">
                                    <p className="text-muted-foreground/60 font-medium">No scheduled tasks on the timeline.</p>
                                </div>
                            ) : (
                                groupedTasks.map((group, index) => (
                                    <div key={group.assignee} className={`flex w-[2120px] min-w-[2120px] border-b border-border/50 hover:bg-accent/10 transition-colors group`}>
                                        {/* Y-Axis Label */}
                                        <div className={`w-[200px] min-w-[200px] border-r border-border shrink-0 group-hover:bg-accent/30 transition-colors p-3 flex items-center gap-3 sticky left-0 z-40 bg-card`}>

                                            {/* Avatar */}
                                            {group.assignee === 'Unassigned' ? (
                                                <div className="w-8 h-8 rounded-full border border-dashed border-border flex items-center justify-center bg-accent text-muted-foreground shrink-0">
                                                    <User2 className="w-4 h-4" />
                                                </div>
                                            ) : group.displayInfo?.photoURL ? (
                                                <img src={group.displayInfo.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-primary/20 shrink-0 object-cover" />
                                            ) : (
                                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary border border-primary/20 shrink-0">
                                                    {group.displayInfo?.initials || '??'}
                                                </div>
                                            )}

                                            <div className="flex flex-col w-full overflow-hidden">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[13px] font-semibold text-foreground truncate">
                                                        {group.assignee === 'Unassigned' ? 'Unassigned' : group.displayInfo?.displayName || group.assignee}
                                                    </span>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setModalData({ assignee: group.assignee, date: targetDateISO, task: null });
                                                            setIsModalOpen(true);
                                                        }}
                                                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-primary/10 hover:text-primary rounded text-muted-foreground transition-all shrink-0"
                                                        title={`Schedule for ${group.assignee}`}
                                                    >
                                                        <Plus className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                                <span className="text-[10px] text-muted-foreground font-medium -mt-1">{group.tasks.length} Task(s)</span>
                                            </div>
                                        </div>

                                        <div className="relative w-[1920px] min-w-[1920px] shrink-0 flex cursor-crosshair border-r border-border" style={{ minHeight: Math.max(72, group.tasks.length * 40 + 16) }}>
                                            {/* Background Hour Lines */}
                                            {hours.map((h) => (
                                                <div
                                                    key={h}
                                                    onClick={(e) => {
                                                        const hStr = h.toString().padStart(2, '0') + ":00";
                                                        setModalData({ assignee: group.assignee, date: targetDateISO, task: { startTime: hStr, title: '' } });
                                                        setIsModalOpen(true);
                                                    }}
                                                    className="w-[80px] shrink-0 border-r border-dashed border-border/40 hover:bg-primary/5 transition-colors h-full"
                                                />
                                            ))}

                                            {/* Absolute Positioned Tasks in 24h space */}
                                            {group.tasks.map((task, i) => {
                                                const pStyle = getTimelineBarStyles(task.startTime || '00:00', task.endTime || '23:59');
                                                // Simple vertical stacking multiplier to avoid overlap if there are many tasks
                                                const topOffset = 8 + (i * 36);
                                                
                                                return (
                                                    <div
                                                        key={task.id}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (task.isBoardTask) {
                                                                setSelectedBoardTask(task);
                                                                setIsTaskModalOpen(true);
                                                            } else {
                                                                setModalData({ assignee: null, date: null, task });
                                                                setIsModalOpen(true);
                                                            }
                                                        }}
                                                        style={{ left: `${pStyle.left}px`, width: `${pStyle.width}px`, top: `${topOffset}px`, height: '28px' }}
                                                        title={`${task.title}\nTime: ${task.startTime || '00:00'} - ${task.endTime || '23:59'}`}
                                                        className={`absolute p-1 sm:px-2 rounded border text-[10px] sm:text-[11px] font-semibold truncate hover:-translate-y-px transition-transform shadow-sm cursor-pointer group/card flex items-center justify-between z-10
                                                        ${task.priority === 'High' ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-300 dark:border-red-800/70' :
                                                                task.priority === 'Medium' ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-800/70' :
                                                                    'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-800/70'}
                                                        `}
                                                    >
                                                        <span className="truncate pr-1">{task.title}</span>
                                                        <Edit2 className="w-3 h-3 opacity-0 group-hover/card:opacity-100 shrink-0 text-current absolute right-1.5" />
                                                    </div>
                                                );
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
                    initialDate={modalData.date || targetDateISO}
                    initialAssignee={modalData.assignee}
                    task={modalData.task}
                    onClose={() => setIsModalOpen(false)}
                />
            )}

            {isTaskModalOpen && (
                <TaskModal
                    isOpen={isTaskModalOpen}
                    initialData={selectedBoardTask}
                    onClose={() => setIsTaskModalOpen(false)}
                />
            )}
        </div>
    );
}
