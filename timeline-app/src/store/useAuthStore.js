import { create } from 'zustand';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';

const getApprovedNumbers = () => {
    const envNumbers = import.meta.env.VITE_APPROVED_PHONE_NUMBERS;
    if (!envNumbers) return [];
    return envNumbers.split(',').map(num => num.trim());
};

const useAuthStore = create((set, get) => ({
    user: null,
    isAuthenticated: false,
    isAllowed: false,
    isAuthLoaded: false, // Prevents flickers while Firebase checks initial state

    // Initialize Auth Listener
    initAuthListener: () => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                const phoneNumber = firebaseUser.phoneNumber;
                const approvedNumbers = getApprovedNumbers();

                // Global Access Guard logic
                // If the number exists and is in the approved list, grant access.
                // During local dev, if VITE_APPROVED_PHONE_NUMBERS is entirely empty, we could theoretically block everyone,
                // but let's strictly enforce whatever is in the env.
                const allowed = approvedNumbers.includes(phoneNumber);

                if (!allowed && phoneNumber) {
                    // If they successfully used OTP code but aren't on the list, log them back out to enforce guard.
                    signOut(auth).catch(console.error);
                    set({
                        user: null,
                        isAuthenticated: false,
                        isAllowed: false,
                        isAuthLoaded: true
                    });
                    return;
                }

                if (allowed) {
                    // Sync basic auth info to public profile so other team members can see it
                    import('../lib/dbService').then(({ updateUserProfileData }) => {
                        updateUserProfileData(firebaseUser.uid, {
                            phoneNumber: firebaseUser.phoneNumber,
                            displayName: firebaseUser.displayName || '',
                            photoURL: firebaseUser.photoURL || ''
                        }).catch(console.error);
                    });
                }

                set({
                    user: firebaseUser,
                    isAuthenticated: true,
                    isAllowed: allowed,
                    isAuthLoaded: true
                });
            } else {
                set({
                    user: null,
                    isAuthenticated: false,
                    isAllowed: false,
                    isAuthLoaded: true
                });
            }
        });

        return unsubscribe;
    },

    logout: async () => {
        try {
            await signOut(auth);
            set({ user: null, isAuthenticated: false, isAllowed: false });
        } catch (error) {
            console.error("Logout failed:", error);
        }
    },

    updateUserProfile: (updates) => {
        set((state) => ({
            user: state.user ? { ...state.user, ...updates } : null
        }));
    }
}));

export default useAuthStore;
