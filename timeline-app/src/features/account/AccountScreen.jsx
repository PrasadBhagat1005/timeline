import { useState, useMemo } from 'react';
import useAuthStore from '../../store/useAuthStore';
import useBoardStore from '../../store/useBoardStore';
import useScheduleStore from '../../store/useScheduleStore';
import useProfileStore from '../../store/useProfileStore';
import { UserCircle, Mail, Phone, Clock, LogOut, CheckCircle2, AlertCircle, Camera, Loader2, Edit3, MessageSquareQuote, Briefcase, Users, MapPin, Terminal } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { updateProfile as updateProfileFirebase, updateEmail } from 'firebase/auth';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { auth, storage } from '../../lib/firebase';

export default function AccountScreen() {
    const { user, logout, updateUserProfile } = useAuthStore();
    const tasks = useBoardStore(state => state.tasks);
    const schedules = useScheduleStore(state => state.schedules);

    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const [isEditingEmail, setIsEditingEmail] = useState(false);
    const [emailInput, setEmailInput] = useState('');
    const [isSavingEmail, setIsSavingEmail] = useState(false);

    // Profile Store Integration
    const { profiles, updateProfile } = useProfileStore();
    const myProfile = user ? profiles[user.uid] || {} : {};

    // New Editing State
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [editName, setEditName] = useState('');
    const [editBio, setEditBio] = useState('');
    const [editRole, setEditRole] = useState('');
    const [editTeam, setEditTeam] = useState('');
    const [editLocation, setEditLocation] = useState('');
    const [editSkills, setEditSkills] = useState('');
    const [isSavingProfile, setIsSavingProfile] = useState(false);

    // Calculate User Metrics
    const metrics = useMemo(() => {
        if (!user) return { activeTasks: 0, completedTasks: 0, hoursLoggedToday: 0 };

        const userIdentifier = user.phoneNumber;

        // Filter tasks by normalizing phone numbers (Strip non-digits to ensure match)
        const checkMatch = (arr, target) => {
            const cleanTarget = target?.replace(/\D/g, '');
            return arr?.some(a => a.replace(/\D/g, '') === cleanTarget);
        };

        // 1. Board Tasks
        const userTasks = tasks.filter(t => checkMatch(t.assignees, userIdentifier));
        const activeTasks = userTasks.filter(t => t.status !== 'Done' && t.status !== 'Completed').length;
        const completedTasks = userTasks.filter(t => t.status === 'Done' || t.status === 'Completed').length;

        // 2. Timeline Hours (Today)
        const todayIso = format(new Date(), 'yyyy-MM-dd');

        // Combine both standalone schedules and board tasks with times
        const unifiedTimelineItems = [...schedules, ...tasks];

        const todaysSchedules = unifiedTimelineItems.filter(s => s.date === todayIso && checkMatch(s.assignees, userIdentifier));

        let totalMinutes = 0;
        todaysSchedules.forEach(s => {
            if (!s.startTime || !s.endTime) return;
            const [startH, startM] = s.startTime.split(':').map(Number);
            const [endH, endM] = s.endTime.split(':').map(Number);
            const startTotal = (startH * 60) + (startM || 0);
            const endTotal = (endH * 60) + (endM || 0);
            if (endTotal > startTotal) {
                totalMinutes += (endTotal - startTotal);
            }
        });
        const hoursLoggedToday = (totalMinutes / 60).toFixed(1);

        return { activeTasks, completedTasks, hoursLoggedToday };
    }, [user, tasks, schedules]);

    if (!user) return null;

    // Derived User Initials for Avatar
    const initials = user.displayName ? user.displayName.substring(0, 2).toUpperCase() : user.phoneNumber?.replace(/[^0-9]/g, '').slice(-2) || "U";

    const handlePhotoUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            return toast.error("Only image files are allowed.");
        }
        if (file.size > 50 * 1024 * 1024) { // 50MB limit
            return toast.error("File size must be under 50MB.");
        }

        const fileExt = file.name.split('.').pop();
        const storageRef = ref(storage, `avatars/${user.uid}_${Date.now()}.${fileExt}`);
        const uploadTask = uploadBytesResumable(storageRef, file);

        setIsUploadingPhoto(true);
        setUploadProgress(0);

        uploadTask.on('state_changed',
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                setUploadProgress(progress);
            },
            (error) => {
                console.error("Upload failed", error);
                toast.error(`Upload Error: ${error.message}`);
                setIsUploadingPhoto(false);
            },
            async () => {
                try {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

                    // Update Firebase Auth Profile
                    if (auth.currentUser) {
                        await updateProfileFirebase(auth.currentUser, { photoURL: downloadURL });
                        // Update local Zustand state
                        updateUserProfile({ photoURL: downloadURL });
                        toast.success("Profile picture updated!");
                    }
                } catch (err) {
                    console.error("Profile update failed", err);
                    toast.error("Failed to update profile picture setting.");
                } finally {
                    setIsUploadingPhoto(false);
                }
            }
        );
    };

    const handleEmailSave = async () => {
        if (!emailInput.trim() && !user.email) {
            setIsEditingEmail(false);
            return;
        }
        setIsSavingEmail(true);
        try {
            if (auth.currentUser) {
                await updateEmail(auth.currentUser, emailInput.trim());
                updateUserProfile({ email: emailInput.trim() });
                toast.success("Email updated successfully!");
                setIsEditingEmail(false);
            }
        } catch (err) {
            console.error("Email update failed", err);
            if (err.code === 'auth/requires-recent-login') {
                toast.error("Security requirement: Please sign out and sign back in to change your email address.");
            } else if (err.code === 'auth/operation-not-allowed') {
                toast.error("Missing Permission! You must enable 'Email/Password' as a sign-in provider in your Firebase Console.");
            } else if (err.code === 'auth/invalid-email') {
                toast.error("Please enter a validly formatted email address.");
            } else if (err.code === 'auth/email-already-in-use') {
                toast.error("That email address is already in use by another account.");
            } else {
                toast.error(`Error: ${err.message}`);
            }
        } finally {
            setIsSavingEmail(false);
        }
    };

    const handleToggleEditProfile = () => {
        if (!isEditingProfile) {
            setEditName(user.displayName || '');
            setEditBio(myProfile.bio || '');
            setEditRole(myProfile.role || '');
            setEditTeam(myProfile.team || '');
            setEditLocation(myProfile.location || '');
            setEditSkills(myProfile.skills ? myProfile.skills.join(', ') : '');
        }
        setIsEditingProfile(!isEditingProfile);
    };

    const handleSaveProfile = async () => {
        setIsSavingProfile(true);
        try {
            // Update Auth Profile for displayName
            if (auth.currentUser && editName.trim() !== user.displayName) {
                await updateProfileFirebase(auth.currentUser, { displayName: editName.trim() });
                updateUserProfile({ displayName: editName.trim() });
            }

            // Update Realtime DB for Bio, Role, Team, Location, Skills
            const profileUpdates = {};
            if (editBio.trim() !== (myProfile.bio || '')) profileUpdates.bio = editBio.trim();
            if (editRole.trim() !== (myProfile.role || '')) profileUpdates.role = editRole.trim();
            if (editTeam.trim() !== (myProfile.team || '')) profileUpdates.team = editTeam.trim();
            if (editLocation.trim() !== (myProfile.location || '')) profileUpdates.location = editLocation.trim();

            const newSkills = editSkills.split(',').map(s => s.trim()).filter(Boolean);
            const oldSkills = myProfile.skills || [];
            if (JSON.stringify(newSkills) !== JSON.stringify(oldSkills)) {
                profileUpdates.skills = newSkills;
            }

            if (Object.keys(profileUpdates).length > 0) {
                await updateProfile(profileUpdates);
            }

            toast.success("Profile saved successfully");
            setIsEditingProfile(false);
        } catch (error) {
            console.error("Save profile error", error);
            toast.error("Failed to save profile changes.");
        } finally {
            setIsSavingProfile(false);
        }
    };

    return (
        <div className="p-4 sm:p-8 w-full max-w-4xl mx-auto h-full overflow-y-auto custom-scrollbar">

            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Account Profile</h1>
                <p className="text-muted-foreground mt-1 text-sm">
                    Manage your personal group settings and view your workspace metrics.
                </p>
            </div>

            {/* Profile Overview Card */}
            <div className="bg-card border border-border rounded-xl p-8 shadow-sm mb-8 flex flex-col md:flex-row items-center md:items-start gap-8 relative overflow-hidden group/card">
                {/* Decorative Background */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />

                <div className="flex flex-col items-center gap-4 z-10">
                    <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full ring-4 ring-primary/20 shrink-0 shadow-inner group bg-card">
                        {/* Render Image or Initials */}
                        {user.photoURL ? (
                            <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover rounded-full border-4 border-background" />
                        ) : (
                            <div className="w-full h-full rounded-full bg-primary/10 text-primary flex items-center justify-center text-3xl sm:text-5xl font-bold border-4 border-background">
                                {initials}
                            </div>
                        )}

                        {/* Camera Overlay for Upload */}
                        <label className={`absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity border-4 border-transparent ${isUploadingPhoto ? 'opacity-100 cursor-not-allowed' : ''}`}>
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handlePhotoUpload}
                                disabled={isUploadingPhoto}
                            />
                            {isUploadingPhoto ? (
                                <>
                                    <Loader2 className="w-6 h-6 animate-spin text-white mb-1" />
                                    <span className="text-[10px] font-bold text-white">{Math.round(uploadProgress)}%</span>
                                </>
                            ) : (
                                <>
                                    <Camera className="w-6 h-6 text-white mb-1" />
                                    <span className="text-[10px] font-bold text-white uppercase tracking-wider">Change</span>
                                </>
                            )}
                        </label>
                    </div>

                </div>

                <div className="flex-1 text-center md:text-left z-10 w-full">
                    {isEditingProfile ? (
                        <div className="space-y-4 max-w-lg w-full">
                            <div>
                                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">Name</label>
                                <input
                                    type="text"
                                    value={editName}
                                    onChange={e => setEditName(e.target.value)}
                                    className="w-full bg-accent border-none rounded-lg p-3 text-lg font-bold focus:ring-2 focus:ring-primary focus:outline-none"
                                    placeholder="Enter your full name"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><Briefcase className="w-3 h-3" /> Role</label>
                                <input
                                    type="text"
                                    value={editRole}
                                    onChange={e => setEditRole(e.target.value)}
                                    className="w-full bg-accent border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                                    placeholder="e.g. Developer, Designer"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><MapPin className="w-3 h-3" /> Location</label>
                                <input
                                    type="text"
                                    value={editLocation}
                                    onChange={e => setEditLocation(e.target.value)}
                                    className="w-full bg-accent border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                                    placeholder="e.g. India, Remote"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><Terminal className="w-3 h-3" /> Skills</label>
                                <input
                                    type="text"
                                    value={editSkills}
                                    onChange={e => setEditSkills(e.target.value)}
                                    className="w-full bg-accent border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                                    placeholder="e.g. Java, React, UI Design, Database (comma separated)"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><MessageSquareQuote className="w-3 h-3" /> Bio</label>
                                <textarea
                                    value={editBio}
                                    onChange={e => setEditBio(e.target.value)}
                                    rows={3}
                                    className="w-full bg-accent border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none resize-none custom-scrollbar"
                                    placeholder="Full-stack developer, coffee enthusiast, problem solver..."
                                />
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button onClick={handleSaveProfile} disabled={isSavingProfile} className="bg-primary text-primary-foreground px-6 py-2 rounded-lg font-bold shadow-md hover:bg-primary/90 transition-colors flex items-center gap-2">
                                    {isSavingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                                    Save Changes
                                </button>
                                <button onClick={handleToggleEditProfile} disabled={isSavingProfile} className="bg-accent text-accent-foreground px-4 py-2 rounded-lg font-bold hover:bg-accent/80 transition-colors">
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-6 w-full">
                            {/* Step 1: Header / Name / Identity */}
                            <div className="flex flex-col items-center md:items-start gap-3 pb-6 border-b border-border/50">
                                <h2 className="text-3xl font-black text-foreground flex items-center gap-3 text-center md:text-left">
                                    {user.displayName || "Workspace Member"}
                                </h2>
                                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                                    {(myProfile.role) && (
                                        <div className="flex items-center gap-2 bg-primary/10 text-primary px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
                                            <Briefcase className="w-3.5 h-3.5" />
                                            <span>{myProfile.role}</span>
                                        </div>
                                    )}
                                    {myProfile.location && (
                                        <div className="flex items-center gap-1.5 text-muted-foreground text-sm font-medium">
                                            <MapPin className="w-4 h-4 text-primary" />
                                            {myProfile.location}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Step 2: Biography */}
                            {myProfile.bio && (
                                <div className="flex flex-col items-center md:items-start pb-6 border-b border-border/50">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                                        <MessageSquareQuote className="w-3.5 h-3.5" /> Biography
                                    </h4>
                                    <p className="text-foreground/90 max-w-xl text-sm leading-relaxed text-center md:text-left bg-accent/20 p-4 rounded-xl border border-border/30 w-full">
                                        "{myProfile.bio}"
                                    </p>
                                </div>
                            )}

                            {/* Step 3: Skills list */}
                            {myProfile.skills && myProfile.skills.length > 0 && (
                                <div className="flex flex-col items-center md:items-start pb-6 border-b border-border/50 w-full">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-1.5">
                                        <Terminal className="w-3.5 h-3.5" /> Core Skills
                                    </h4>
                                    <ul className="flex flex-wrap justify-center md:justify-start gap-2 w-full max-w-xl">
                                        {myProfile.skills.map((skill, index) => (
                                            <li key={index} className="flex items-center gap-2 bg-background border border-border/60 px-3 py-1.5 rounded-lg text-sm font-medium text-foreground shadow-sm">
                                                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                                                {skill}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Step 4: Contact Information */}
                            <div className="flex flex-col items-center md:items-start w-full">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-1.5">
                                    <UserCircle className="w-3.5 h-3.5" /> Contact Details
                                </h4>
                                <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                                    <span className="flex items-center gap-3 bg-accent/40 px-4 py-2.5 rounded-xl border border-border/30 text-sm font-medium text-foreground w-full sm:w-auto justify-center sm:justify-start">
                                        <Phone className="w-4 h-4 text-primary shrink-0" />
                                        {user.phoneNumber || "No Phone Registered"}
                                    </span>

                                    {isEditingEmail ? (
                                        <div className="flex items-center gap-2 bg-accent/40 px-4 py-2.5 rounded-xl border border-border/30 w-full max-w-md">
                                            <Mail className="w-4 h-4 text-primary shrink-0" />
                                            <input
                                                type="email"
                                                value={emailInput}
                                                onChange={(e) => setEmailInput(e.target.value)}
                                                onKeyDown={(e) => { if (e.key === 'Enter') handleEmailSave(); }}
                                                placeholder="Enter email address"
                                                className="bg-transparent border-none outline-none text-sm w-full focus:ring-0 p-0 text-foreground text-center sm:text-left"
                                                autoFocus
                                            />
                                            <button
                                                onClick={handleEmailSave}
                                                disabled={isSavingEmail}
                                                className="bg-primary text-primary-foreground p-1 rounded-md hover:bg-primary/80 transition-colors shrink-0"
                                            >
                                                {isSavingEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            className="flex items-center gap-3 bg-accent/40 hover:bg-accent/60 px-4 py-2.5 rounded-xl border border-border/30 text-sm font-medium text-foreground transition-colors w-full sm:w-auto justify-center sm:justify-start group"
                                            onClick={() => {
                                                setEmailInput(user.email || '');
                                                setIsEditingEmail(true);
                                            }}
                                            title="Click to edit email"
                                        >
                                            <Mail className="w-4 h-4 text-primary shrink-0 group-hover:scale-110 transition-transform" />
                                            {user.email || "No Email Registered"}
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Action Buttons Row */}
                            <div className="mt-8 pt-6 border-t border-border/50 flex flex-col sm:flex-row gap-3 items-center justify-center md:justify-start w-full">
                                <button
                                    onClick={handleToggleEditProfile}
                                    className="px-6 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300 rounded-lg font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg w-full sm:w-auto"
                                >
                                    <Edit3 className="w-4 h-4" />
                                    Edit Profile
                                </button>
                                <button
                                    onClick={logout}
                                    className="px-6 py-2.5 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-all duration-300 rounded-lg font-bold flex items-center justify-center gap-2 shadow-sm w-full sm:w-auto"
                                >
                                    <LogOut className="w-4 h-4" />
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    )}


                </div>
            </div>

            {/* Metrics Dashboard */}
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-foreground">
                <UserCircle className="w-5 h-5 text-primary" /> Your Activity Metrics
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                {/* Metric 1 */}
                <div className="bg-card border border-border rounded-xl p-5 shadow-sm group hover:border-primary/50 hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Active Tasks</span>
                        <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500 group-hover:scale-110 transition-transform">
                            <AlertCircle className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="text-4xl font-black text-foreground">{metrics.activeTasks}</div>
                    <p className="text-xs text-muted-foreground mt-2 font-medium">Currently assigned on the Board</p>
                </div>

                {/* Metric 2 */}
                <div className="bg-card border border-border rounded-xl p-5 shadow-sm group hover:border-primary/50 hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Completed</span>
                        <div className="p-2 bg-green-500/10 rounded-lg text-green-500 group-hover:scale-110 transition-transform">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="text-4xl font-black text-foreground">{metrics.completedTasks}</div>
                    <p className="text-xs text-muted-foreground mt-2 font-medium">Tasks resolved in history</p>
                </div>

                {/* Metric 3 */}
                <div className="bg-card border border-border rounded-xl p-5 shadow-sm group hover:border-primary/50 hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Scheduled Today</span>
                        <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500 group-hover:scale-110 transition-transform">
                            <Clock className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="text-4xl font-black text-foreground flex items-baseline gap-1">
                        {metrics.hoursLoggedToday} <span className="text-base font-bold text-muted-foreground">hrs</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 font-medium">Booked on the Daily Timeline</p>
                </div>
            </div>

            {/* Security Section Placeholder */}
            <div className="bg-accent/30 border border-border rounded-xl p-6">
                <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4">Security Settings</h4>
                <div className="flex items-center justify-between py-3 border-b border-border/50">
                    <div>
                        <p className="font-semibold text-foreground text-sm">Two-Factor Authentication</p>
                        <p className="text-xs text-muted-foreground mt-1">Firebase SMS authentication is currently enabled manually by the Workspace Admin.</p>
                    </div>
                    <div className="px-3 py-1 bg-green-500/10 text-green-500 font-bold text-[10px] rounded hover:bg-green-500/20 uppercase tracking-widest">
                        Enforced
                    </div>
                </div>
                <div className="flex items-center justify-between py-3">
                    <div>
                        <p className="font-semibold text-foreground text-sm">Workspace Permissions</p>
                        <p className="text-xs text-muted-foreground mt-1">Standard Member access to Timeline grouping.</p>
                    </div>
                    <div className="px-3 py-1 bg-primary/10 text-primary font-bold text-[10px] rounded uppercase tracking-widest border border-primary/20">
                        View/Edit
                    </div>
                </div>
            </div>

        </div>
    );
}
