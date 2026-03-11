import { useMemo, useState, useEffect } from 'react';
import useBoardStore from '../../store/useBoardStore';
import { Network, AlertCircle, Lock, MessageSquare, Clock, CheckSquare, Paperclip, User2 } from 'lucide-react';
import { format } from 'date-fns';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import useAuthStore from '../../store/useAuthStore';
import useNotificationStore from '../../store/useNotificationStore';
import useProfileStore from '../../store/useProfileStore';
import AuditTrailSidebar from '../dashboard/AuditTrailSidebar';

export default function TaskBoard() {
    // We reuse the central tasks array, but organize it into Kanban columns
    const tasks = useBoardStore(state => state.tasks);
    const isLoading = useBoardStore(state => state.isLoading);
    const updateTask = useBoardStore(state => state.updateTask);
    const sendNotification = useNotificationStore(state => state.sendNotification);
    const profiles = useProfileStore(state => state.profiles);
    const { user } = useAuthStore();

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

    const [isBrowser, setIsBrowser] = useState(false);
    const [selectedAuditTask, setSelectedAuditTask] = useState(null);

    useEffect(() => {
        setIsBrowser(true);
    }, []);

    const columns = useMemo(() => {
        const board = {
            'To-Do': [],
            'In Progress': [],
            'Review': [],
            'Done': []
        };

        (tasks || []).forEach(task => {
            // Map old 'Todo' to 'To-Do'
            const statusKey = task.status === 'Todo' ? 'To-Do' : task.status;

            if (board[statusKey]) {
                board[statusKey].push(task);
            } else {
                board['To-Do'].push(task); // Fallback
            }
        });

        return board;
    }, [tasks]);

    const onDragEnd = async (result) => {
        const { source, destination, draggableId } = result;

        // Dropped outside the list
        if (!destination) return;

        // Dropped in the same spot
        if (
            source.droppableId === destination.droppableId &&
            source.index === destination.index
        ) {
            return;
        }

        // The user moved a task to a new status column
        if (source.droppableId !== destination.droppableId) {
            try {
                // Instantly update the backend. Our global state listener will handle UI re-render.
                await updateTask(draggableId, { status: destination.droppableId });

                // Blast the notification
                const userIdentifier = user?.uid || user?.phoneNumber;
                const task = tasks.find(t => t.id === draggableId);
                const title = task?.title || 'a task';
                await sendNotification(`${userIdentifier} moved '${title}' to ${destination.droppableId}`, userIdentifier, 'board', draggableId);

            } catch (error) {
                console.error("Failed to update task status during drag and drop", error);
            }
        }
    };

    if (isLoading) {
        return (
            <div className="flex-1 flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
        );
    }

    if (!isBrowser) {
        return null; // Prevents React 18 StrictMode hydration mismatch causing DragDropContext to fail
    }

    return (
        <div className="p-4 sm:p-8 max-w-7xl mx-auto w-full h-[calc(100vh-80px)] overflow-hidden flex flex-col">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 flex-shrink-0">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
                        <Network className="w-8 h-8 text-primary" />
                        Task Board
                    </h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Collaborative Multi-Day Task Management
                    </p>
                </div>

            </div>

            {/* Kanban Columns */}
            <DragDropContext onDragEnd={onDragEnd}>
                <div className="flex-1 flex gap-6 overflow-x-auto pb-4 custom-scrollbar">
                    {Object.entries(columns).map(([colName, colTasks]) => (
                        <div key={colName} className="flex-shrink-0 w-[350px] flex flex-col bg-accent/20 rounded-xl p-3 border border-border/50">
                            <div className="flex justify-between items-center mb-4 px-2">
                                <h3 className="font-semibold text-foreground tracking-tight flex items-center gap-2">
                                    {colName === 'To-Do' ? <div className="w-2 h-2 rounded-full bg-slate-400" /> :
                                        colName === 'In Progress' ? <div className="w-2 h-2 rounded-full bg-blue-500" /> :
                                            colName === 'Review' ? <div className="w-2 h-2 rounded-full bg-amber-500" /> :
                                                <div className="w-2 h-2 rounded-full bg-green-500" />}
                                    {colName}
                                </h3>
                                <span className="bg-background text-muted-foreground text-xs font-bold px-2.5 py-1 rounded-md border border-border shadow-sm">
                                    {colTasks.length}
                                </span>
                            </div>

                            <Droppable droppableId={colName}>
                                {(provided, snapshot) => (
                                    <div
                                        {...provided.droppableProps}
                                        ref={provided.innerRef}
                                        className={`flex-1 overflow-y-auto overflow-x-hidden space-y-3 custom-scrollbar px-1 transition-colors rounded-lg min-h-[150px] ${snapshot.isDraggingOver ? 'bg-accent/40 bg-opacity-50' : ''}`}
                                    >
                                        {colTasks.length === 0 ? (
                                            <div className="border border-dashed border-border rounded-lg p-6 flex flex-col items-center justify-center text-center opacity-70 mt-2 pointer-events-none">
                                                <AlertCircle className="w-6 h-6 text-muted-foreground mb-2" />
                                                <span className="text-xs text-muted-foreground">Drop tasks here</span>
                                            </div>
                                        ) : (
                                            colTasks.map((task, index) => (
                                                <Draggable key={task.id} draggableId={task.id} index={index}>
                                                    {(provided, snapshot) => (
                                                        <div
                                                            ref={provided.innerRef}
                                                            {...provided.draggableProps}
                                                            {...provided.dragHandleProps}
                                                            style={{
                                                                ...provided.draggableProps.style,
                                                                opacity: snapshot.isDragging ? 0.95 : 1
                                                            }}
                                                            className={`bg-card p-4 rounded-xl border relative overflow-hidden flex flex-col min-h-[160px] ${snapshot.isDragging ? 'border-primary shadow-2xl scale-[1.03] z-50 ring-1 ring-primary/20' : 'border-border/60 shadow-sm'} hover:shadow-md hover:border-primary/40 transition-all cursor-grab active:cursor-grabbing group`}
                                                        >
                                                            {/* Top Accent line based on priority */}
                                                            <div className={`absolute top-0 left-0 right-0 h-1 ${task.priority === 'High' ? 'bg-gradient-to-r from-red-500 to-rose-400' : task.priority === 'Medium' ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-slate-400 to-slate-300'}`} />

                                                            {/* Cover Image */}
                                                            {task.image && (
                                                                <div className="w-full h-28 mb-3 mt-1 rounded-md overflow-hidden shrink-0 border border-border/50 bg-accent/10 relative group-hover:shadow-sm transition-all">
                                                                    <img src={task.image} alt={task.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" />
                                                                </div>
                                                            )}

                                                            {/* Header row: Priority, Lock, Date */}
                                                            <div className={`flex justify-between items-start mb-3 ${!task.image ? 'mt-1' : ''}`}>
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${task.priority === 'High' ? 'bg-red-500/10 text-red-600 dark:text-red-400' : task.priority === 'Medium' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}`}>
                                                                        {task.priority || 'Normal'}
                                                                    </span>
                                                                    {task.blockedBy?.length > 0 && (
                                                                        <div className="flex items-center gap-1 bg-destructive/10 text-destructive px-1.5 py-0.5 rounded-md text-[10px] font-bold" title={`Blocked by ${task.blockedBy.length} task(s)`}>
                                                                            <Lock className="w-3 h-3" />
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                <div className="flex items-center text-[10px] font-semibold text-muted-foreground bg-accent/50 group-hover:bg-accent px-2 py-1 rounded-md transition-colors">
                                                                    {task.date ? format(new Date(task.date), 'MMM d') : 'No Date'}
                                                                </div>
                                                            </div>

                                                            {/* Title block */}
                                                            <h4 className="font-semibold text-foreground text-[13px] leading-snug mb-1 group-hover:text-primary transition-colors line-clamp-2">
                                                                {task.title}
                                                            </h4>
                                                            {task.description && (
                                                                <p className="text-[11px] text-muted-foreground line-clamp-2 mb-3 leading-relaxed">
                                                                    {task.description}
                                                                </p>
                                                            )}

                                                            <div className="flex-1" /> {/* Spacer */}

                                                            {/* Metadata icons row */}
                                                            <div className="flex items-center justify-between gap-3 mb-3">
                                                                {task.subtasks?.length > 0 ? (() => {
                                                                    const completed = task.subtasks.filter(s => s.isCompleted).length;
                                                                    const total = task.subtasks.length;
                                                                    const percent = Math.round((completed / total) * 100);
                                                                    return (
                                                                        <div className="flex items-center gap-1.5 flex-1" title={`${completed}/${total} Subtasks`}>
                                                                            <CheckSquare className="w-3.5 h-3.5 text-muted-foreground" />
                                                                            <div className="h-1.5 bg-accent rounded-full flex-1 overflow-hidden relative">
                                                                                <div className="absolute top-0 left-0 bottom-0 bg-primary transition-all duration-300 rounded-full" style={{ width: `${percent}%` }} />
                                                                            </div>
                                                                            <span className="text-[10px] font-medium text-muted-foreground shrink-0">{completed}/{total}</span>
                                                                        </div>
                                                                    );
                                                                })() : <div className="flex-1" />}

                                                                <div className="flex items-center gap-2.5 shrink-0">
                                                                    {task.attachments?.length > 0 && (
                                                                        <div className="flex gap-1 items-center text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors">
                                                                            <Paperclip className="w-3.5 h-3.5" />
                                                                            <span>{task.attachments.length}</span>
                                                                        </div>
                                                                    )}
                                                                    <div
                                                                        onClick={(e) => { e.stopPropagation(); setSelectedAuditTask(task); }}
                                                                        className="flex gap-1 items-center text-[10px] font-medium text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                                                                        title="View Audit Trail & Comments"
                                                                    >
                                                                        <MessageSquare className="w-3.5 h-3.5" />
                                                                        <span>{(task.historyFeed || []).length}</span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Footer: Assignees */}
                                                            <div className="flex items-center justify-between border-t border-border/50 pt-3 mt-auto">
                                                                <span className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground/70">Assignees</span>
                                                                {task.assignees?.length > 0 ? (
                                                                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                                                        {task.assignees.slice(0, 2).map((a, i) => {
                                                                            const name = getDisplayName(a);
                                                                            const initials = getInitials(name);
                                                                            const firstName = name.split(' ')[0];
                                                                            return (
                                                                                <div key={i} className="flex items-center gap-1 bg-accent/40 rounded-full pr-2 pl-0.5 py-0.5 border border-border/50" title={a}>
                                                                                    <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[8px] font-bold text-primary border border-primary/20 shrink-0">
                                                                                        {initials}
                                                                                    </div>
                                                                                    <span className="text-[10px] font-medium text-foreground">{firstName}</span>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                        {task.assignees.length > 2 && (
                                                                            <span className="text-[10px] text-muted-foreground font-medium bg-accent px-1.5 py-0.5 rounded-md">+{task.assignees.length - 2}</span>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <div className="h-6 w-6 rounded-full border border-dashed border-border flex items-center justify-center text-muted-foreground/50 bg-accent/20">
                                                                        <User2 className="w-3 h-3" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </Draggable>
                                            ))
                                        )}
                                        {provided.placeholder}
                                    </div>
                                )}
                            </Droppable>
                        </div>
                    ))}
                </div>
            </DragDropContext>
        </div>
    );
}
