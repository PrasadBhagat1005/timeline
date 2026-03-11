import { create } from 'zustand';
import {
    subscribeToMilestones,
    createMilestone,
    updateMilestone,
    deleteMilestone
} from '../lib/dbService';
import { toast } from 'sonner';

/**
 * MODULE 5: Interactive Drill-Down Milestones (The Journey)
 * Manages the global state for the SVG path connected to `milestones`.
 */
const useMilestoneStore = create((set, get) => ({
    milestones: [],
    isLoading: true,
    listenerInitialized: false,

    initMilestoneListener: () => {
        if (get().listenerInitialized) return;

        const unsubscribe = subscribeToMilestones((milestoneArray) => {
            set({ milestones: milestoneArray, isLoading: false, listenerInitialized: true });
        });

        return unsubscribe;
    },

    addMilestone: async (milestoneData) => {
        try {
            return await createMilestone(milestoneData);
        } catch (error) {
            console.error(error);
            toast.error("Failed to create milestone");
            throw error;
        }
    },

    updateMilestone: async (id, updates) => {
        try {
            await updateMilestone(id, updates);
        } catch (error) {
            console.error(error);
            toast.error("Failed to update milestone");
            throw error;
        }
    },

    addMediaToMilestone: async (id, mediaObj) => {
        try {
            const currentMilestone = get().milestones.find(m => m.id === id);
            const currentMedia = currentMilestone?.media || [];
            await updateMilestone(id, { media: [...currentMedia, mediaObj] });
            toast.success("Media attached safely to milestone");
        } catch (error) {
            console.error(error);
            toast.error("Failed to attach media");
            throw error;
        }
    },

    deleteMilestone: async (id) => {
        try {
            await deleteMilestone(id);
            toast.success("Milestone deleted");
        } catch (error) {
            console.error(error);
            toast.error("Failed to delete milestone");
            throw error;
        }
    }
}));

export default useMilestoneStore;
