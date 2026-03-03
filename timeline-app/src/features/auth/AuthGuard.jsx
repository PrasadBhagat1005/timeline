import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import { Loader2 } from 'lucide-react';

export default function AuthGuard() {
    const { isAuthLoaded, isAuthenticated, isAllowed, user } = useAuthStore();

    // If Firebase is still figuring out the session on reload
    if (!isAuthLoaded) {
        return (
            <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-foreground">
                <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
                <p className="text-sm text-muted-foreground">Verifying access...</p>
            </div>
        );
    }

    // If user is truly logged in but not allowed (whitelist fail)
    if (isAuthenticated && !isAllowed) {
        // They get booted back to login via the observer, but just in case they land here directly:
        return <Navigate to="/login" replace />;
    }

    // Not logged in at all
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // They are authenticated and allowed (phone matched whitelist)
    return <Outlet />;
}
