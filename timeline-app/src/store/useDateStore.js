import { create } from 'zustand';
import { format, startOfDay } from 'date-fns';

const useDateStore = create((set, get) => ({
    // Initialize to today's date, stripped of time to avoid confusion in simple filters
    currentDate: startOfDay(new Date()),

    // Set a specific date object
    setDate: (date) => set({ currentDate: startOfDay(date) }),

    // Helper to jump to today quickly
    setToday: () => set({ currentDate: startOfDay(new Date()) })
}));

export default useDateStore;
