import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import useBoardStore from '../../store/useBoardStore';
import useProfileStore from '../../store/useProfileStore';
import { Plus, ListTodo, LayoutGrid, Settings2, MoreHorizontal, User2 } from 'lucide-react';
import GlobalSearch from '../../layouts/GlobalSearch';
import TaskModal from './TaskModal';
import AuditTrailSidebar from './AuditTrailSidebar';
import { format } from 'date-fns';

export default function DashboardScreen() {
    const { user } = useAuthStore();
    const tasks = useBoardStore(state => state.tasks);
    const isLoading = useBoardStore(state => state.isLoading);
    const { getDisplayName = (phone) => phone || 'Unknown', getProfile = () => null, getInitials = () => '' } = useProfileStore();
    const navigate = useNavigate();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [selectedAuditTask, setSelectedAuditTask] = useState(null);

    const handleCreateTask = () => {
        setEditingTask(null);
        setIsModalOpen(true);
    };

    const handleEditTask = (task) => {
        setEditingTask(task);
        setIsModalOpen(true);
    };

    if (isLoading) {
        return (
            <div className="flex-1 flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-8 w-full max-w-7xl mx-auto h-full flex flex-col overflow-hidden">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4 flex-shrink-0">
                <div className="flex items-center gap-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-foreground">Active Tasks</h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Manage and track all ongoing project work.
                        </p>
                    </div>

                    {/* View Switcher inspired by Tasks Management UI */}
                    <div className="hidden sm:flex bg-accent/50 p-1 rounded-lg border border-border/60">
                        <button className="flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-semibold bg-background shadow-sm text-foreground">
                            <ListTodo className="w-4 h-4" /> Table
                        </button>
                        <button
                            onClick={() => navigate('/board')}
                            className="flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-background/50 transition-colors"
                        >
                            <LayoutGrid className="w-4 h-4" /> Board
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button className="p-2.5 rounded-md border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shadow-sm">
                        <Settings2 className="w-4 h-4" />
                    </button>
                    <button
                        onClick={handleCreateTask}
                        className="bg-primary text-primary-foreground px-4 py-2.5 rounded-md hover:bg-primary/90 transition-all flex items-center gap-2 font-semibold shadow-sm hover:shadow-md"
                    >
                        <Plus className="w-4 h-4" />
                        Create Task
                    </button>
                </div>
            </div>

            {/* Search Bar Container */}
            <div className="mb-6 flex justify-center w-full">
                <div className="w-full max-w-xl">
                    <GlobalSearch />
                </div>
            </div>

            {/* Table Container */}
            <div className="flex-1 overflow-auto custom-scrollbar bg-card border border-border rounded-xl shadow-sm relative">

                {tasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center p-8">
                        <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mb-4 text-primary bg-primary/10">
                            <ListTodo className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-foreground">Your table is clean</h3>
                        <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                            There are currently no active tasks. Create a new task to get the team started.
                        </p>
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b border-border/80">
                                <th className="py-4 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider w-[35%]">Tasks</th>
                                <th className="py-4 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Subtasks</th>
                                <th className="py-4 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Priority</th>
                                <th className="py-4 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Assigned to</th>
                                <th className="py-4 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Due Date</th>
                                <th className="py-4 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Status</th>
                                <th className="py-4 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider w-10"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {tasks.filter(t => t.status !== 'Done').map(task => {
                                // Calculate subtask progress
                                let progressPercent = 0;
                                if (task.subtasks?.length > 0) {
                                    const completed = task.subtasks.filter(s => s.isCompleted).length;
                                    progressPercent = Math.round((completed / task.subtasks.length) * 100);
                                }

                                // Status Badge styling
                                let statusBg = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
                                if (task.status === "Done") statusBg = "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400";
                                else if (task.status === "In Progress") statusBg = "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400";
                                else if (task.status === "Review") statusBg = "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400";
                                else if (task.status === "To Do") statusBg = "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400";

                                // Priority Badge styling
                                let prioBg = "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
                                let edgeColor = "border-transparent";
                                if (task.priority === "High") {
                                    prioBg = "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400";
                                    edgeColor = "border-red-500";
                                }
                                else if (task.priority === "Medium") {
                                    prioBg = "bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400";
                                    edgeColor = "border-amber-500";
                                }

                                return (
                                    <tr
                                        key={task.id}
                                        className={`hover: bg - accent / 40 group transition - colors relative cursor - pointer border - l - 4 ${edgeColor} `}
                                        onClick={() => handleEditTask(task)}
                                    >
                                        <td className="py-4 px-6">
                                            <div className="flex items-center gap-3">
                                                <div className="flex flex-col">
                                                    <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">{task.title}</span>
                                                    {task.historyFeed?.length > 0 && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setSelectedAuditTask(task); }}
                                                            className="text-[10px] text-muted-foreground font-medium hover:text-primary mt-0.5 flex items-center gap-1 w-fit"
                                                        >
                                                            {task.historyFeed.length} updates
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        {/* Subtasks bar */}
                                        <td className="py-4 px-6">
                                            {task.subtasks?.length > 0 ? (
                                                <div className="flex items-center gap-2 max-w-[120px]" title={`${progressPercent}% `}>
                                                    <div className="h-1.5 flex-1 bg-accent rounded-full overflow-hidden">
                                                        <div
                                                            className={`h - full rounded - full transition - all duration - 500 ${progressPercent === 100 ? 'bg-green-500' : 'bg-primary'} `}
                                                            style={{ width: `${progressPercent}% ` }}
                                                        />
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground/40 text-xs">—</span>
                                            )}
                                        </td>

                                        {/* Priority */}
                                        <td className="py-4 px-6">
                                            <span className={`px - 2 py - 0.5 rounded text - [11px] font - bold tracking - wide uppercase ${prioBg} `}>
                                                {task.priority || "Normal"}
                                            </span>
                                        </td>

                                        {/* Assigned To — shows real name */}
                                        <td className="py-4 px-6">
                                            {task.assignees?.length > 0 ? (
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    {task.assignees.slice(0, 2).map((a, i) => {
                                                        const name = getDisplayName(a);
                                                        const initials = getInitials(name);
                                                        const firstName = name.split(' ')[0];
                                                        const profileData = getProfile(a);

                                                        return (
                                                            <div key={i} className="flex items-center gap-1.5" title={a}>
                                                                {profileData && profileData.photoURL ? (
                                                                    <img src={profileData.photoURL} alt={firstName} className="h-6 w-6 rounded-full object-cover border border-border shadow-sm shrink-0" />
                                                                ) : (
                                                                    <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-bold text-primary border border-primary/20 shrink-0">
                                                                        {initials}
                                                                    </div>
                                                                )}
                                                                <span className="text-xs font-medium text-foreground">{firstName}</span>
                                                            </div>
                                                        );
                                                    })}
                                                    {task.assignees.length > 2 && (
                                                        <span className="text-xs text-muted-foreground">+{task.assignees.length - 2}</span>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="h-6 w-6 rounded-full border border-dashed border-border flex items-center justify-center text-muted-foreground/50 bg-accent/20">
                                                    <User2 className="w-3 h-3" />
                                                </div>
                                            )}
                                        </td>

                                        {/* Due Date */}
                                        <td className="py-4 px-6">
                                            {task.date ? (
                                                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                                                    {format(new Date(task.date), 'MMM d, yyyy')}
                                                </span>
                                            ) : (
                                                <span className="text-muted-foreground/40 text-xs">—</span>
                                            )}
                                        </td>

                                        {/* Status */}
                                        <td className="py-4 px-6">
                                            <span className={`px - 2 py - 1 rounded - md text - xs font - bold flex items - center gap - 1.5 w - fit ${statusBg} `}>
                                                {task.status}
                                            </span>
                                        </td>

                                        {/* Actions */}
                                        <td className="py-4 px-6 text-right">
                                            <button className="text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                                                <MoreHorizontal className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Task Modals */}
            {isModalOpen && (
                <TaskModal
                    isOpen={isModalOpen}
                    initialData={editingTask}
                    onClose={() => setIsModalOpen(false)}
                />
            )}

            {selectedAuditTask && (
                <>
                    <div
                        className="fixed inset-0 bg-background/50 backdrop-blur-sm z-40 transition-opacity"
                        onClick={() => setSelectedAuditTask(null)}
                    />
                    <AuditTrailSidebar
                        task={selectedAuditTask}
                        onClose={() => setSelectedAuditTask(null)}
                    />
                </>
            )}
        </div>
    );
}
