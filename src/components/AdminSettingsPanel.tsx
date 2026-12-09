import React, {useState} from 'react';
import {motion} from 'motion/react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import type {FormUrlPrefix} from '../types/rental';
import {
  changeAdminSixDigitPassword,
  internalEmailToUsername,
  isValidSixDigitPassword,
  MAIN_ADMIN_USERNAME,
  saveDefaultUrlPrefix,
} from '../utils/api';
import {TactileClickButton} from './AdminOverlays';

export function AdminSettingsPanel({
  role = 'main',
  ownerEmail = '',
  defaultUrlPrefix = 'f',
  onDefaultPrefixChanged,
  onOpenUrlCustomizer,
  onSignOut,
  onNotify,
}: {
  role?: 'main' | 'copy';
  ownerEmail?: string;
  defaultUrlPrefix?: FormUrlPrefix;
  onDefaultPrefixChanged: (prefix: FormUrlPrefix) => void;
  onOpenUrlCustomizer: () => void;
  onSignOut: () => void;
  onNotify: (title: string, subtitle?: string) => void;
}) {
  const [savingPrefix, setSavingPrefix] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const displayUsername = internalEmailToUsername(ownerEmail) || MAIN_ADMIN_USERNAME;

  const handlePrefixChange = async (prefix: FormUrlPrefix) => {
    if (savingPrefix || prefix === defaultUrlPrefix) return;
    setSavingPrefix(true);
    try {
      const saved = await saveDefaultUrlPrefix(prefix);
      onDefaultPrefixChanged(saved);
      onNotify('Short URL Style Saved', `Default path set to /${saved}/`);
    } catch (err) {
      onNotify(
        'Failed to Update',
        err instanceof Error ? err.message : 'Please try again',
      );
    } finally {
      setSavingPrefix(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (!isValidSixDigitPassword(currentPassword)) {
      setPasswordError('Enter your current 6-digit password.');
      return;
    }
    if (!isValidSixDigitPassword(newPassword)) {
      setPasswordError('New password must be exactly 6 digits.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New 6-digit password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await changeAdminSixDigitPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('6-Digit Password Updated', `Saved for @${displayUsername}`);
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Could not update password.',
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const cardClass =
    'bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 sm:p-6 tactile-cream-card space-y-4';
  const inputClass =
    'w-full px-3.5 py-2.5 text-sm font-mono tracking-[0.2em] tabular-nums bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] placeholder:text-[#8C8275] placeholder:tracking-normal border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#EFE8DC]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Username & 6-Digit Password Security Card */}
      <motion.div
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.32, ease: [0.22, 1, 0.36, 1]}}
        className={cardClass}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F0E6] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Account &amp; 6-Digit Password</span>
          </h2>
          <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
            {role === 'main' ? 'Main Admin' : 'Copy Admin'}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F6F2EA] dark:bg-[#141210] border border-[#DDD3C2] dark:border-[#332E29] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E]">
              Signed-In Username {role === 'main' ? '(Permanent Main Admin)' : ''}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-sm font-mono font-bold text-[#1C1917] dark:text-[#F5F0E6] truncate">
              <User className="w-4 h-4 shrink-0 text-[#78716C]" />
              <span className="truncate">@{displayUsername}</span>
            </div>
          </div>

          <TactileClickButton
            onClick={onSignOut}
            className="px-3 py-2 min-h-[36px] text-xs font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </TactileClickButton>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5]">
              Change 6-Digit Password
            </span>
            <button
              type="button"
              onClick={() => setShowPasswords((s) => !s)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] cursor-pointer"
            >
              {showPasswords ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Show</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[#78716C] dark:text-[#A8A29E] mb-1">
                Current Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                required
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setPasswordError('');
                }}
                placeholder="6 digits"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#78716C] dark:text-[#A8A29E] mb-1">
                New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                required
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setPasswordError('');
                }}
                placeholder="New 6 digits"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#78716C] dark:text-[#A8A29E] mb-1">
                Confirm New
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setPasswordError('');
                }}
                placeholder="Repeat 6 digits"
                className={inputClass}
              />
            </div>
          </div>

          {passwordError && (
            <p role="alert" className="text-xs font-semibold text-red-600 dark:text-red-400">
              {passwordError}
            </p>
          )}

          <div className="pt-1">
            <TactileClickButton
              type="submit"
              disabled={savingPassword}
              className="px-4 py-2 min-h-[40px] text-xs font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{savingPassword ? 'Updating...' : 'Update 6-Digit Password'}</span>
            </TactileClickButton>
          </div>
        </form>
      </motion.div>

      {/* Default Short URL Format Card */}
      <motion.div
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.32, delay: 0.06, ease: [0.22, 1, 0.36, 1]}}
        className={cardClass}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F0E6] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#78716C] dark:text-[#A8A29E]" />
            <span>Short Form URL Style</span>
          </h2>
          <span className="text-xs font-mono text-[#78716C] dark:text-[#A8A29E]">
            /{defaultUrlPrefix}/code
          </span>
        </div>

        <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
          All rental links are permanently stored in cloud database so URLs stay ultra-short without extra query parameters.
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          {(['f', 'r', 'p'] as FormUrlPrefix[]).map((p) => {
            const active = defaultUrlPrefix === p;
            return (
              <TactileClickButton
                key={p}
                disabled={savingPrefix}
                onClick={() => handlePrefixChange(p)}
                className={`p-3 rounded-xl border text-center font-mono text-sm font-bold ${
                  active
                    ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] dark:border-[#EFE8DC] tactile-btn'
                    : 'bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] border-[#DDD3C2] dark:border-[#332E29]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span>/{p}/</span>
                  {active && <Check className="w-3.5 h-3.5" />}
                </span>
              </TactileClickButton>
            );
          })}
        </div>

        <div className="pt-1">
          <TactileClickButton
            onClick={onOpenUrlCustomizer}
            className="px-4 py-2 min-h-[40px] text-xs font-semibold rounded-xl bg-[#F6F2EA] dark:bg-[#24201C] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E]"
          >
            <span>Customize Individual Form Links</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </TactileClickButton>
        </div>
      </motion.div>
    </div>
  );
}
