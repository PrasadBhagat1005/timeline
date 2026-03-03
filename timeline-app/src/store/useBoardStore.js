import { create } from 'zustand';
import {
    subscribeToMultiDayTasks,
    createMultiDayTask,
    updateMultiDayTask,
    deleteMultiDayTask
} from '../lib/dbService';
import { toast } from 'sonner';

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
    }
}));

export default useBoardStore;
