import { useState, useEffect } from 'react';
import useBoardStore from '../../store/useBoardStore';
import useAuthStore from '../../store/useAuthStore';
import useDateStore from '../../store/useDateStore';
import useNotificationStore from '../../store/useNotificationStore';
import { X, Plus, Trash2, Calendar, AlertCircle, UploadCloud, Loader2, Image as ImageIcon } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../lib/firebase';

export default function TaskModal({ isOpen, onClose, initialData = null }) {
    const addTask = useBoardStore(state => state.addTask);
    const updateTask = useBoardStore(state => state.updateTask);
    const deleteTask = useBoardStore(state => state.deleteTask);
    const sendNotification = useNotificationStore(state => state.sendNotification);
    const { user } = useAuthStore();
    const currentDate = useDateStore(state => state.currentDate);

    const isEditing = !!initialData;
    const targetDateISO = format(currentDate, 'yyyy-MM-dd');

    // Load team users from the environment whitelist for the Assignees dropdown
    const envNumbers = import.meta.env.VITE_APPROVED_PHONE_NUMBERS || "";
    const teamList = envNumbers ? envNumbers.split(',').map(n => n.trim()) : [];

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        status: 'Todo',
        priority: 'Normal',
        date: targetDateISO,
        startTime: '', // HH:MM
        endTime: '',   // HH:MM
        assignees: [],
        blockedBy: [], // Array of Task IDs
        subtasks: [],
        attachments: []
    });

    // We pull all tasks into the modal to populate the "Blockers" dropdown so a user can select dependency tasks
    const allTasks = useBoardStore(state => state.tasks) || [];

    const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
    const [uploadingImage, setUploadingImage] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    useEffect(() => {
        if (initialData) {
            setFormData({
                title: initialData.title || '',
                description: initialData.description || '',
                status: initialData.status || 'Todo',
                priority: initialData.priority || 'Normal',
                date: initialData.date || targetDateISO,
                startTime: initialData.startTime || '',
                endTime: initialData.endTime || '',
                assignees: initialData.assignees || [],
                blockedBy: initialData.blockedBy || [],
                subtasks: initialData.subtasks || [],
                attachments: initialData.attachments || []
            });
        } else {
            // Pre-assign to self if creating new
            setFormData(prev => ({ ...prev, assignees: user?.phoneNumber ? [user.phoneNumber] : [] }));
        }
    }, [initialData, targetDateISO, user]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const toggleAssignee = (phone) => {
        setFormData(prev => {
            const isAssigned = prev.assignees.includes(phone);
            if (isAssigned) {
                return { ...prev, assignees: prev.assignees.filter(p => p !== phone) };
            } else {
                return { ...prev, assignees: [...prev.assignees, phone] };
            }
        });
    };

    const toggleBlocker = (taskId) => {
        setFormData(prev => {
            const isBlocked = prev.blockedBy.includes(taskId);
            if (isBlocked) {
                return { ...prev, blockedBy: prev.blockedBy.filter(id => id !== taskId) };
            } else {
                return { ...prev, blockedBy: [...prev.blockedBy, taskId] };
            }
        });
    };

    const handleAddSubtask = (e) => {
        e.preventDefault();
        if (!newSubtaskTitle.trim()) return;

        setFormData(prev => ({
            ...prev,
            subtasks: [...prev.subtasks, { id: uuidv4(), title: newSubtaskTitle.trim(), isCompleted: false }]
        }));
        setNewSubtaskTitle('');
    };

    const toggleSubtask = (id) => {
        setFormData(prev => ({
            ...prev,
            subtasks: prev.subtasks.map(s => s.id === id ? { ...s, isCompleted: !s.isCompleted } : s)
        }));
    };

    const removeSubtask = (id) => {
        setFormData(prev => ({
            ...prev,
            subtasks: prev.subtasks.filter(s => s.id !== id)
        }));
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            return toast.error("Only image files are allowed.");
        }
        if (file.size > 5 * 1024 * 1024) { // 5MB limit
            return toast.error("File size must be under 5MB.");
        }

        const fileId = uuidv4();
        const extension = file.name.split('.').pop();
        const path = `tasks/${Date.now()}_${fileId}.${extension}`;
        const storageRef = ref(storage, path);

        const uploadTask = uploadBytesResumable(storageRef, file);

        setUploadingImage(true);
        setUploadProgress(0);

        uploadTask.on('state_changed',
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                setUploadProgress(progress);
            },
            (error) => {
                console.error("Upload failed", error);
                toast.error("Failed to upload image");
                setUploadingImage(false);
            },
            async () => {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                setFormData(prev => ({
                    ...prev,
                    attachments: [...prev.attachments, { id: fileId, url: downloadURL, name: file.name }]
                }));
                setUploadingImage(false);
                toast.success("Image attached!");
            }
        );
    };

    const removeAttachment = (id) => {
        setFormData(prev => ({
            ...prev,
            attachments: prev.attachments.filter(a => a.id !== id)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.title.trim()) {
            return toast.error("Task title is required");
        }
        if (formData.assignees.length === 0) {
            return toast.error("Please assign at least one team member.");
        }

        // --- Time Validation for Timeline Rendering ---
        if (formData.startTime && !formData.endTime) {
            return toast.error("Please specify an End Time, or remove the Start Time.");
        }
        if (formData.endTime && !formData.startTime) {
            return toast.error("Please specify a Start Time, or remove the End Time.");
        }
        if (formData.startTime && formData.endTime && formData.startTime >= formData.endTime) {
            return toast.error("End Time must be after Start Time.");
        }
        // ----------------------------------------------

        try {
            const taskPayload = {
                ...formData,
                createdBy: initialData ? initialData.createdBy : user.phoneNumber,
                updatedAt: Date.now(),
                ...(!initialData && { createdAt: Date.now() }) // attach createdAt only on new
            };

            const userIdentifier = user?.uid || user?.phoneNumber;

            if (isEditing) {
                await updateTask(initialData.id, taskPayload);
                toast.success("Task updated");

                if (initialData.status !== formData.status) {
                    await sendNotification(`${userIdentifier} moved '${formData.title}' to ${formData.status}`, userIdentifier, 'board', initialData.id);
                } else {
                    await sendNotification(`${userIdentifier} updated task '${formData.title}'`, userIdentifier, 'board', initialData.id);
                }
            } else {
                const newId = await addTask(taskPayload);
                toast.success("Task created");
                await sendNotification(`${userIdentifier} created a new task '${formData.title}'`, userIdentifier, 'board', newId);
            }
            onClose();
        } catch (error) {
            // The store handles the specific toast error msg
        }
    };

    const handleDelete = async () => {
        if (!initialData || !window.confirm("Are you sure you want to delete this task globally?")) return;
        try {
            await deleteTask(initialData.id);
            onClose();
        } catch (err) { }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
            <div className="bg-card w-full max-w-2xl rounded-xl border border-border shadow-2xl flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-border flex-shrink-0">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        {isEditing ? 'Edit Task' : 'Create Task'}
                    </h2>
                    <button onClick={onClose} className="p-2 -mr-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-full transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Scrollable Body */}
                <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
                    <form id="task-form" onSubmit={handleSubmit} className="space-y-6">

                        {/* Title & Date */}
                        <div className="grid gap-4 sm:grid-cols-4">
                            <div className="sm:col-span-3 space-y-2">
                                <label className="text-sm font-medium">Task Title</label>
                                <input
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    placeholder="Task name..."
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                    required
                                />
                            </div>
                            <div className="sm:col-span-1 space-y-2">
                                <label className="text-sm font-medium">Target Date</label>
                                <input
                                    type="date"
                                    name="date"
                                    value={formData.date}
                                    onChange={handleChange}
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                    required
                                />
                            </div>
                        </div>

                        {/* Timings (For Timeline View) */}
                        <div className="grid gap-4 grid-cols-2 p-3 bg-accent/30 rounded-lg border border-border/50">
                            <div className="space-y-2">
                                <label className="text-sm font-medium flex items-center gap-1">Start Time <span className="text-xs text-muted-foreground font-normal">(Optional)</span></label>
                                <input
                                    type="time"
                                    name="startTime"
                                    value={formData.startTime}
                                    onChange={handleChange}
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium flex items-center gap-1">End Time <span className="text-xs text-muted-foreground font-normal">(Optional)</span></label>
                                <input
                                    type="time"
                                    name="endTime"
                                    value={formData.endTime}
                                    onChange={handleChange}
                                    // Auto-enforce constraint if a start time exists
                                    min={formData.startTime || undefined}
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                />
                            </div>
                            {formData.startTime && !formData.endTime && (
                                <p className="text-xs text-amber-500 col-span-2">Warning: An end time must be specified for this task to appear on the Daily Timeline.</p>
                            )}
                        </div>

                        {/* Status & Priority */}
                        <div className="grid gap-4 grid-cols-2">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Status</label>
                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleChange}
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                >
                                    <option value="To-Do">To-Do</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Review">Review</option>
                                    <option value="Done">Done</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Priority</label>
                                <select
                                    name="priority"
                                    value={formData.priority}
                                    onChange={handleChange}
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                >
                                    <option value="Normal">Normal</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                </select>
                            </div>
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Description</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Add more details..."
                                rows={3}
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary resize-y min-h-[80px]"
                            />
                        </div>

                        {/* Assignees List */}
                        <div className="space-y-3 pt-4 border-t border-border">
                            <label className="text-sm font-medium">Assign To</label>
                            <div className="flex flex-wrap gap-2">
                                {teamList.map((phone) => {
                                    const isAssigned = formData.assignees.includes(phone);
                                    return (
                                        <button
                                            key={phone}
                                            type="button"
                                            onClick={() => toggleAssignee(phone)}
                                            className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-all ${isAssigned
                                                ? 'bg-primary text-primary-foreground border-primary'
                                                : 'bg-accent/50 text-muted-foreground border-transparent hover:border-border hover:bg-accent'
                                                }`}
                                        >
                                            {phone === user?.phoneNumber ? `${phone} (You)` : phone}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Blockers Selector */}
                        <div className="space-y-3 pt-4 border-t border-border">
                            <label className="text-sm font-medium flex items-center gap-2">
                                Blocked By <AlertCircle className="w-3.5 h-3.5 text-muted-foreground" />
                            </label>
                            <p className="text-xs text-muted-foreground mb-2">Select any existing tasks that must be completed before this one can start.</p>
                            <div className="flex flex-col gap-2 max-h-[120px] overflow-y-auto custom-scrollbar p-1">
                                {allTasks.filter(t => t.id !== initialData?.id).length === 0 ? (
                                    <span className="text-xs text-muted-foreground italic">No other tasks available.</span>
                                ) : (
                                    allTasks.filter(t => t.id !== initialData?.id).map((task) => {
                                        const isBlocked = formData.blockedBy.includes(task.id);
                                        return (
                                            <div
                                                key={task.id}
                                                onClick={() => toggleBlocker(task.id)}
                                                className={`flex items-center gap-3 p-2 text-sm rounded-md cursor-pointer border transition-colors ${isBlocked ? 'bg-primary/10 border-primary shadow-sm' : 'bg-card border-border hover:bg-accent/50'}`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isBlocked}
                                                    readOnly
                                                    className="w-4 h-4 rounded border-input text-primary focus:ring-primary accent-primary pointer-events-none"
                                                />
                                                <span className={`flex-1 truncate ${isBlocked ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{task.title}</span>
                                                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-accent text-accent-foreground">{task.status}</span>
                                            </div>
                                        )
                                    })
                                )}
                            </div>
                        </div>
                        <div className="space-y-3 pt-4 border-t border-border">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium">Group Checklist ({formData.subtasks.filter(s => s.isCompleted).length}/{formData.subtasks.length})</label>
                            </div>

                            <div className="space-y-2">
                                {formData.subtasks.map((st) => (
                                    <div key={st.id} className={`flex items-start gap-3 p-2 rounded-md hover:bg-accent/50 group transition-colors ${st.isCompleted ? 'opacity-60' : ''}`}>
                                        <input
                                            type="checkbox"
                                            checked={st.isCompleted}
                                            onChange={() => toggleSubtask(st.id)}
                                            className="mt-1 flex-shrink-0 w-4 h-4 rounded border-input text-primary focus:ring-primary accent-primary cursor-pointer"
                                        />
                                        <span className={`text-sm flex-1 break-words ${st.isCompleted ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                            {st.title}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => removeSubtask(st.id)}
                                            className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity p-1"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={newSubtaskTitle}
                                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') handleAddSubtask(e); }}
                                    placeholder="Add an item..."
                                    className="flex h-9 flex-1 rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:border-primary"
                                />
                                <button
                                    type="button"
                                    onClick={handleAddSubtask}
                                    className="h-9 px-3 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-md text-sm font-medium transition-colors border border-border"
                                >
                                    Add
                                </button>
                            </div>
                        </div>

                        {/* Image Attachments */}
                        <div className="space-y-3 pt-4 border-t border-border">
                            <label className="text-sm font-medium flex items-center justify-between">
                                Attachments
                                <span className="text-xs text-muted-foreground font-normal bg-accent px-2 py-0.5 rounded-full">{formData.attachments.length} files</span>
                            </label>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {formData.attachments.map((file) => (
                                    <div key={file.id} className="relative group rounded-md overflow-hidden border border-border aspect-square bg-muted">
                                        <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <button
                                                type="button"
                                                onClick={() => removeAttachment(file.id)}
                                                className="p-1.5 bg-destructive text-destructive-foreground rounded-full hover:scale-110 transition-transform shadow-lg"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {/* Upload Button */}
                                <label className={`border-2 border-dashed border-border rounded-md aspect-square flex flex-col items-center justify-center cursor-pointer hover:bg-accent/50 hover:border-primary/50 transition-colors group ${uploadingImage ? 'pointer-events-none opacity-50' : ''}`}>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={handleImageUpload}
                                        disabled={uploadingImage}
                                    />
                                    {uploadingImage ? (
                                        <>
                                            <Loader2 className="w-6 h-6 animate-spin text-primary mb-2" />
                                            <span className="text-xs font-medium text-muted-foreground">{Math.round(uploadProgress)}%</span>
                                        </>
                                    ) : (
                                        <>
                                            <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                                <ImageIcon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                                            </div>
                                            <span className="text-xs font-medium text-muted-foreground">Add Image</span>
                                        </>
                                    )}
                                </label>
                            </div>
                        </div>

                    </form>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between p-6 border-t border-border flex-shrink-0 bg-card/50">
                    <div>
                        {isEditing && (
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-destructive bg-destructive/10 hover:bg-destructive/20 rounded-md transition-colors"
                            >
                                <Trash2 className="w-4 h-4" />
                                Delete
                            </button>
                        )}
                    </div>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-medium text-foreground bg-accent hover:bg-accent/80 rounded-md transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="task-form"
                            className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-md transition-colors shadow-sm"
                        >
                            {isEditing ? 'Save Changes' : 'Create Task'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
