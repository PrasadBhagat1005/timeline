import { useState } from 'react';
import { X, Send, User as UserIcon, Activity } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useBoardStore from '../../store/useBoardStore';
import useNotificationStore from '../../store/useNotificationStore';
import { format } from 'date-fns';

export default function AuditTrailSidebar({ task, onClose }) {
    const { user } = useAuthStore();
    const updateTask = useBoardStore(state => state.updateTask);
    const sendNotification = useNotificationStore(state => state.sendNotification);
    const [newComment, setNewComment] = useState('');

    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        const commentEntry = {
            id: Date.now().toString(),
            type: 'comment',
            text: newComment.trim(),
            by: user?.phoneNumber || 'Unknown',
            timestamp: Date.now()
        };

        const currentHistory = task.historyFeed || [];

        try {
            await updateTask(task.id, {
                historyFeed: [...currentHistory, commentEntry]
            });

            const userIdentifier = user?.uid || user?.phoneNumber;
            await sendNotification(`${userIdentifier} commented on '${task.title}': "${newComment.trim().substring(0, 30)}${newComment.trim().length > 30 ? '...' : ''}"`, userIdentifier, 'board', task.id);

            setNewComment('');
        } catch (error) {
            console.error("Failed to post comment", error);
        }
    };

    const historyFeed = [...(task.historyFeed || [])].sort((a, b) => b.timestamp - a.timestamp); // Newest first

    return (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[400px] bg-card border-l border-border shadow-2xl flex flex-col transform transition-transform duration-300">
            {/* Header */}
            <div className="p-4 border-b border-border flex justify-between items-center bg-accent/30">
                <div>
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <Activity className="w-5 h-5 text-primary" />
                        Audit Trail & Comments
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{task.title}</p>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-accent rounded-full transition-colors text-muted-foreground hover:text-foreground"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Feed Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-background/50">
                {historyFeed.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-70">
                        <Activity className="w-8 h-8 text-muted-foreground mb-3" />
                        <p className="text-sm font-medium text-foreground">No history yet</p>
                        <p className="text-xs text-muted-foreground">Activity will appear here.</p>
                    </div>
                ) : (
                    historyFeed.map(item => (
                        <div key={item.id} className="flex gap-3 items-start">
                            <div className={`w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center border font-bold text-[10px] ${item.type === 'system' ? 'bg-accent border-border text-muted-foreground' : 'bg-primary/20 border-primary/30 text-primary'}`}>
                                {item.type === 'system' ? <Activity className="w-4 h-4" /> : item.by.replace(/[^0-9]/g, '').slice(-2)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline mb-0.5">
                                    <span className="text-xs font-semibold text-foreground truncate">{item.by === user?.phoneNumber ? 'You' : item.by}</span>
                                    <span className="text-[10px] text-muted-foreground flex-shrink-0 ml-2">
                                        {format(new Date(item.timestamp), 'MMM d, h:mm a')}
                                    </span>
                                </div>
                                <div className={`text-sm ${item.type === 'system' ? 'text-muted-foreground italic text-xs' : 'text-foreground bg-card p-2.5 rounded-r-lg rounded-bl-lg border border-border mt-1'}`}>
                                    {item.text}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-border bg-card">
                <form onSubmit={handleAddComment} className="flex gap-2 relative">
                    <input
                        type="text"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Add a comment..."
                        className="flex-1 h-10 rounded-full border border-input bg-background pl-4 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                    />
                    <button
                        type="submit"
                        disabled={!newComment.trim()}
                        className="absolute right-1 top-1 bottom-1 aspect-square flex items-center justify-center bg-primary text-primary-foreground rounded-full hover:bg-primary/90 disabled:opacity-50 disabled:pointer-events-none transition-colors"
                    >
                        <Send className="w-4 h-4 ml-0.5" />
                    </button>
                </form>
            </div>
        </div>
    );
}
