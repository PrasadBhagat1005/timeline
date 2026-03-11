import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useEffect, useRef } from 'react';
import useBoardStore from '../store/useBoardStore';
import useScheduleStore from '../store/useScheduleStore';
import useMilestoneStore from '../store/useMilestoneStore';
import useNotificationStore from '../store/useNotificationStore';
import useAuthStore from '../store/useAuthStore';
import { toast } from 'sonner';
import useThemeStore from '../store/useThemeStore';

export default function AppLayout() {
    const { user } = useAuthStore();
    const theme = useThemeStore(state => state.theme);
    const notifications = useNotificationStore(state => state.notifications);
    const isFirstLoad = useRef(true);
    const lastSeenNotifId = useRef(null);
    const initBoardListener = useBoardStore(state => state.initBoardListener);
    const initScheduleListener = useScheduleStore(state => state.initScheduleListener);
    const initMilestoneListener = useMilestoneStore(state => state.initMilestoneListener);
    const initNotificationListener = useNotificationStore(state => state.initListener);

    useEffect(() => {
        const unsubscribeBoard = initBoardListener();
        const unsubscribeSchedule = initScheduleListener();
        const unsubscribeMilestone = initMilestoneListener();
        const unsubscribeNotification = initNotificationListener();

        return () => {
            if (unsubscribeBoard) unsubscribeBoard();
            if (unsubscribeSchedule) unsubscribeSchedule();
            if (unsubscribeMilestone) unsubscribeMilestone();
            if (unsubscribeNotification) unsubscribeNotification();
        };
    }, [initBoardListener, initScheduleListener, initMilestoneListener, initNotificationListener]);

    // Apply strict Global Theme from Zustand store targeting Document <html> directly
    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
    }, [theme]);


    // Module 7: Toast Controller
    useEffect(() => {
        if (notifications.length === 0) return;

        if (isFirstLoad.current) {
            isFirstLoad.current = false;
            lastSeenNotifId.current = notifications[0].id;
            return;
        }

        if (notifications[0].id !== lastSeenNotifId.current) {
            const userIdentifier = user?.uid || user?.phoneNumber;

            for (const notif of notifications) {
                if (notif.id === lastSeenNotifId.current) break;

                // Don't toast our own actions
                if (notif.actorUid !== userIdentifier) {
                    toast.info(notif.message, {
                        icon: '🔔',
                        duration: 5000
                    });
                }
            }
            lastSeenNotifId.current = notifications[0].id;
        }
    }, [notifications, user]);

    return (
        <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
            {/* Fixed Sidebar */}
            <Sidebar />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col h-full relative">
                {/* Fixed Top Header */}
                <Header />

                {/* Scrollable Page View */}
                <main className="flex-1 overflow-y-auto w-full relative pb-10">
                    {/* This Outlet renders the specific route (e.g. Dashboard, Timeline, Milestones) */}
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
