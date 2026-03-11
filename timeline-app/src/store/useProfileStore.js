import { create } from 'zustand';
import {
    subscribeToProfiles,
    updateUserProfileData,
    followUser,
    unfollowUser
} from '../lib/dbService';
import useAuthStore from './useAuthStore';

const envNumbers = import.meta.env.VITE_APPROVED_PHONE_NUMBERS || '';
const baseTeamList = envNumbers ? envNumbers.split(',').map(n => n.trim()) : [];

const useProfileStore = create((set, get) => ({
    profiles: {}, // Map of uid -> profile data
    isLoading: true,
    unsubscribe: null,
    teamList: baseTeamList,

    getProfile: (phone) => {
        const { profiles } = get();
        return Object.values(profiles).find(p => p.phoneNumber === phone) || null;
    },

    getDisplayName: (phone) => {
        if (!phone) return 'Unassigned';
        const user = useAuthStore.getState().user;
        if (phone === user?.phoneNumber && user?.displayName) return user.displayName;
        const profile = get().getProfile(phone);
        if (profile?.displayName) return profile.displayName;
        const digits = phone.replace(/\D/g, '') || '';
        return digits.length >= 4 ? `User •${digits.slice(-4)}` : phone;
    },

    getInitials: (name) => {
        if (!name) return '';
        const parts = name.trim().split(' ').filter(Boolean);
        return parts.length >= 2
            ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
            : name.substring(0, 2).toUpperCase();
    },

    init: () => {
        if (get().unsubscribe) return;

        const unsub = subscribeToProfiles((profilesArray) => {
            const profilesMap = {};
            profilesArray.forEach(p => {
                profilesMap[p.id] = p;
            });
            set({ profiles: profilesMap, isLoading: false });
        });

        set({ unsubscribe: unsub });
    },

    cleanup: () => {
        const { unsubscribe } = get();
        if (unsubscribe) unsubscribe();
        set({ profiles: {}, isLoading: true, unsubscribe: null });
    },

    updateProfile: async (updates) => {
        const user = useAuthStore.getState().user;
        if (!user) return;
        await updateUserProfileData(user.uid, updates);
    },

    follow: async (targetUid) => {
        const user = useAuthStore.getState().user;
        if (!user) return;
        if (user.uid === targetUid) return; // Cannot follow self
        await followUser(user.uid, targetUid);
    },

    unfollow: async (targetUid) => {
        const user = useAuthStore.getState().user;
        if (!user) return;
        await unfollowUser(user.uid, targetUid);
    }
}));

// Initialize eagerly so profiles are ready
useProfileStore.getState().init();

export default useProfileStore;
