import React, {useEffect, useState} from 'react';
import {motion} from 'motion/react';
import {
  Check,
  Copy,
  ExternalLink,
  Pencil,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type {CopyAdminSummary} from '../types/rental';
import {
  createCopyAdmin,
  deleteCopyAdmin,
  internalEmailToUsername,
  updateCopyAdmin,
} from '../utils/api';
import {AdminConfirmDialog, TactileClickButton} from './AdminOverlays';

interface AdminCopyManagerProps {
  copyAdmins: CopyAdminSummary[];
  initialEditId?: string | null;
  onClearInitialEdit?: () => void;
  onRefresh: () => Promise<void>;
  onNotify: (title: string, subtitle?: string) => void;
}

function makeAdminSlugSuggestion(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const rand = Math.random().toString(36).slice(2, 6);
  return base ? `${base}-${rand}` : `admin-${rand}`;
}

function extractSlugInput(raw: string): string {
  let val = raw.trim();
  const aMatch = val.match(/\/a\/([^?#]+)/i);
  if (aMatch?.[1]) {
    val = aMatch[1];
  }
  return val.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
}

export function buildCopyAdminFullUrl(ca: CopyAdminSummary): string {
  return `${window.location.origin}/a/${ca.slug}`;
}

export function AdminCopyManager({
  copyAdmins,
  initialEditId,
  onClearInitialEdit,
  onRefresh,
  onNotify,
}: AdminCopyManagerProps) {
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editOwnerEmail, setEditOwnerEmail] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CopyAdminSummary | null>(null);
  const [processingDialog, setProcessingDialog] = useState(false);

  const startEdit = (ca: CopyAdminSummary) => {
    setEditingId(ca.id);
    setEditOwnerName(ca.ownerName);
    setEditOwnerEmail(internalEmailToUsername(ca.ownerEmail || ''));
    setEditSlug(ca.slug);
    setEditError('');
  };

  useEffect(() => {
    if (!initialEditId) return;
    const match = copyAdmins.find((c) => c.id === initialEditId);
    if (match) {
      startEdit(match);
    }
    onClearInitialEdit?.();
  }, [initialEditId, copyAdmins, onClearInitialEdit]);

  const handleOwnerNameChange = (val: string) => {
    setOwnerName(val);
    if (!slugManual) {
      setSlug(val.trim() ? makeAdminSlugSuggestion(val) : '');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!ownerName.trim()) {
      setCreateError('Please enter the owner name for this copied admin.');
      return;
    }

    setCreating(true);
    try {
      const res = await createCopyAdmin({
        ownerName: ownerName.trim(),
        ownerEmail: ownerEmail.trim() || undefined,
        slug: slug.trim() || undefined,
      });
      setOwnerName('');
      setOwnerEmail('');
      setSlug('');
      setSlugManual(false);
      await onRefresh();
      onNotify(
        'Copy Admin Created',
        `${res.copyAdmin.ownerName} · /a/${res.copyAdmin.slug}`,
      );
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create Copy Admin');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    setEditError('');
    if (!editOwnerName.trim()) {
      setEditError('Owner name cannot be empty.');
      return;
    }
    const cleanSlug = editSlug.replace(/^-+|-+$/g, '');
    if (cleanSlug.length < 2) {
      setEditError('URL slug must be at least 2 characters.');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await updateCopyAdmin(id, {
        ownerName: editOwnerName.trim(),
        ownerEmail: editOwnerEmail.trim(),
        slug: cleanSlug,
      });
      setEditingId(null);
      await onRefresh();
      onNotify(
        'Copy Admin Updated',
        `${res.copyAdmin.ownerName} · /a/${res.copyAdmin.slug}`,
      );
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update');
    } finally {
      setSavingEdit(false);
    }
  };

  const copyAdminLink = async (ca: CopyAdminSummary) => {
    const url = buildCopyAdminFullUrl(ca);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(ca.id);
    onNotify('Copy Admin URL Copied', `${ca.ownerName} · /a/${ca.slug}`);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === ca.id ? null : curr));
    }, 2000);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] placeholder:text-[#8C8275] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#D6C7B2]';

  return (
    <div className="space-y-6">
      {/* Create Copy Admin Form */}
      <motion.form
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.34, ease: [0.22, 1, 0.36, 1]}}
        onSubmit={handleCreate}
        className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 sm:p-6 tactile-cream-card space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F0E6] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#78716C] dark:text-[#A8A29E]" />
            <span>Create Admin Copy</span>
          </h2>
          <span className="text-xs font-mono text-[#78716C] dark:text-[#A8A29E]">
            Username &amp; 6-digit password
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1">
              Owner Name *
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => handleOwnerNameChange(e.target.value)}
              placeholder="e.g. Rahim Hasan"
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5]">
                Separate Admin URL
              </label>
              {slugManual && (
                <button
                  type="button"
                  onClick={() => {
                    setSlugManual(false);
                    setSlug(ownerName.trim() ? makeAdminSlugSuggestion(ownerName) : '');
                  }}
                  className="text-xs text-amber-800 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  Auto
                </button>
              )}
            </div>
            <div className="flex items-center bg-[#F6F2EA] dark:bg-[#141210] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl overflow-hidden focus-within:border-[#1C1917] dark:focus-within:border-[#D6C7B2]">
              <span className="px-3 py-2.5 text-xs font-mono text-[#78716C] dark:text-[#A8A29E] bg-[#EDE6D8] dark:bg-[#1A1815] border-r border-[#DDD3C2] dark:border-[#332E29] shrink-0">
                /a/
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugManual(true);
                  setSlug(extractSlugInput(e.target.value));
                }}
                placeholder="rahim-4k2p"
                className="w-full px-3 py-2.5 text-sm font-mono text-[#1C1917] dark:text-[#F5F0E6] bg-transparent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1">
              Partner Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#8C8275] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="e.g. rahim99"
                className={`${inputClass} pl-9 font-mono`}
              />
            </div>
          </div>
        </div>

        <p className="text-xs text-[#78716C] dark:text-[#A8A29E] flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" />
          <span>
            Each Copy Admin has completely isolated storage in Firebase. Anyone who signs up through the Sign Up tab automatically receives their own isolated Copy Admin workspace.
          </span>
        </p>

        {createError && (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {createError}
          </p>
        )}

        <div className="flex justify-end">
          <TactileClickButton
            type="submit"
            disabled={creating}
            className="px-5 py-2.5 min-h-[42px] text-sm font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn"
          >
            <UserPlus className="w-4 h-4" />
            <span>{creating ? 'Creating...' : 'Create Admin Copy'}</span>
          </TactileClickButton>
        </div>
      </motion.form>

      {/* Active Copy Admins Header */}
      {copyAdmins.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            Active Copy Admins ({copyAdmins.length})
          </div>
          <div className="text-xs text-[#78716C] dark:text-[#A8A29E]">
            All isolated data synced permanently in Firebase
          </div>
        </div>
      )}

      {/* Copied Admins List */}
      {copyAdmins.length === 0 ? (
        <div className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-10 text-center tactile-cream-card">
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            No Copy Admins created yet
          </p>
          <p className="mt-1 text-xs text-[#78716C] dark:text-[#A8A29E]">
            Create one above or let partners sign up on the login screen to auto-create their isolated workspace.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {copyAdmins.map((ca, idx) => {
            const isEditing = editingId === ca.id;
            const isCopied = copiedId === ca.id;
            const displayUrl = buildCopyAdminFullUrl(ca);

            return (
              <motion.div
                key={ca.id}
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                whileHover={!isEditing ? {y: -2} : undefined}
                transition={{duration: 0.32, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1]}}
                className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl overflow-hidden tactile-cream-card flex flex-col justify-between"
              >
                <div className="p-5 space-y-3">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1">
                          Owner Name
                        </label>
                        <input
                          type="text"
                          value={editOwnerName}
                          onChange={(e) => setEditOwnerName(e.target.value)}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1">
                          Partner Username
                        </label>
                        <input
                          type="text"
                          value={editOwnerEmail}
                          onChange={(e) => setEditOwnerEmail(e.target.value)}
                          placeholder="e.g. rahim99"
                          className={`${inputClass} font-mono`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1">
                          Custom Admin URL Slug
                        </label>
                        <div className="flex items-center bg-[#F6F2EA] dark:bg-[#141210] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl overflow-hidden focus-within:border-[#1C1917] dark:focus-within:border-[#D6C7B2]">
                          <span className="px-3 py-2 text-xs font-mono text-[#78716C] dark:text-[#A8A29E] bg-[#EDE6D8] dark:bg-[#1A1815] border-r border-[#DDD3C2] dark:border-[#332E29]">
                            /a/
                          </span>
                          <input
                            type="text"
                            value={editSlug}
                            onChange={(e) => setEditSlug(extractSlugInput(e.target.value))}
                            className="w-full px-3 py-2 text-sm font-mono text-[#1C1917] dark:text-[#F5F0E6] bg-transparent focus:outline-none"
                          />
                        </div>
                      </div>

                      {editError && (
                        <p className="text-xs font-medium text-red-600 dark:text-red-400">
                          {editError}
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <TactileClickButton
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-xl bg-[#F6F2EA] dark:bg-[#24201C] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E]"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </TactileClickButton>
                        <TactileClickButton
                          disabled={savingEdit}
                          onClick={() => handleSaveEdit(ca.id)}
                          className="px-3.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
                        </TactileClickButton>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-[#1C1917] dark:text-[#F5F0E6] truncate">
                            {ca.ownerName}
                          </h3>
                          <div className="mt-1 text-xs font-mono text-[#57534E] dark:text-[#A8A29E] truncate">
                            {displayUrl}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-lg font-bold font-mono tabular-nums text-[#1C1917] dark:text-[#F5F0E6]">
                            {ca.submissionsCount}
                          </div>
                          <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">
                            Customers
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[#EFE8DC] dark:border-[#2A2622] space-y-1.5 text-xs text-[#78716C] dark:text-[#A8A29E]">
                        <div className="flex flex-wrap items-center gap-2 tabular-nums">
                          <span>{ca.formsCount} Short Forms</span>
                          <span aria-hidden="true">·</span>
                          <span>Isolated Cloud Storage</span>
                        </div>

                        {ca.ownerEmail ? (
                          <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 truncate font-mono font-medium">
                            <User className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              @{internalEmailToUsername(ca.ownerEmail)}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs text-[#8C8275]">
                            <User className="w-3.5 h-3.5 shrink-0" />
                            <span>Unassigned partner username</span>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {!isEditing && (
                  <div className="px-4 py-3 bg-[#F6F2EA] dark:bg-[#171513] border-t border-[#E5DDD0] dark:border-[#2F2A25] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TactileClickButton
                        onClick={() => copyAdminLink(ca)}
                        className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-xl transition-colors whitespace-nowrap tactile-btn ${
                          isCopied
                            ? 'bg-emerald-800 text-white dark:bg-emerald-500 dark:text-stone-950'
                            : 'bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412]'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy URL</span>
                          </>
                        )}
                      </TactileClickButton>

                      <a
                        href={displayUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#FFFDF8] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl hover:bg-[#EAE2D3] dark:hover:bg-[#2E2924] whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </a>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <TactileClickButton
                        onClick={() => startEdit(ca)}
                        title="Edit Owner, Email or URL"
                        className="p-2 text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] bg-[#FFFDF8] dark:bg-[#24201C] rounded-xl"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </TactileClickButton>

                      <TactileClickButton
                        onClick={() => setPendingDelete(ca)}
                        title="Delete Copy Admin"
                        className="p-2 text-[#78716C] hover:text-red-700 dark:hover:text-red-400 border border-[#DDD3C2] dark:border-[#332E29] bg-[#FFFDF8] dark:bg-[#24201C] rounded-xl"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </TactileClickButton>
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Copy Admin"
        message={`Delete ${pendingDelete?.ownerName ?? 'this admin'} and all its ${pendingDelete?.submissionsCount ?? 0} isolated submissions?`}
        confirmLabel={processingDialog ? 'Deleting...' : 'Delete'}
        onCancel={() => {
          if (!processingDialog) setPendingDelete(null);
        }}
        onConfirm={async () => {
          if (!pendingDelete || processingDialog) return;
          setProcessingDialog(true);
          const name = pendingDelete.ownerName;
          const id = pendingDelete.id;
          try {
            await deleteCopyAdmin(id);
            setPendingDelete(null);
            await onRefresh();
            onNotify('Copy Admin Deleted', name);
          } catch (err) {
            setPendingDelete(null);
            onNotify(
              'Delete Failed',
              err instanceof Error ? err.message : 'Please try again',
            );
          } finally {
            setProcessingDialog(false);
          }
        }}
      />
    </div>
  );
}
