import { ref, onValue, push, set as firebaseSet, update, remove, get } from 'firebase/database';
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from './firebase';

/**
 * MODULE 6: Centralized Firebase Services
 * Separating the monolithic 'tasks' node into distinct modules.
 */

// --- MODULE 3: Multi-Day Tasks (The Board) ---
export const subscribeToMultiDayTasks = (callback) => {
    const tasksRef = ref(db, 'multi_day_tasks');
    return onValue(tasksRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const tasksArray = Object.entries(data).map(([id, task]) => ({ id, ...task }));
            callback(tasksArray);
        } else {
            callback([]);
        }
    }, (error) => {
        console.error("Multi-Day Tasks Listener Error:", error);
        callback([]);
    });
};

export const createMultiDayTask = async (taskData) => {
    const tasksRef = ref(db, 'multi_day_tasks');
    const newTaskRef = push(tasksRef);
    await firebaseSet(newTaskRef, taskData);
    return newTaskRef.key;
};

export const updateMultiDayTask = async (id, updates) => {
    const taskRef = ref(db, `multi_day_tasks/${id}`);
    await update(taskRef, updates);
};

export const deleteMultiDayTask = async (id) => {
    const taskRef = ref(db, `multi_day_tasks/${id}`);
    await remove(taskRef);
};


// --- MODULE 4: Daily Schedule (The Gantt) ---
// Filtering by date is done client-side after subscription, or we could structure db as `daily_schedule/YYYY-MM-DD`
export const subscribeToDailySchedule = (callback) => {
    const scheduleRef = ref(db, 'daily_schedule');
    return onValue(scheduleRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const scheduleArray = Object.entries(data).map(([id, item]) => ({ id, ...item }));
            callback(scheduleArray);
        } else {
            callback([]);
        }
    }, (error) => {
        console.error("Daily Schedule Listener Error:", error);
        callback([]);
    });
};

export const createDailySchedule = async (scheduleData) => {
    const scheduleRef = ref(db, 'daily_schedule');
    const newRef = push(scheduleRef);
    await firebaseSet(newRef, scheduleData);
    return newRef.key;
};

export const updateDailySchedule = async (id, updates) => {
    const scheduleRef = ref(db, `daily_schedule/${id}`);
    await update(scheduleRef, updates);
};

export const deleteDailySchedule = async (id) => {
    const scheduleRef = ref(db, `daily_schedule/${id}`);
    await remove(scheduleRef);
};


// --- MODULE 5: Milestones (The Journey) ---
export const subscribeToMilestones = (callback) => {
    const milestonesRef = ref(db, 'milestones');
    return onValue(milestonesRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const milestonesArray = Object.entries(data).map(([id, ms]) => ({ id, ...ms }));
            callback(milestonesArray);
        } else {
            callback([]);
        }
    }, (error) => {
        console.error("Milestones Listener Error:", error);
        callback([]);
    });
};

export const createMilestone = async (milestoneData) => {
    const milestonesRef = ref(db, 'milestones');
    const newRef = push(milestonesRef);
    await firebaseSet(newRef, milestoneData);
    return newRef.key;
};

export const updateMilestone = async (id, updates) => {
    const milestoneRef = ref(db, `milestones/${id}`);
    await update(milestoneRef, updates);
};

export const deleteMilestone = async (id) => {
    const milestoneRef = ref(db, `milestones/${id}`);
    await remove(milestoneRef);
};

export const uploadMilestoneMedia = async (file, milestoneId) => {
    const fileExtension = file.name.split('.').pop();
    const uniqueFileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExtension}`;
    const mediaRef = storageRef(storage, `milestone_media/${milestoneId}/${uniqueFileName}`);

    const uploadTask = await uploadBytesResumable(mediaRef, file);
    const downloadURL = await getDownloadURL(uploadTask.ref);
    return { url: downloadURL, type: file.type, name: file.name };
};

export const uploadTaskImage = async (file) => {
    const fileExtension = file.name.split('.').pop();
    const uniqueFileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExtension}`;
    const mediaRef = storageRef(storage, `task_images/${uniqueFileName}`);

    const uploadTask = await uploadBytesResumable(mediaRef, file);
    return await getDownloadURL(uploadTask.ref);
};

// --- MODULE 7: Notifications ---
export const subscribeToNotifications = (callback) => {
    const notifRef = ref(db, 'notifications');
    return onValue(notifRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const notifArray = Object.entries(data).map(([id, n]) => ({ id, ...n }));
            // Most recent first
            notifArray.sort((a, b) => b.timestamp - a.timestamp);
            callback(notifArray);
        } else {
            callback([]);
        }
    }, (error) => {
        console.error("Notifications Listener Error:", error);
        callback([]);
    });
};

export const createNotification = async (notificationData) => {
    const notifRef = ref(db, 'notifications');
    const newRef = push(notifRef);
    await firebaseSet(newRef, {
        ...notificationData,
        timestamp: Date.now(),
        readByUids: []
    });
    return newRef.key;
};

export const markNotificationRead = async (notifId, userUid, currentReadList = []) => {
    if (currentReadList.includes(userUid)) return;
    const notifRef = ref(db, `notifications/${notifId}/readByUids`);
    await firebaseSet(notifRef, [...currentReadList, userUid]);
};

export const markAllNotificationsRead = async (notifications, userUid) => {
    const updates = {};
    notifications.forEach(notif => {
        if (!notif.readByUids?.includes(userUid)) {
            updates[`${notif.id}/readByUids`] = [...(notif.readByUids || []), userUid];
        }
    });
    if (Object.keys(updates).length > 0) {
        const notifRef = ref(db, 'notifications');
        await update(notifRef, updates);
    }
};

// --- MODULE 8: User Profile System ---

export const subscribeToProfiles = (callback) => {
    const profilesRef = ref(db, 'profiles');
    return onValue(profilesRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const profilesArray = Object.entries(data).map(([id, p]) => ({ id, ...p }));
            callback(profilesArray);
        } else {
            callback([]);
        }
    }, (error) => {
        console.error("Profiles Listener Error:", error);
        callback([]);
    });
};

export const updateUserProfileData = async (uid, updates) => {
    const profileRef = ref(db, `profiles/${uid}`);
    await update(profileRef, updates);
};

export const followUser = async (currentUid, targetUid) => {
    const currentFollowingRef = ref(db, `profiles/${currentUid}/following`);
    const targetFollowersRef = ref(db, `profiles/${targetUid}/followers`);

    // Using simple array updates. In a heavy production app, these would be indexed nodes or transactions.
    await update(ref(db), {
        [`profiles/${currentUid}/following/${targetUid}`]: true,
        [`profiles/${targetUid}/followers/${currentUid}`]: true
    });
};

export const unfollowUser = async (currentUid, targetUid) => {
    await update(ref(db), {
        [`profiles/${currentUid}/following/${targetUid}`]: null,
        [`profiles/${targetUid}/followers/${currentUid}`]: null
    });
};
