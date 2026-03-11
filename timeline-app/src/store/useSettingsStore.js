import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Global persisted settings store.
 * All settings are saved to localStorage and survive page reloads.
 */
const useSettingsStore = create(
    persist(
        (set) => ({
            // Notifications
            notif_taskUpdates: true,
            notif_milestoneAlerts: true,
            notif_teamActivity: true,
            notif_soundEnabled: true,
            notif_quizReminders: false,

            // Display
            display_showTeamAvatars: true,
            display_compactMode: false,
            display_showWeekNumbers: false,

            // Privacy
            privacy_showOnlineStatus: true,
            privacy_shareWorkloadData: true,
            privacy_allowFollowers: true,

            setSetting: (key, value) => set({ [key]: value }),

            resetAll: () => set({
                notif_taskUpdates: true,
                notif_milestoneAlerts: true,
                notif_teamActivity: true,
                notif_soundEnabled: true,
                notif_quizReminders: false,
                display_showTeamAvatars: true,
                display_compactMode: false,
                display_showWeekNumbers: false,
                privacy_showOnlineStatus: true,
                privacy_shareWorkloadData: true,
                privacy_allowFollowers: true,
            }),
        }),
        {
            name: 'timeline-settings-storage',
        }
    )
);

export default useSettingsStore;
