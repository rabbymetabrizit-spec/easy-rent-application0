import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import type {AdminWorkspaceInfo} from '../types/rental';
import {
  getSavedSignInUsername,
  isValidSixDigitPassword,
  isValidUsername,
  MAIN_ADMIN_USERNAME,
  normalizeUsername,
  signInAdminWithUsername,
  signUpCopyAdminWithUsername,
} from '../utils/api';
import {AdminLiveBackground} from './AdminLiveBackground';
import {LiveAnimatedText} from './ThemeMotionPrimitives';
import {TactileClickButton} from './AdminOverlays';

const LOGIN_LIVE_PHRASES = [
  'Sign in with username & 6-digit password',
  'Or sign up to create your Copy Admin workspace',
  'Private property administration',
];

export function AdminLogin({
  workspaceSlug = 'main',
  ownerLabel,
  onSuccess,
}: {
  workspaceSlug?: string;
  ownerLabel?: string;
  onSuccess: (workspace: AdminWorkspaceInfo) => void;
}) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');

  // Sign-In state
  const [username, setUsername] = useState<string>(() => getSavedSignInUsername());
  const [password, setPassword] = useState('');
  const [showSignInPass, setShowSignInPass] = useState(false);

  // Sign-Up state
  const [fullName, setFullName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignUpPass, setShowSignUpPass] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next);
    setError('');
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanUser = normalizeUsername(username);
    const cleanPass = password.replace(/\D/g, '').slice(0, 6);

    if (!isValidUsername(cleanUser)) {
      setError('Enter a valid username (3–32 characters: letters, numbers, ., _, -).');
      setShakeKey((k) => k + 1);
      return;
    }
    if (!isValidSixDigitPassword(cleanPass)) {
      setError('Password must be exactly 6 digits.');
      setShakeKey((k) => k + 1);
      return;
    }

    setBusy(true);
    try {
      const ws = await signInAdminWithUsername(
        {username: cleanUser, password: cleanPass},
        workspaceSlug,
      );
      const cleanPath = ws.role === 'main' ? '/jsdfjhwaf25jahsdf' : `/a/${ws.slug}`;
      window.history.replaceState(null, '', cleanPath);
      onSuccess(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed. Please try again.');
      setShakeKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = fullName.trim();
    const cleanUser = normalizeUsername(signupUsername);
    const cleanPass = signupPassword.replace(/\D/g, '').slice(0, 6);

    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      setShakeKey((k) => k + 1);
      return;
    }
    if (!isValidUsername(cleanUser)) {
      setError('Username must be 3–32 characters (letters, numbers, ., _, -).');
      setShakeKey((k) => k + 1);
      return;
    }
    if (cleanUser === MAIN_ADMIN_USERNAME) {
      setError('This username is reserved for Main Admin. Please choose another.');
      setShakeKey((k) => k + 1);
      return;
    }
    if (!isValidSixDigitPassword(cleanPass)) {
      setError('Password must be exactly 6 digits (numbers only).');
      setShakeKey((k) => k + 1);
      return;
    }

    setBusy(true);
    try {
      const ws = await signUpCopyAdminWithUsername({
        fullName: cleanName,
        username: cleanUser,
        password: cleanPass,
      });
      window.history.replaceState(null, '', `/a/${ws.slug}`);
      onSuccess(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed. Please try again.');
      setShakeKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const phrases = ownerLabel
    ? [`${ownerLabel} · Workspace Access`, ...LOGIN_LIVE_PHRASES]
    : LOGIN_LIVE_PHRASES;

  const inputClass =
    'w-full px-4 py-3 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] placeholder:text-[#8C8275] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#EFE8DC]';

  return (
    <div className="min-h-screen w-full bg-[#F4EFE6] dark:bg-[#121110] text-[#1C1917] dark:text-[#F5F0E6] flex items-center justify-center p-4 relative overflow-hidden perspective-stage">
      <AdminLiveBackground />

      <motion.div
        initial={{opacity: 0, y: 24, rotateX: 8, scale: 0.96}}
        animate={{opacity: 1, y: 0, rotateX: 0, scale: 1}}
        transition={{duration: 0.6, ease: [0.22, 1, 0.36, 1]}}
        className="relative z-10 w-full max-w-md bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-md border border-[#E5DDD0] dark:border-[#2F2A25] rounded-3xl p-7 sm:p-9 tactile-cream-card"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <motion.div
            animate={{y: [0, -5, 0], rotateY: [0, 8, -8, 0]}}
            transition={{duration: 4.5, repeat: Infinity, ease: 'easeInOut'}}
            className="w-14 h-14 rounded-2xl bg-[#1C1917] dark:bg-[#EFE8DC] text-[#FAF7F2] dark:text-[#171412] flex items-center justify-center mb-4 tactile-btn"
          >
            {busy ? (
              <ShieldCheck className="w-6 h-6 animate-pulse" />
            ) : mode === 'signup' ? (
              <UserPlus className="w-6 h-6" />
            ) : (
              <KeyRound className="w-6 h-6" />
            )}
          </motion.div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0E6]">
            {mode === 'signup'
              ? 'Create Copy Admin'
              : ownerLabel
                ? ownerLabel
                : 'Admin Sign In'}
          </h1>

          <div className="mt-2 text-xs sm:text-sm font-medium text-[#78716C] dark:text-[#A8A29E] w-full flex justify-center">
            <LiveAnimatedText phrases={phrases} mode="fade-blur" />
          </div>
        </div>

        {/* Sign In / Sign Up Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#EFE8DC] dark:bg-[#141210] border border-[#DDD3C2] dark:border-[#2F2A25] mb-5">
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className={`py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              mode === 'signin'
                ? 'bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] shadow-sm'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6]'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              mode === 'signup'
                ? 'bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] shadow-sm'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Sign Up</span>
          </button>
        </div>

        <AnimatePresence mode="wait">
          {mode === 'signin' ? (
            <motion.form
              key="signin-form"
              initial={{opacity: 0, y: 10}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -8}}
              transition={{duration: 0.26, ease: [0.22, 1, 0.36, 1]}}
              onSubmit={handleSignIn}
              className="space-y-4"
            >
              <motion.div
                key={shakeKey}
                animate={shakeKey > 0 ? {x: [0, -8, 8, -6, 6, 0]} : undefined}
                transition={{duration: 0.36}}
                className="space-y-3.5"
              >
                <div>
                  <label
                    htmlFor="admin-signin-username"
                    className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#8C8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-signin-username"
                      type="text"
                      required
                      autoComplete="username"
                      autoFocus
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        setError('');
                      }}
                      placeholder="Enter username"
                      className={`${inputClass} pl-10 font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-signin-password"
                    className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1.5"
                  >
                    6-Digit Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#8C8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-signin-password"
                      type={showSignInPass ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setPassword(digits);
                        setError('');
                      }}
                      placeholder="••••••"
                      className={`${inputClass} pl-10 pr-11 font-mono tracking-[0.28em] tabular-nums`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPass((s) => !s)}
                      aria-label={showSignInPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] cursor-pointer"
                    >
                      {showSignInPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>

              {error && (
                <p role="alert" className="text-center text-xs font-semibold text-red-600 dark:text-red-400 leading-relaxed">
                  {error}
                </p>
              )}

              <TactileClickButton
                type="submit"
                disabled={busy}
                className="w-full py-3.5 min-h-[48px] text-sm font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{busy ? 'Signing In...' : 'Sign In'}</span>
              </TactileClickButton>
            </motion.form>
          ) : (
            <motion.form
              key="signup-form"
              initial={{opacity: 0, y: 10}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -8}}
              transition={{duration: 0.26, ease: [0.22, 1, 0.36, 1]}}
              onSubmit={handleSignUp}
              className="space-y-4"
            >
              <motion.div
                key={shakeKey}
                animate={shakeKey > 0 ? {x: [0, -8, 8, -6, 6, 0]} : undefined}
                transition={{duration: 0.36}}
                className="space-y-3"
              >
                <div>
                  <label
                    htmlFor="admin-signup-fullname"
                    className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="admin-signup-fullname"
                    type="text"
                    required
                    autoComplete="name"
                    autoFocus
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setError('');
                    }}
                    placeholder="e.g. Karim Ahmed"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-signup-username"
                    className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#8C8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-signup-username"
                      type="text"
                      required
                      autoComplete="username"
                      value={signupUsername}
                      onChange={(e) => {
                        setSignupUsername(e.target.value);
                        setError('');
                      }}
                      placeholder="e.g. karim99"
                      className={`${inputClass} pl-10 font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-signup-password"
                    className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1"
                  >
                    6-Digit Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#8C8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-signup-password"
                      type={showSignUpPass ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      autoComplete="new-password"
                      value={signupPassword}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setSignupPassword(digits);
                        setError('');
                      }}
                      placeholder="6 numbers (e.g. 123456)"
                      className={`${inputClass} pl-10 pr-11 font-mono tracking-[0.2em] tabular-nums`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPass((s) => !s)}
                      aria-label={showSignUpPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] cursor-pointer"
                    >
                      {showSignUpPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>

              <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] text-center leading-relaxed">
                New sign ups automatically create an isolated Copy Admin workspace.
              </p>

              {error && (
                <p role="alert" className="text-center text-xs font-semibold text-red-600 dark:text-red-400 leading-relaxed">
                  {error}
                </p>
              )}

              <TactileClickButton
                type="submit"
                disabled={busy}
                className="w-full py-3.5 min-h-[48px] text-sm font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn"
              >
                <UserPlus className="w-4 h-4" />
                <span>{busy ? 'Creating Copy Admin...' : 'Sign Up as Copy Admin'}</span>
              </TactileClickButton>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
