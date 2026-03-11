import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useThemeStore = create(
    persist(
        (set, get) => ({
            theme: 'light', // 'light' or 'dark'

            toggleTheme: () => {
                const newTheme = get().theme === 'light' ? 'dark' : 'light';
                set({ theme: newTheme });
                return newTheme;
            },

            setTheme: (theme) => set({ theme }),
        }),
        {
            name: 'timeline-theme-storage', // Key used in localStorage
        }
    )
);

export default useThemeStore;
