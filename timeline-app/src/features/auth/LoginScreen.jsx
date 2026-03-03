import { useState, useEffect } from 'react';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import useAuthStore from '../../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import { Phone, ShieldCheck, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginScreen() {
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState('PHONE'); // PHONE | OTP | VERIFYING
    const [confirmationResult, setConfirmationResult] = useState(null);

    const { isAuthenticated, isAllowed, user } = useAuthStore();
    const navigate = useNavigate();

    // Redirect if already authenticated and allowed
    useEffect(() => {
        if (isAuthenticated && isAllowed) {
            navigate('/', { replace: true });
        }
    }, [isAuthenticated, isAllowed, navigate]);

    // Handle Unauthorized scenario for a user who logged in but isn't on the list
    // The AuthStore listener will catch them and log them out, but we can show a specific UI.
    // We'll rely on a basic error toast for now if the store signs them out immediately.

    useEffect(() => {
        // Setup invisible recaptcha
        if (!window.recaptchaVerifier) {
            window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-wrapper', {
                'size': 'invisible',
                'callback': () => {
                    // reCAPTCHA solved, allow signInWithPhoneNumber.
                }
            });
        }
    }, []);

    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (!phone) return toast.error("Please enter a valid phone number");

        // Auto-format for E.164 if they forgot the + (Basic fallback, assume US/Canada or require full format)
        const formattedPhone = phone.startsWith('+') ? phone : `+${phone}`;

        try {
            setStep('VERIFYING');
            const appVerifier = window.recaptchaVerifier;
            const result = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
            setConfirmationResult(result);
            setStep('OTP');
            toast.success("OTP sent to your phone");
        } catch (err) {
            console.error(err);
            toast.error("Failed to send OTP. Ensure phone format includes country code (e.g. +1).");
            setStep('PHONE');
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        if (!otp || otp.length !== 6) return toast.error("Enter the 6-digit code");

        try {
            setStep('VERIFYING');
            await confirmationResult.confirm(otp);

            // Zustand Auth listener handles the rest (checking allowance and redirecting)
            toast.success("Verified successfully");
        } catch (err) {
            console.error(err);
            toast.error("Invalid OTP code.");
            setStep('OTP');
        }
    };

    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
            <div id="recaptcha-wrapper"></div>

            <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-lg p-8 relative overflow-hidden">
                {/* Aesthetic Background Blob */}
                <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-blue-500/10 blur-2xl pointer-events-none"></div>

                <div className="flex flex-col items-center mb-8">
                    <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mb-4">
                        <ShieldCheck className="w-6 h-6" />
                    </div>
                    <h1 className="text-2xl font-bold text-foreground">Timeline App</h1>
                    <p className="text-muted-foreground text-sm flex items-center gap-1 mt-1">
                        Group Workspace Authentication
                    </p>
                </div>

                {step === 'PHONE' && (
                    <form onSubmit={handleSendOtp} className="space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="phone" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Phone Number
                            </label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <input
                                    id="phone"
                                    type="tel"
                                    placeholder="+1 (555) 000-0000"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    required
                                />
                            </div>
                        </div>
                        <button
                            type="submit"
                            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
                        >
                            Send OTP
                        </button>
                    </form>
                )}

                {step === 'OTP' && (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="otp" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Verification Code
                            </label>
                            <input
                                id="otp"
                                type="text"
                                maxLength="6"
                                placeholder="000000"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-center text-xl tracking-widest ring-offset-background file:border-0 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                required
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <button
                                type="submit"
                                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
                            >
                                Verify & Login
                            </button>
                            <button
                                type="button"
                                onClick={() => setStep('PHONE')}
                                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 w-full"
                            >
                                Use different number
                            </button>
                        </div>
                    </form>
                )}

                {step === 'VERIFYING' && (
                    <div className="flex flex-col items-center justify-center py-6 space-y-4">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground animate-pulse">Processing request...</p>
                    </div>
                )}
            </div>
        </div>
    );
}
