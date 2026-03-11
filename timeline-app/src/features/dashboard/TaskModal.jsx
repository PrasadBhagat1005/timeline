import { useState, useEffect } from 'react';
import useBoardStore from '../../store/useBoardStore';
import useAuthStore from '../../store/useAuthStore';
import useDateStore from '../../store/useDateStore';
import useNotificationStore from '../../store/useNotificationStore';
import useProfileStore from '../../store/useProfileStore';
import {
    X, Plus, Calendar as CalendarIcon, Clock, Link as LinkIcon, AlertCircle, CheckCircle2,
    Trash2, ChevronDown, Paperclip, MessageSquare, History, User2, Image as ImageIcon, UploadCloud, Loader2
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import { format, differenceInDays } from 'date-fns';
import { uploadTaskImage } from '../../lib/dbService';

export default function TaskModal({ isOpen, onClose, initialData = null }) {
    const addTask = useBoardStore(state => state.addTask);
    const updateTask = useBoardStore(state => state.updateTask);
    const deleteTask = useBoardStore(state => state.deleteTask);
    const { sendNotification } = useNotificationStore();
    const { user } = useAuthStore();
    const currentDate = useDateStore(state => state.currentDate);
    const { getDisplayName = (phone) => phone || 'Unknown', teamList = [], getInitials = () => '', getProfile = () => null } = useProfileStore();

    const isEditing = !!initialData;
    const targetDateISO = format(currentDate, 'yyyy-MM-dd');

    const [isAssigneeDropdownOpen, setIsAssigneeDropdownOpen] = useState(false);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        assignees: [],
        date: targetDateISO,
        priority: 'Medium',
        status: 'Pending',
        // preserved hidden fields
        startTime: '',
        endTime: '',
        blockedBy: [],
        subtasks: [],
        attachments: [],
        image: '',
    });

    const [isUploadingImage, setIsUploadingImage] = useState(false);

    useEffect(() => {
        if (initialData) {
            setFormData({
                title: initialData.title || '',
                description: initialData.description || '',
                assignees: initialData.assignees || [],
                date: initialData.date || targetDateISO,
                priority: initialData.priority || 'Medium',
                status: initialData.status || 'Pending',
                startTime: initialData.startTime || '',
                endTime: initialData.endTime || '',
                blockedBy: initialData.blockedBy || [],
                subtasks: initialData.subtasks || [],
                attachments: initialData.attachments || [],
                image: initialData.image || '',
            });
        } else {
            setFormData(prev => ({
                ...prev,
                assignees: user?.phoneNumber ? [user.phoneNumber] : [],
            }));
        }
    }, [initialData, targetDateISO, user]);

    if (!isOpen) return null;

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleAssigneeChange = (phone) => {
        setFormData(prev => ({
            ...prev,
            assignees: [phone], // single select for simplicity
        }));
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        // Ensure it's an image
        if (!file.type.startsWith('image/')) {
            return toast.error('Please select a valid image file');
        }

        try {
            setIsUploadingImage(true);
            const downloadURL = await uploadTaskImage(file);
            setFormData(prev => ({ ...prev, image: downloadURL }));
            toast.success('Image uploaded successfully');
        } catch (error) {
            console.error('Image upload failed:', error);
            toast.error('Failed to upload image');
        } finally {
            setIsUploadingImage(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.title.trim()) return toast.error('Task title is required');
        if (!formData.assignees.length) return toast.error('Please select an assignee');

        try {
            const taskPayload = {
                ...formData,
                createdBy: initialData ? initialData.createdBy : user?.phoneNumber,
                updatedAt: Date.now(),
                ...(!initialData && { createdAt: Date.now() }),
            };

            const userIdentifier = user?.uid || user?.phoneNumber;

            if (isEditing) {
                await updateTask(initialData.id, taskPayload);
                toast.success('Task updated');
                await sendNotification(
                    `${userIdentifier} updated task '${formData.title}'`,
                    userIdentifier, 'board', initialData.id
                );

                if (initialData.date && formData.date && initialData.date !== formData.date) {
                    const shiftDays = differenceInDays(new Date(formData.date), new Date(initialData.date));
                    if (shiftDays !== 0) {
                        await useBoardStore.getState().shiftDependentTasks(initialData.id, shiftDays, userIdentifier);
                    }
                }
            } else {
                const newId = await addTask(taskPayload);
                toast.success('Task created');
                await sendNotification(
                    `${userIdentifier} created a new task '${formData.title}'`,
                    userIdentifier, 'board', newId
                );
            }
            onClose();
        } catch { /* store handles toast */ }
    };

    const handleDelete = async () => {
        console.log("[DEBUG] handleDelete clicked!");
        if (!initialData) {
            console.log("[DEBUG] No initialData provided");
            return;
        }
        if (!window.confirm('Delete this task?')) {
            console.log("[DEBUG] User cancelled delete");
            return;
        }
        
        console.log("[DEBUG] Deleting task ID:", initialData.id);
        try { 
            await deleteTask(initialData.id); 
            console.log("[DEBUG] deleteTask completed successfully");
            onClose(); 
        } catch (err) { 
            console.error("[DEBUG] Error inside handleDelete try/catch:", err);
        }
    };

    // ── Radio group helper ─────────────────────────────────────────────────
    const RadioGroup = ({ label, options, value, onChange }) => (
        <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">{label}</p>
            <div className="flex flex-wrap gap-3">
                {options.map(opt => (
                    <label
                        key={opt.value}
                        className={`flex items - center gap - 2 px - 4 py - 2 rounded - xl border - 2 cursor - pointer text - sm font - medium transition - all select - none
                            ${value === opt.value
                                ? 'border-primary bg-primary/10 text-primary shadow-sm'
                                : 'border-border bg-accent/30 text-muted-foreground hover:bg-accent/60 hover:border-border/80'
                            } `}
                    >
                        <input
                            type="radio"
                            className="hidden"
                            checked={value === opt.value}
                            onChange={() => onChange(opt.value)}
                        />
                        <span className={`w - 3.5 h - 3.5 rounded - full border - 2 flex items - center justify - center shrink - 0
                            ${value === opt.value ? 'border-primary' : 'border-muted-foreground/40'} `}>
                            {value === opt.value && (
                                <span className="w-2 h-2 rounded-full bg-primary block" />
                            )}
                        </span>
                        <span className={opt.color || ''}>{opt.label}</span>
                    </label>
                ))}
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-2xl flex flex-col overflow-hidden">

                {/* ── Header ──────────────────────────────────── */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-accent/20">
                    <div>
                        <h2 className="text-lg font-bold text-foreground tracking-tight">
                            {isEditing ? 'Edit Task' : 'Create New Task'}
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {isEditing ? 'Update the task details below' : 'Fill in the details to create a new task'}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* ── Body ────────────────────────────────────── */}
                <form id="task-form" onSubmit={handleSubmit} className="px-6 py-5 space-y-5 overflow-y-auto custom-scrollbar flex-1 max-h-[70vh]">

                    {/* Task Title */}
                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-foreground">Task Title <span className="text-destructive">*</span></label>
                        <input
                            value={formData.title}
                            onChange={e => handleChange('title', e.target.value)}
                            placeholder="Enter task title..."
                            className="w-full h-10 rounded-xl border border-input bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground/50"
                            required
                        />
                    </div>

                    {/* Description */}
                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-foreground">Description</label>
                        <textarea
                            value={formData.description}
                            onChange={e => handleChange('description', e.target.value)}
                            placeholder="Add a short description..."
                            rows={3}
                            className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground/50 resize-none"
                        />
                    </div>

                    {/* Image Upload */}
                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-foreground flex items-center gap-1.5"><ImageIcon className="w-4 h-4 text-muted-foreground" /> Cover Image</label>
                        {formData.image ? (
                            <div className="relative w-full h-32 rounded-xl overflow-hidden border border-border group">
                                <img src={formData.image} alt="Task cover" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <button 
                                        type="button" 
                                        onClick={() => handleChange('image', '')}
                                        className="bg-destructive text-destructive-foreground px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-destructive/90 flex items-center gap-1.5"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" /> Remove
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <label className="flex flex-col items-center justify-center w-full h-24 rounded-xl border-2 border-dashed border-border bg-accent/20 hover:bg-accent/40 hover:border-primary/50 cursor-pointer transition-all group">
                                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={isUploadingImage} />
                                {isUploadingImage ? (
                                    <div className="flex flex-col items-center gap-2 text-primary">
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        <span className="text-xs font-medium">Uploading...</span>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-1.5 text-muted-foreground group-hover:text-primary transition-colors">
                                        <UploadCloud className="w-6 h-6" />
                                        <span className="text-xs font-medium">Click to upload an image</span>
                                    </div>
                                )}
                            </label>
                        )}
                    </div>

                    {/* Assign To + Due Date row */}
                    <div className="grid grid-cols-2 gap-4">
                        {/* Assign To */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-foreground">Assign To <span className="text-destructive">*</span></label>
                            <div className="relative">
                                {/* Custom Select Trigger */}
                                <div
                                    onClick={() => setIsAssigneeDropdownOpen(!isAssigneeDropdownOpen)}
                                    className="w-full min-h-[40px] rounded-xl border border-input bg-background px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all cursor-pointer flex items-center justify-between shadow-sm"
                                >
                                    <div className="flex flex-wrap items-center gap-2">
                                        {formData.assignees.length === 0 ? (
                                            <span className="text-muted-foreground/50">Select User</span>
                                        ) : (
                                            formData.assignees.map((phone) => {
                                                const name = getDisplayName(phone);
                                                const profile = getProfile(phone);
                                                const isCurrentUser = phone === user?.phoneNumber;
                                                return (
                                                    <div key={phone} className="flex items-center gap-1.5 bg-accent/40 rounded-full pr-2 pl-1 py-1 border border-border/50">
                                                        {profile?.photoURL ? (
                                                            <img src={profile.photoURL} alt={name} className="w-5 h-5 rounded-full object-cover shadow-sm shrink-0" />
                                                        ) : (
                                                            <div className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[9px] font-bold flex items-center justify-center shrink-0 border border-primary/20">
                                                                {getInitials(name)}
                                                            </div>
                                                        )}
                                                        <span className="text-[11px] font-medium whitespace-nowrap">{name.split(' ')[0]}{isCurrentUser ? ' (You)' : ''}</span>
                                                        <X 
                                                            className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive transition-colors cursor-pointer shrink-0 ml-0.5" 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFormData(prev => ({ ...prev, assignees: prev.assignees.filter(a => a !== phone) }));
                                                            }}
                                                        />
                                                    </div>
                                                )
                                            })
                                        )}
                                    </div>
                                    <ChevronDown className={`w - 4 h - 4 text - muted - foreground transition - transform duration - 200 ${isAssigneeDropdownOpen ? 'rotate-180' : ''} `} />
                                </div>

                                {/* Custom Select Options */}
                                {isAssigneeDropdownOpen && (
                                    <>
                                        <div className="fixed inset-0 z-10" onClick={() => setIsAssigneeDropdownOpen(false)} />
                                        <div className="absolute top-[calc(100%+4px)] left-0 w-full bg-card rounded-xl border border-border shadow-xl z-20 py-2 max-h-[220px] overflow-y-auto custom-scrollbar">
                                            {Array.from(new Set([...teamList, ...(user?.phoneNumber ? [user.phoneNumber] : []), ...formData.assignees])).map(phone => {
                                                const name = getDisplayName(phone);
                                                const profile = getProfile(phone);
                                                const isCurrentUser = phone === user?.phoneNumber;
                                                const isSelected = formData.assignees.includes(phone);

                                                return (
                                                    <div
                                                        key={phone}
                                                        onClick={() => {
                                                            handleAssigneeChange(phone);
                                                            setIsAssigneeDropdownOpen(false);
                                                        }}
                                                        className={`flex items - center gap - 3 px - 4 py - 2 hover: bg - accent / 50 cursor - pointer transition - colors ${isSelected ? 'bg-primary/5' : ''} `}
                                                    >
                                                        {profile?.photoURL ? (
                                                            <img src={profile.photoURL} alt={name} className="w-7 h-7 rounded-full object-cover border border-border shadow-sm shrink-0" />
                                                        ) : (
                                                            <div className="w-7 h-7 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center shrink-0 border border-primary/20">
                                                                {getInitials(name)}
                                                            </div>
                                                        )}
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-semibold text-foreground line-clamp-1">{name} {isCurrentUser && <span className="text-xs text-muted-foreground font-normal">(You)</span>}</span>
                                                            {profile?.role && <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{profile.role}</span>}
                                                        </div>
                                                        {isSelected && <CheckCircle2 className="w-4 h-4 text-primary ml-auto" />}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Due Date */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-foreground">Due Date</label>
                            <input
                                type="date"
                                value={formData.date}
                                onChange={e => handleChange('date', e.target.value)}
                                className="w-full h-10 rounded-xl border border-input bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                                required
                            />
                        </div>
                    </div>

                    {/* Start & End Time row */}
                    <div className="grid grid-cols-2 gap-4">
                        {/* Start Time */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-foreground flex items-center gap-1">
                                Start Time <span className="text-xs text-muted-foreground font-normal ml-1">(Optional)</span>
                            </label>
                            <input
                                type="time"
                                value={formData.startTime}
                                onChange={e => handleChange('startTime', e.target.value)}
                                className="w-full h-10 rounded-xl border border-input bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                            />
                        </div>

                        {/* End Time */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-foreground flex items-center gap-1">
                                End Time <span className="text-xs text-muted-foreground font-normal ml-1">(Optional)</span>
                            </label>
                            <input
                                type="time"
                                value={formData.endTime}
                                onChange={e => handleChange('endTime', e.target.value)}
                                className="w-full h-10 rounded-xl border border-input bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                            />
                        </div>
                    </div>

                    {/* Priority */}
                    <RadioGroup
                        label="Priority"
                        value={formData.priority}
                        onChange={v => handleChange('priority', v)}
                        options={[
                            { label: 'Low', value: 'Low', color: 'text-green-600 dark:text-green-400' },
                            { label: 'Medium', value: 'Medium', color: 'text-amber-600 dark:text-amber-400' },
                            { label: 'High', value: 'High', color: 'text-red-600 dark:text-red-400' },
                        ]}
                    />

                    {/* Status */}
                    <RadioGroup
                        label="Status"
                        value={formData.status}
                        onChange={v => handleChange('status', v)}
                        options={[
                            { label: 'Pending', value: 'Pending' },
                            { label: 'In Progress', value: 'In Progress' },
                            { label: 'Completed', value: 'Done' },
                        ]}
                    />

                </form>

                {/* ── Footer ──────────────────────────────────── */}
                <div className="px-6 py-4 border-t border-border bg-accent/10 flex items-center justify-between gap-3">
                    {isEditing ? (
                        <button
                            type="button"
                            onClick={handleDelete}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-destructive bg-destructive/10 hover:bg-destructive/20 rounded-xl transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                            Delete
                        </button>
                    ) : <div />}

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2 text-sm font-medium text-muted-foreground bg-accent hover:bg-accent/80 rounded-xl transition-colors border border-border"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="task-form"
                            disabled={isUploadingImage}
                            className={`px-6 py-2 text-sm font-bold text-primary-foreground rounded-xl transition-all shadow-md active:scale-95 ${
                                isUploadingImage ? 'bg-primary/50 cursor-not-allowed' : 'bg-primary hover:bg-primary/90 hover:shadow-primary/30 hover:shadow-lg'
                            }`}
                        >
                            {isEditing ? 'Save Changes' : 'Create Task'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
