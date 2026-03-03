import { create } from 'zustand';
import { subscribeToNotifications, markNotificationRead, markAllNotificationsRead, createNotification } from '../lib/dbService';

const useNotificationStore = create((set, get) => ({
    notifications: [],
    isLoading: true,
    unsubscribe: null,

    initListener: () => {
        const unsub = subscribeToNotifications((data) => {
            set({ notifications: data, isLoading: false });
        });
        set({ unsubscribe: unsub });
        return unsub;
    },

    stopListener: () => {
        const { unsubscribe } = get();
        if (unsubscribe) {
            unsubscribe();
            set({ unsubscribe: null });
        }
    },

    getUnreadCount: (userUid) => {
        const { notifications } = get();
        return notifications.filter(n => !n.readByUids?.includes(userUid)).length;
    },

    markAsRead: async (notifId, userUid) => {
        const { notifications } = get();
        const notif = notifications.find(n => n.id === notifId);
        if (notif) {
            await markNotificationRead(notifId, userUid, notif.readByUids);
        }
    },

    markAllAsRead: async (userUid) => {
        const { notifications } = get();
        await markAllNotificationsRead(notifications, userUid);
    },

    sendNotification: async (message, actorUid, targetModule, targetId) => {
        await createNotification({
            message,
            actorUid,
            targetModule,
            targetId
        });
    }
}));

export default useNotificationStore;
