import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    ArrowLeft,
    ShieldCheck,
    User,
    Monitor,
    KeyRound,
    Lock,
    CheckCircle2,
    AlertTriangle,
    Loader2,
    Save
} from 'lucide-react';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { authApi } from '@/features/authentication/API/authAPI';
import type { CurrentUserProfile } from '@/types/AuthTypes';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';
import { MemberIdentityCard } from './Components/Profile/MemberIdentityCard';
import { ProfileManagementShortcuts } from './Components/Profile/ProfileManagementShortcuts';
import { TwoFactorSecurityCard } from './Components/Profile/TwoFactorSecurityCard';
import { HardwareSecurityKeyCard } from './Components/Profile/HardwareSecurityKeyCard';
import { MyActiveSessionsCard } from './Components/Profile/MyActiveSessionsCard';

export default function ProfilePage() {
    const { t } = useTranslation();
    const { user, setCredentials } = useAuthStore();
    const { companyInfo } = useSiteSettings();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState<'overview' | 'sessions' | 'hardwareKeys'>('overview');
    const [profile, setProfile] = useState<CurrentUserProfile | null>(null);
    const [loadingProfile, setLoadingProfile] = useState(true);

    // Feedback states
    const [copiedEmail, setCopiedEmail] = useState(false);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Profile form state
    const [firstName, setFirstName] = useState(user?.firstName || '');
    const [lastName, setLastName] = useState(user?.lastName || '');
    const [email, setEmail] = useState(user?.email || '');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [jobTitle, setJobTitle] = useState('');
    const [department, setDepartment] = useState('');
    const [region, setRegion] = useState('');
    const [bio, setBio] = useState('');
    const [savingProfile, setSavingProfile] = useState(false);

    // Password rotation state
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordTotpCode, setPasswordTotpCode] = useState('');
    const [changingPassword, setChangingPassword] = useState(false);

    const loadProfile = useCallback(async () => {
        setLoadingProfile(true);
        try {
            const me = await authApi.getMe();
            setProfile(me);
            setFirstName(me.firstName);
            setLastName(me.lastName);
            setEmail(me.email);
            setPhoneNumber(me.phoneNumber || '');
            setJobTitle(me.jobTitle || '');
            setDepartment(me.department || '');
            setRegion(me.region || '');
            setBio(me.bio || '');
        } catch (err: unknown) {
            setErrorMsg(err instanceof Error ? err.message : t('common.error', 'Unable to load profile.'));
        } finally {
            setLoadingProfile(false);
        }
    }, [t]);

    useEffect(() => {
        void loadProfile();
    }, [loadProfile]);

    const showSuccess = (msg: string) => {
        setErrorMsg(null);
        setSuccessMsg(msg);
        setTimeout(() => setSuccessMsg(null), 5000);
    };

    const showError = (msg: string) => {
        setSuccessMsg(null);
        setErrorMsg(msg);
    };

    const isSuperAdmin = user?.roles?.includes('Admin') ?? false;
    const hasManagementAccess =
        isSuperAdmin ||
        (user?.permissions?.includes('Permissions.Users.View') ?? false) ||
        (user?.permissions?.includes('Permissions.Settings.View') ?? false) ||
        (user?.permissions?.includes('Permissions.Catalog.View') ?? false);

    const initials = user
        ? `${user.firstName?.charAt(0) || ''}${user.lastName?.charAt(0) || ''}`.toUpperCase()
        : 'U';

    const handleCopyEmail = async () => {
        if (!user?.email) return;
        try {
            await navigator.clipboard.writeText(user.email);
            setCopiedEmail(true);
            setTimeout(() => setCopiedEmail(false), 2000);
        } catch {
            // Clipboard restricted
        }
    };

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingProfile(true);
        try {
            await authApi.updateProfile({
                firstName,
                lastName,
                email,
                phoneNumber: phoneNumber || undefined,
                jobTitle: jobTitle || undefined,
                department: department || undefined,
                region: region || undefined,
                bio: bio || undefined
            });
            if (user) {
                setCredentials({
                    ...user,
                    firstName,
                    lastName,
                    email
                });
            }
            showSuccess(t('profileSecurity.identity.profileSaved'));
            await loadProfile();
        } catch (err: unknown) {
            showError(err instanceof Error ? err.message : t('common.error', 'Failed to update profile.'));
        } finally {
            setSavingProfile(false);
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            showError(t('profileSecurity.password.mismatchError'));
            return;
        }
        setChangingPassword(true);
        try {
            await authApi.changePassword({
                currentPassword,
                newPassword,
                twoFactorCode: profile?.twoFactorEnabled ? passwordTotpCode.trim() : undefined
            });
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setPasswordTotpCode('');
            showSuccess(t('profileSecurity.password.updatedSuccess'));
        } catch (err: unknown) {
            showError(err instanceof Error ? err.message : t('common.error', 'Failed to change password.'));
        } finally {
            setChangingPassword(false);
        }
    };

    const handleLogout = async () => {
        await authApi.logout();
    };

    return (
        <>
            <SeoHelmet meta={seoConfig.profile()} />
            <div className="min-h-screen pt-28 pb-20 px-4 sm:px-6 md:px-12 lg:px-16 max-w-[1600px] mx-auto animate-fade-in">
                {/* Top Navigation Bar */}
                <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-secondary/15 text-secondary border border-secondary/30">
                                <ShieldCheck className="w-3 h-3" />
                                {t('profileSecurity.eyebrow')}
                            </span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-text-heading tracking-tight">
                            {t('profileSecurity.title')}
                        </h1>
                        <p className="text-sm text-text-body mt-1">
                            {t('profileSecurity.subtitle')}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="self-start sm:self-auto px-4 py-2.5 rounded-xl text-xs font-bold bg-surface-raised hover:bg-state-hover border border-border-subtle text-text-body flex items-center gap-2 transition-all cursor-pointer"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                        <span>{t('profile.goBack')}</span>
                    </button>
                </div>

                {/* Mandatory 2FA Enforcement Notice */}
                {user?.requiresTwoFactorSetup && !profile?.twoFactorEnabled && (
                    <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-3">
                        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                        <span className="font-semibold">{t('auth.twoFactor.setupRequiredNotice')}</span>
                    </div>
                )}

                {successMsg && (
                    <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{successMsg}</span>
                    </div>
                )}

                {errorMsg && (
                    <div className="mb-6 p-4 rounded-2xl bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column: Member Card & Identity (4 Cols) */}
                    <div className="lg:col-span-4 space-y-6">
                        <MemberIdentityCard
                            user={user}
                            initials={initials}
                            copiedEmail={copiedEmail}
                            companyInfo={companyInfo}
                            onCopyEmail={handleCopyEmail}
                            onLogout={handleLogout}
                        />

                        {hasManagementAccess && (
                            <ProfileManagementShortcuts isSuperAdmin={isSuperAdmin} />
                        )}
                    </div>

                    {/* Right Column: Personal Security Hub (8 Cols) */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Navigation Tabs */}
                        <div className="inline-flex flex-wrap p-1 rounded-2xl bg-surface-raised border border-border-subtle text-xs font-bold gap-1">
                            <button
                                type="button"
                                onClick={() => setActiveTab('overview')}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer ${
                                    activeTab === 'overview'
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : 'text-text-caption hover:text-text-heading'
                                }`}
                            >
                                <User className="w-3.5 h-3.5" />
                                <span>{t('profileSecurity.tabs.overview')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('sessions')}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer ${
                                    activeTab === 'sessions'
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : 'text-text-caption hover:text-text-heading'
                                }`}
                            >
                                <Monitor className="w-3.5 h-3.5" />
                                <span>{t('profileSecurity.tabs.sessions')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('hardwareKeys')}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer ${
                                    activeTab === 'hardwareKeys'
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : 'text-text-caption hover:text-text-heading'
                                }`}
                            >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>{t('profileSecurity.tabs.hardwareKeys')}</span>
                            </button>
                        </div>

                        {loadingProfile && !profile ? (
                            <div className="p-16 rounded-2xl bg-surface-raised border border-border-subtle flex justify-center">
                                <Loader2 className="w-7 h-7 animate-spin text-secondary" />
                            </div>
                        ) : activeTab === 'overview' ? (
                            <div className="space-y-6">
                                {/* 1. TOTP 2FA Card */}
                                <TwoFactorSecurityCard
                                    twoFactorEnabled={profile?.twoFactorEnabled ?? false}
                                    onStatusChanged={loadProfile}
                                    onNotify={showSuccess}
                                    onError={showError}
                                />

                                {/* 2. Profile Identity Editor */}
                                <form onSubmit={handleSaveProfile} className="bg-surface-raised border border-border-subtle rounded-2xl p-6 space-y-4 shadow-sm">
                                    <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                                        <h3 className="text-base font-heading font-bold text-text-heading">
                                            {t('profile.accountInfoTitle')}
                                        </h3>
                                        {profile?.accountCode && (
                                            <span className="px-2.5 py-1 rounded-lg bg-surface border border-border-subtle font-mono text-[11px] text-text-caption">
                                                {t('profileSecurity.identity.accountCode')}: <strong className="text-text-heading">{profile.accountCode}</strong>
                                            </span>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profile.firstName')}</label>
                                            <input
                                                type="text"
                                                required
                                                value={firstName}
                                                onChange={(e) => setFirstName(e.target.value)}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profile.lastName')}</label>
                                            <input
                                                type="text"
                                                required
                                                value={lastName}
                                                onChange={(e) => setLastName(e.target.value)}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profileSecurity.identity.jobTitle')}</label>
                                            <input
                                                type="text"
                                                value={jobTitle}
                                                onChange={(e) => setJobTitle(e.target.value)}
                                                placeholder={t('profileSecurity.identity.jobTitlePlaceholder')}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profileSecurity.identity.department')}</label>
                                            <input
                                                type="text"
                                                value={department}
                                                onChange={(e) => setDepartment(e.target.value)}
                                                placeholder={t('profileSecurity.identity.departmentPlaceholder')}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profileSecurity.identity.region')}</label>
                                            <input
                                                type="text"
                                                value={region}
                                                onChange={(e) => setRegion(e.target.value)}
                                                placeholder={t('profileSecurity.identity.regionPlaceholder')}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profileSecurity.identity.phone')}</label>
                                            <input
                                                type="text"
                                                value={phoneNumber}
                                                onChange={(e) => setPhoneNumber(e.target.value)}
                                                placeholder={t('profileSecurity.identity.phonePlaceholder')}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5 text-xs">
                                        <label className="font-bold text-text-heading">{t('profileSecurity.identity.bio')}</label>
                                        <textarea
                                            rows={3}
                                            value={bio}
                                            onChange={(e) => setBio(e.target.value)}
                                            placeholder={t('profileSecurity.identity.bioPlaceholder')}
                                            className="w-full p-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                        />
                                    </div>

                                    <div className="flex justify-end pt-2">
                                        <button
                                            type="submit"
                                            disabled={savingProfile}
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            {savingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                            <span>{savingProfile ? t('profileSecurity.identity.savingProfile') : t('profileSecurity.identity.saveProfileBtn')}</span>
                                        </button>
                                    </div>
                                </form>

                                {/* 3. Password Rotation (2FA-gated if enabled) */}
                                <form onSubmit={handleChangePassword} className="bg-surface-raised border border-border-subtle rounded-2xl p-6 space-y-4 shadow-sm">
                                    <div className="flex items-start gap-3 border-b border-border-subtle pb-3">
                                        <Lock className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                                        <div>
                                            <h3 className="text-base font-heading font-bold text-text-heading">
                                                {t('profileSecurity.password.title')}
                                            </h3>
                                            <p className="text-xs text-text-caption mt-0.5">
                                                {t('profileSecurity.password.subtitle')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profileSecurity.password.currentLabel')}</label>
                                            <input
                                                type="password"
                                                required
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profileSecurity.password.newLabel')}</label>
                                            <input
                                                type="password"
                                                required
                                                minLength={6}
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="font-bold text-text-heading">{t('profileSecurity.password.confirmLabel')}</label>
                                            <input
                                                type="password"
                                                required
                                                minLength={6}
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-text-heading focus:outline-none focus:border-secondary"
                                            />
                                        </div>
                                        {profile?.twoFactorEnabled && (
                                            <div className="space-y-1.5">
                                                <label className="font-bold text-text-heading">{t('profileSecurity.password.totpRequiredLabel')}</label>
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="000000"
                                                    value={passwordTotpCode}
                                                    onChange={(e) => setPasswordTotpCode(e.target.value)}
                                                    className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle font-mono text-text-heading focus:outline-none focus:border-secondary"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex justify-end pt-2">
                                        <button
                                            type="submit"
                                            disabled={changingPassword}
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-secondary text-surface hover:bg-secondary/90 transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            {changingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                            <span>{changingPassword ? t('profileSecurity.password.updating') : t('profileSecurity.password.updateBtn')}</span>
                                        </button>
                                    </div>
                                </form>
                            </div>
                        ) : activeTab === 'sessions' ? (
                            <MyActiveSessionsCard onNotify={showSuccess} onError={showError} />
                        ) : (
                            <HardwareSecurityKeyCard
                                bound={profile?.hardwareTokenBound ?? false}
                                tokenName={profile?.hardwareTokenName}
                                boundAt={profile?.hardwareTokenBoundAt}
                                twoFactorEnabled={profile?.twoFactorEnabled ?? false}
                                onStatusChanged={loadProfile}
                                onNotify={showSuccess}
                                onError={showError}
                            />
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
