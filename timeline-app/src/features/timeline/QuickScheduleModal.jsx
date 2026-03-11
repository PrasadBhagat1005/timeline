import { useState, useEffect } from 'react';
import { X, Clock, AlignLeft, User2, MapPin, Edit } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useDateStore from '../../store/useDateStore';
import useScheduleStore from '../../store/useScheduleStore';
import useNotificationStore from '../../store/useNotificationStore';
import useProfileStore from '../../store/useProfileStore';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function QuickScheduleModal({ isOpen, onClose, initialDate, initialAssignee, initialTime, task }) {
    const { user } = useAuthStore();
    const addSchedule = useScheduleStore(state => state.addSchedule);
    const updateSchedule = useScheduleStore(state => state.updateSchedule);
    const deleteSchedule = useScheduleStore(state => state.deleteSchedule);
    const { sendNotification } = useNotificationStore();
    const { getDisplayName = (phone) => phone || 'Unknown', teamList = [], getInitials = () => '', getProfile = () => null } = useProfileStore();

    const defaultVals = {
        title: '',
        date: initialDate || format(new Date(), 'yyyy-MM-dd'),
        startTime: initialTime || '10:00',
        endTime: initialTime ? `${parseInt(initialTime.split(':')[0]) + 1}:00` : '11:00',
        assignees: initialAssignee && initialAssignee !== 'Unassigned' ? [initialAssignee] : [],
        priority: 'Normal',
        description: ''
    };

    const [formData, setFormData] = useState(task || defaultVals);

    useEffect(() => {
        if (isOpen) {
            setFormData(task || defaultVals);
        }
    }, [isOpen, initialDate, initialAssignee, initialTime, task]);

    if (!isOpen) return null;

    const handleDelete = async () => {
        console.log("[DEBUG] QuickSchedule handleDelete clicked!");
        if (!task || !task.id) {
            console.log("[DEBUG] Invalid task obj", task);
            return;
        }
        if (!window.confirm("Delete this schedule block?")) {
            console.log("[DEBUG] User cancelled delete");
            return;
        }
        
        console.log("[DEBUG] Deleting schedule ID:", task.id);
        try {
            await deleteSchedule(task.id);
            console.log("[DEBUG] deleteSchedule succeeded");
            
            const userIdentifier = user?.uid || user?.phoneNumber;
            console.log("[DEBUG] sending notification for", userIdentifier);
            await sendNotification(`${userIdentifier} deleted schedule '${task.title}'`, userIdentifier, 'timeline', task.id);
            
            console.log("[DEBUG] closing modal");
            onClose();
        } catch (error) {
            console.error("[DEBUG] Error inside QuickSchedule handleDelete:", error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            return toast.error("Title is required");
        }
        if (!formData.startTime || !formData.endTime) {
            return toast.error("Start and end time are required for the timeline");
        }
        if (formData.startTime >= formData.endTime) {
            return toast.error("End time must be after start time");
        }

        try {
            const schedulePayload = {
                ...formData
            };

            const userIdentifier = user?.uid || user?.phoneNumber;

            if (task && task.id) {
                // Update Path
                await updateSchedule(task.id, schedulePayload);
                toast.success("Schedule block updated");
                await sendNotification(`${userIdentifier} updated '${formData.title}'`, userIdentifier, 'timeline', task.id);
            } else {
                // Create Path
                schedulePayload.createdBy = user.phoneNumber;
                schedulePayload.createdAt = Date.now();
                const newId = await addSchedule(schedulePayload);
                toast.success("Schedule block added");
                await sendNotification(`${userIdentifier} scheduled '${formData.title}'`, userIdentifier, 'timeline', newId);
            }

            onClose();
        } catch (error) {
            // Error managed by store
        }
    };

    const toggleAssignee = (member) => {
        setFormData(prev => {
            const currentAssignees = prev.assignees || [];
            return {
                ...prev,
                assignees: currentAssignees.includes(member)
                    ? currentAssignees.filter(m => m !== member)
                    : [...currentAssignees, member]
            };
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
            <div className="bg-card w-full max-w-md rounded-xl border border-border shadow-2xl flex flex-col animate-in slide-in-from-bottom-4 duration-300">

                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b border-border bg-accent/30 rounded-t-xl">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        {task ? <Edit className="w-5 h-5 text-primary" /> : <Clock className="w-5 h-5 text-primary" />}
                        {task ? 'Edit Schedule' : 'Quick Schedule'}
                    </h2>
                    <button onClick={onClose} className="p-2 -mr-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-full transition-colors">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5">
                    <form id="schedule-form" onSubmit={handleSubmit} className="space-y-4">

                        {/* Title */}
                        <div>
                            <input
                                required
                                type="text"
                                placeholder="Task Title..."
                                value={formData.title}
                                onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                className="w-full text-lg font-semibold bg-transparent border-none focus:outline-none focus:ring-0 px-0 placeholder:text-muted-foreground/50"
                                autoFocus
                            />
                        </div>

                        <div className="h-px w-full bg-border/50" />

                        {/* Times */}
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1 block">Start Time</label>
                                <input
                                    required
                                    type="time"
                                    value={formData.startTime}
                                    onChange={e => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
                                    className="w-full bg-accent/50 border border-border rounded-lg p-2 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                                />
                            </div>
                            <div className="flex-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1 block">End Time</label>
                                <input
                                    required
                                    type="time"
                                    value={formData.endTime}
                                    onChange={e => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
                                    className="w-full bg-accent/50 border border-border rounded-lg p-2 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                                />
                            </div>
                        </div>

                        {/* Assignees */}
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
                                <User2 className="w-3 h-3" /> Assign To
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {Array.from(new Set([...teamList, ...(user?.phoneNumber ? [user.phoneNumber] : [])])).map(member => {
                                    const name = getDisplayName(member);
                                    const profile = getProfile(member);
                                    const currentAssignees = formData.assignees || [];
                                    const isSelected = currentAssignees.includes(member);

                                    return (
                                        <button
                                            key={member}
                                            type="button"
                                            onClick={() => toggleAssignee(member)}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors border shadow-sm ${isSelected
                                                    ? 'bg-primary/10 border-primary text-primary'
                                                    : 'bg-accent/40 border-border text-muted-foreground hover:border-primary/50 hover:bg-accent'
                                                }`}
                                        >
                                            {profile?.photoURL ? (
                                                <img src={profile.photoURL} alt={name} className="w-5 h-5 rounded-full object-cover shrink-0" />
                                            ) : (
                                                <div className={`w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center shrink-0 border ${isSelected ? 'bg-primary/20 text-primary border-primary/30' : 'bg-background text-muted-foreground border-border'
                                                    }`}>
                                                    {getInitials(name)}
                                                </div>
                                            )}
                                            <span className="text-xs font-semibold">{name.split(' ')[0]}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Priority */}
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> Priority Tier
                            </label>
                            <div className="flex bg-accent/50 rounded-lg p-1 border border-border">
                                {['Normal', 'Medium', 'High'].map(pLevel => (
                                    <button
                                        key={pLevel}
                                        type="button"
                                        onClick={() => setFormData(prev => ({ ...prev, priority: pLevel }))}
                                        className={`flex-1 text-xs font-semibold py-1.5 rounded-md transition-all ${formData.priority === pLevel
                                            ? `bg-background shadow-sm ${pLevel === 'High' ? 'text-red-500' : pLevel === 'Medium' ? 'text-amber-500' : 'text-blue-500'}`
                                            : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                    >
                                        {pLevel}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Description */}
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                                <AlignLeft className="w-3 h-3" /> Details
                            </label>
                            <textarea
                                placeholder="Add optional details..."
                                value={formData.description}
                                onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                className="w-full bg-accent/30 border border-border rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none min-h-[80px] resize-none"
                            />
                        </div>

                    </form>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-border bg-accent/10 flex justify-end gap-2 rounded-b-xl">
                    {task && (
                        <button
                            type="button"
                            onClick={handleDelete}
                            className="px-4 py-2 text-sm font-semibold rounded-md hover:bg-destructive hover:text-destructive-foreground text-destructive shadow-sm transition-colors mr-auto"
                        >
                            Delete
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-semibold rounded-md hover:bg-accent text-muted-foreground transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="schedule-form"
                        className="px-6 py-2 bg-primary text-primary-foreground text-sm font-bold rounded-md shadow-sm hover:bg-primary/90 transition-all hover:shadow-md"
                    >
                        {task ? 'Update Schedule' : 'Save Schedule'}
                    </button>
                </div>

            </div>
        </div>
    );
}
