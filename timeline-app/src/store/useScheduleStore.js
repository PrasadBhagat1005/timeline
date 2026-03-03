import { create } from 'zustand';
import {
    subscribeToDailySchedule,
    createDailySchedule,
    updateDailySchedule,
    deleteDailySchedule
} from '../lib/dbService';
import { toast } from 'sonner';

/**
 * MODULE 4: Strict Daily Schedule Timeline (The Gantt)
 * Manages the global state for the hourly grid connected to `daily_schedule`.
 */
const useScheduleStore = create((set, get) => ({
    schedules: [],
    isLoading: true,
    listenerInitialized: false,

    initScheduleListener: () => {
        if (get().listenerInitialized) return;

        const unsubscribe = subscribeToDailySchedule((scheduleArray) => {
            set({ schedules: scheduleArray, isLoading: false, listenerInitialized: true });
        });

        return unsubscribe;
    },

    addSchedule: async (scheduleData) => {
        try {
            return await createDailySchedule(scheduleData);
        } catch (error) {
            console.error(error);
            toast.error("Failed to create schedule block");
            throw error;
        }
    },

    updateSchedule: async (id, updates) => {
        try {
            await updateDailySchedule(id, updates);
        } catch (error) {
            console.error(error);
            toast.error("Failed to update schedule block");
            throw error;
        }
    },

    deleteSchedule: async (id) => {
        try {
            await deleteDailySchedule(id);
            toast.success("Schedule block removed");
        } catch (error) {
            console.error(error);
            toast.error("Failed to delete schedule block");
            throw error;
        }
    }
}));

export default useScheduleStore;
