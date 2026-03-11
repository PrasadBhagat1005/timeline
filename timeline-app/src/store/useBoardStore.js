import { create } from 'zustand';
import {
    subscribeToMultiDayTasks,
    createMultiDayTask,
    updateMultiDayTask,
    deleteMultiDayTask
} from '../lib/dbService';
import { toast } from 'sonner';
import { addDays } from 'date-fns';
import useNotificationStore from './useNotificationStore';

/**
 * MODULE 3: Collaborative Multi-Day Task Management (The Board)
 * Manages the global state for the Kanban style board connected to `multi_day_tasks`.
 */
const useBoardStore = create((set, get) => ({
    tasks: [],
    isLoading: true,
    listenerInitialized: false,

    initBoardListener: () => {
        if (get().listenerInitialized) return;

        const unsubscribe = subscribeToMultiDayTasks((tasksArray) => {
            set({ tasks: tasksArray, isLoading: false, listenerInitialized: true });
        });

        return unsubscribe;
    },

    addTask: async (taskData) => {
        try {
            return await createMultiDayTask(taskData);
        } catch (error) {
            console.error(error);
            toast.error("Failed to create task");
            throw error;
        }
    },

    updateTask: async (id, updates) => {
        try {
            await updateMultiDayTask(id, updates);
        } catch (error) {
            console.error(error);
            toast.error("Failed to update task");
            throw error;
        }
    },

    deleteTask: async (id) => {
        try {
            await deleteMultiDayTask(id);
            toast.success("Task deleted");
        } catch (error) {
            console.error(error);
            toast.error("Failed to delete task");
            throw error;
        }
    },

    /**
     * RIPPLE EFFECT DEPENDENCY TOOL:
     * Recursively computes and shifts all downstream tasks connected to a parent task
     * that has been delayed.
     */
    shiftDependentTasks: async (parentTaskId, daysToShift, userIdentifier) => {
        if (daysToShift === 0) return;

        const allTasks = get().tasks;
        const dependentTasks = allTasks.filter(t => t.blockedBy?.includes(parentTaskId));

        if (dependentTasks.length === 0) return;

        // For each dependent task, shift its start and end dates
        for (const depTask of dependentTasks) {
            const updates = {};
            if (depTask.date) {
                const oldDate = new Date(depTask.date);
                updates.date = addDays(oldDate, daysToShift).toISOString().split('T')[0];
            }
            if (depTask.endDate) {
                const oldEndDate = new Date(depTask.endDate);
                updates.endDate = addDays(oldEndDate, daysToShift).toISOString().split('T')[0];
            }

            try {
                // Perform the update
                await updateMultiDayTask(depTask.id, updates);

                // Notify all assignees of the dependent task about the shift
                if (depTask.assignees && depTask.assignees.length > 0) {
                    const notifyStore = useNotificationStore.getState();
                    for (const assignee of depTask.assignees) {
                        await notifyStore.sendNotification(
                            `Ripple Effect: Your task '${depTask.title}' was automatically shifted by ${daysToShift} day(s) because a blocking task was delayed.`,
                            assignee,
                            'board',
                            depTask.id
                        );
                    }
                }

                // Recursively shift tasks that depend on THIS dependent task
                await get().shiftDependentTasks(depTask.id, daysToShift, userIdentifier);

            } catch (error) {
                console.error(`Failed to apply ripple effect to task ${depTask.id}`, error);
            }
        }

        toast.info(`Ripple Effect: Shifted ${dependentTasks.length} dependent task(s) automatically.`);
    }
}));

export default useBoardStore;
