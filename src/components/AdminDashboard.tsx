import React, {useCallback, useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Bookmark,
  BookmarkPlus,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  FilePlus2,
  FolderKanban,
  Home,
  Inbox,
  LayoutDashboard,
  Link2,
  LogOut,
  Moon,
  Pencil,
  RotateCw,
  Settings,
  Sun,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AdminWorkspaceInfo,
  FormUrlPrefix,
  MainOverviewStats,
  RentalFormConfig,
  RentalSubmission,
  SavedFormEntry,
  StoreData,
} from '../types/rental';
import {getThemeById, resolveBackgroundImage} from '../themes/themes';
import {buildShortFormPath} from '../utils/address';
import {
  checkWorkspaceExists,
  clearAdminToken,
  createSavedForm,
  deleteForm,
  deleteSubmission,
  exportStoreBackup,
  fetchForms,
  fetchMainOverview,
  fetchSavedForms,
  fetchSubmissions,
  getWorkspaceUrlSettings,
  importStoreBackup,
  setActiveWorkspaceSlug,
  signOutAdminSession,
  UnauthorizedAdminError,
  verifyAdminSession,
} from '../utils/api';
import {AdminFormBuilder} from './AdminFormBuilder';
import {AdminSavedForms} from './AdminSavedForms';
import {SubmissionsPanel} from './SubmissionsPanel';
import {ClientRentalForm} from './ClientRentalForm';
import {AdminLogin} from './AdminLogin';
import {AdminSettingsPanel} from './AdminSettingsPanel';
import {AdminMainOverview} from './AdminMainOverview';
import {AdminCopyManager} from './AdminCopyManager';
import {AdminUrlCustomizer} from './AdminUrlCustomizer';
import {AdminLiveBackground} from './AdminLiveBackground';
import {
  AdminConfirmDialog,
  AdminSuccessPopup,
  BrandPageLoader,
  Reload3DOverlay,
  TactileClickButton,
} from './AdminOverlays';

type AdminTab =
  | 'overview'
  | 'copy-admins'
  | 'submissions'
  | 'forms'
  | 'saved-forms'
  | 'url-customizer'
  | 'builder'
  | 'settings'
  | 'backup';

const DARK_STORAGE_KEY = 'leaseflow_admin_dark_mode';

export function AdminDashboard({
  workspaceSlug = 'main',
}: {
  workspaceSlug?: string;
}) {
  const isMainAdmin = workspaceSlug === 'main';

  const [authState, setAuthState] = useState<
    'checking' | 'not-found' | 'locked' | 'unlocked'
  >('checking');
  const [workspace, setWorkspace] = useState<AdminWorkspaceInfo | null>(null);
  const [ownerLabel, setOwnerLabel] = useState<string>(
    isMainAdmin ? 'Main Admin' : '',
  );
  const [defaultUrlPrefix, setDefaultUrlPrefix] = useState<FormUrlPrefix>('f');
  const [activeTab, setActiveTab] = useState<AdminTab>(
    isMainAdmin ? 'overview' : 'submissions',
  );
  const [forms, setForms] = useState<RentalFormConfig[]>([]);
  const [savedForms, setSavedForms] = useState<SavedFormEntry[]>([]);
  const [submissions, setSubmissions] = useState<RentalSubmission[]>([]);
  const [overview, setOverview] = useState<MainOverviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloading3D, setReloading3D] = useState(false);
  const [reloadCycle, setReloadCycle] = useState(0);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DARK_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [editingForm, setEditingForm] = useState<RentalFormConfig | null>(null);
  const [draftPreset, setDraftPreset] = useState<SavedFormEntry | null>(null);
  const [quickSaveForm, setQuickSaveForm] = useState<RentalFormConfig | null>(null);
  const [quickSaveTitle, setQuickSaveTitle] = useState('');
  const [quickSaveFolder, setQuickSaveFolder] = useState('General');
  const [isQuickSaving, setIsQuickSaving] = useState(false);
  const [editCopyAdminId, setEditCopyAdminId] = useState<string | null>(null);
  const [previewDraft, setPreviewDraft] = useState<RentalFormConfig | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [pendingDeleteForm, setPendingDeleteForm] = useState<RentalFormConfig | null>(
    null,
  );
  const [popup, setPopup] = useState<{title: string; subtitle?: string} | null>(
    null,
  );

  const showPopup = useCallback((title: string, subtitle?: string) => {
    setPopup({title, subtitle});
    window.setTimeout(() => {
      setPopup((curr) => (curr?.title === title ? null : curr));
    }, 2600);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(DARK_STORAGE_KEY, String(darkMode));
    } catch {
      // ignore
    }
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, [darkMode]);

  const loadAll = useCallback(async () => {
    setActiveWorkspaceSlug(workspaceSlug);
    setLoading(true);
    try {
      const [loadedForms, loadedSavedForms, loadedSubs, urlSettings, loadedOverview] =
        await Promise.all([
          fetchForms(),
          fetchSavedForms().catch(() => [] as SavedFormEntry[]),
          fetchSubmissions(),
          getWorkspaceUrlSettings().catch(() => null),
          isMainAdmin ? fetchMainOverview() : Promise.resolve(null),
        ]);
      setForms(loadedForms);
      setSavedForms(loadedSavedForms);
      setSubmissions(loadedSubs);
      if (urlSettings?.defaultUrlPrefix) {
        setDefaultUrlPrefix(urlSettings.defaultUrlPrefix);
      }
      if (loadedOverview) {
        setOverview(loadedOverview);
      }
    } catch (err) {
      if (err instanceof UnauthorizedAdminError) {
        clearAdminToken(workspaceSlug);
        setAuthState('locked');
      }
    } finally {
      setLoading(false);
    }
  }, [workspaceSlug, isMainAdmin]);

  const refreshOverview = useCallback(async () => {
    if (!isMainAdmin) return;
    try {
      const data = await fetchMainOverview();
      setOverview(data);
    } catch {
      // ignore
    }
  }, [isMainAdmin]);

  useEffect(() => {
    let cancelled = false;
    setActiveWorkspaceSlug(workspaceSlug);
    setAuthState('checking');
    setActiveTab(workspaceSlug === 'main' ? 'overview' : 'submissions');
    setForms([]);
    setSavedForms([]);
    setSubmissions([]);
    setOverview(null);

    async function boot() {
      const info = await checkWorkspaceExists(workspaceSlug);
      if (cancelled) return;
      if (!info.exists) {
        setAuthState('not-found');
        return;
      }
      setOwnerLabel(info.ownerName || (workspaceSlug === 'main' ? 'Main Admin' : 'Admin'));

      const session = await verifyAdminSession(workspaceSlug);
      if (cancelled) return;
      if (session) {
        if (session.role === 'copy' && workspaceSlug !== session.slug) {
          window.history.replaceState(null, '', `/a/${session.slug}`);
          window.dispatchEvent(new PopStateEvent('popstate'));
          return;
        }
        setWorkspace(session);
        setOwnerLabel(session.ownerName);
        setDefaultUrlPrefix(session.defaultUrlPrefix || 'f');
        setAuthState('unlocked');
        loadAll();
      } else {
        setAuthState('locked');
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, [workspaceSlug, loadAll]);

  const handleLoginSuccess = (ws: AdminWorkspaceInfo) => {
    if (ws.role === 'copy' && workspaceSlug !== ws.slug) {
      setWorkspace(ws);
      setOwnerLabel(ws.ownerName);
      setDefaultUrlPrefix(ws.defaultUrlPrefix || 'f');
      setAuthState('unlocked');
      window.history.replaceState(null, '', `/a/${ws.slug}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
      return;
    }
    setWorkspace(ws);
    setOwnerLabel(ws.ownerName);
    setDefaultUrlPrefix(ws.defaultUrlPrefix || 'f');
    setAuthState('unlocked');
    setActiveTab(ws.role === 'main' ? 'overview' : 'submissions');
    loadAll();
  };

  const handleLock = () => {
    clearAdminToken(workspaceSlug);
    void signOutAdminSession().finally(() => {
      setWorkspace(null);
      setAuthState('locked');
    });
  };

  const handleFull3DReload = async () => {
    if (reloading3D) return;
    setReloading3D(true);
    const minWait = new Promise((r) => window.setTimeout(r, 950));
    try {
      const [loadedForms, loadedSavedForms, loadedSubs, urlSettings, loadedOverview] =
        await Promise.all([
          fetchForms(),
          fetchSavedForms().catch(() => [] as SavedFormEntry[]),
          fetchSubmissions(),
          getWorkspaceUrlSettings().catch(() => null),
          isMainAdmin ? fetchMainOverview() : Promise.resolve(null),
          minWait,
        ]);
      setForms(loadedForms);
      setSavedForms(loadedSavedForms);
      setSubmissions(loadedSubs);
      if (urlSettings?.defaultUrlPrefix) {
        setDefaultUrlPrefix(urlSettings.defaultUrlPrefix);
      }
      if (loadedOverview) {
        setOverview(loadedOverview);
      }
      setReloadCycle((c) => c + 1);
      showPopup(
        'Workspace Reloaded',
        `${loadedSubs.length} submissions · ${loadedForms.length} forms · ${loadedSavedForms.length} saved`,
      );
    } catch (err) {
      if (err instanceof UnauthorizedAdminError) {
        clearAdminToken(workspaceSlug);
        setAuthState('locked');
      }
    } finally {
      setReloading3D(false);
    }
  };

  const buildShareUrl = (form: RentalFormConfig): string => {
    return `${window.location.origin}${buildShortFormPath(form, defaultUrlPrefix)}`;
  };

  const handleCopyLink = async (form: RentalFormConfig) => {
    const url = buildShareUrl(form);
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
    setCopiedLinkId(form.id);
    showPopup('Short Form Link Copied', url);
    window.setTimeout(() => {
      setCopiedLinkId((curr) => (curr === form.id ? null : curr));
    }, 2000);
  };

  const handleFormSaved = (saved: RentalFormConfig) => {
    const wasEditing = Boolean(editingForm);
    setForms((prev) => {
      const exists = prev.some((f) => f.id === saved.id);
      return exists
        ? prev.map((f) => (f.id === saved.id ? saved : f))
        : [saved, ...prev];
    });
    setEditingForm(null);
    setDraftPreset(null);
    setActiveTab('forms');
    refreshOverview();
    showPopup(
      wasEditing ? 'Form Updated' : 'Form Created',
      `${saved.propertyTitle} · ${buildShortFormPath(saved, defaultUrlPrefix)}`,
    );
  };

  const handleConfirmQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSaveForm) return;
    const cleanTitle = quickSaveTitle.trim();
    if (!cleanTitle) return;
    setIsQuickSaving(true);
    try {
      const created = await createSavedForm({
        savedTitle: cleanTitle,
        folderName: quickSaveFolder.trim() || 'General',
        sourceFormId: quickSaveForm.id,
        slug: quickSaveForm.slug,
        urlPrefix: quickSaveForm.urlPrefix || defaultUrlPrefix,
        fullAddress: quickSaveForm.fullAddress || quickSaveForm.shortAddress,
        shortAddress: quickSaveForm.shortAddress,
        listingLink: quickSaveForm.listingLink,
        subadminName: quickSaveForm.subadminName,
        rentPrice: quickSaveForm.rentPrice,
        beds: quickSaveForm.beds,
        baths: quickSaveForm.baths,
        rentalType: quickSaveForm.rentalType,
        propertyTitle: quickSaveForm.propertyTitle,
        themeId: quickSaveForm.themeId,
        backgroundImage: quickSaveForm.backgroundImage,
      });
      setSavedForms((prev) => [created, ...prev]);
      setQuickSaveForm(null);
      showPopup('Saved with Title', `${created.savedTitle} · ${created.folderName}`);
    } catch (err) {
      showPopup('Save Failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setIsQuickSaving(false);
    }
  };

  const handleFormUrlUpdated = (updated: RentalFormConfig) => {
    setForms((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
  };

  const handleDeleteSubmission = async (submission: RentalSubmission) => {
    await deleteSubmission(submission);
    setSubmissions((prev) => prev.filter((s) => s.id !== submission.id));
    refreshOverview();
  };

  const handleExport = async () => {
    const data = await exportStoreBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leaseflow-${workspaceSlug}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showPopup('Backup Exported');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StoreData;
      await importStoreBackup(parsed);
      await loadAll();
      showPopup('Backup Restored');
    } catch {
      showPopup('Invalid Backup File');
    }
  };

  if (authState === 'checking') {
    return (
      <BrandPageLoader
        label={isMainAdmin ? 'Loading Main Admin' : 'Loading Workspace'}
        subtitle="Verifying your session..."
      />
    );
  }

  if (authState === 'not-found') {
    return (
      <div className="relative min-h-screen bg-[#F4EFE6] dark:bg-[#121110] flex items-center justify-center p-6">
        <AdminLiveBackground />
        <div className="relative z-10 max-w-md w-full bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-8 text-center space-y-3 tactile-cream-card">
          <h1 className="text-xl font-bold text-[#1C1917] dark:text-[#F5F0E6]">
            Admin Link Not Found
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
            This admin workspace URL does not exist or may have been changed by the Main Admin.
          </p>
        </div>
      </div>
    );
  }

  if (authState === 'locked') {
    return (
      <AdminLogin
        workspaceSlug={workspaceSlug}
        ownerLabel={!isMainAdmin ? ownerLabel : undefined}
        onSuccess={handleLoginSuccess}
      />
    );
  }

  if (previewDraft) {
    return (
      <div className="relative min-h-screen">
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-[#1C1917] text-[#FAF7F2] px-3.5 py-2 rounded-xl border border-[#38332E] shadow-2xl">
          <span className="text-xs font-medium">
            {getThemeById(previewDraft.themeId).name}
          </span>
          <button
            type="button"
            onClick={() => setPreviewDraft(null)}
            className="px-3 py-1 text-xs font-semibold bg-[#FAF7F2] text-[#1C1917] rounded-lg hover:opacity-90 cursor-pointer"
          >
            Close
          </button>
        </div>
        <ClientRentalForm form={previewDraft} previewMode />
      </div>
    );
  }

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    ...(isMainAdmin
      ? [
          {
            id: 'overview' as AdminTab,
            label: 'Dashboard',
            icon: <LayoutDashboard className="w-4 h-4" />,
          },
          {
            id: 'copy-admins' as AdminTab,
            label: 'Admin Copy',
            icon: <UserPlus className="w-4 h-4" />,
            count: overview?.copyAdminsCount ?? 0,
          },
        ]
      : []),
    {
      id: 'submissions',
      label: 'Submissions',
      icon: <Inbox className="w-4 h-4" />,
      count: submissions.length,
    },
    {
      id: 'forms',
      label: 'Forms',
      icon: <FolderKanban className="w-4 h-4" />,
      count: forms.length,
    },
    {
      id: 'saved-forms',
      label: 'Saved Forms',
      icon: <Bookmark className="w-4 h-4" />,
      count: savedForms.length,
    },
    {
      id: 'url-customizer',
      label: 'Short URLs',
      icon: <Link2 className="w-4 h-4" />,
    },
    {
      id: 'builder',
      label: editingForm ? 'Edit Form' : 'New Form',
      icon: <FilePlus2 className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4" />,
    },
    {
      id: 'backup',
      label: 'Backup',
      icon: <Database className="w-4 h-4" />,
    },
  ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Admin';
  const brandTitle = isMainAdmin
    ? 'LeaseFlow'
    : workspace?.ownerName || ownerLabel || 'Workspace';

  return (
    <div className="relative min-h-screen bg-[#F4EFE6] dark:bg-[#121110] text-[#1C1917] dark:text-[#F5F0E6] transition-colors duration-300 perspective-stage overflow-x-hidden">
      <AdminLiveBackground />
      <Reload3DOverlay visible={reloading3D} />
      <AdminSuccessPopup popup={popup} onClose={() => setPopup(null)} />

      <AdminConfirmDialog
        open={Boolean(pendingDeleteForm)}
        title="Delete Form"
        message={`Delete ${pendingDeleteForm?.propertyTitle ?? 'this form'} (${pendingDeleteForm?.shortAddress ?? ''})?`}
        confirmLabel="Delete"
        onCancel={() => setPendingDeleteForm(null)}
        onConfirm={async () => {
          if (pendingDeleteForm) {
            const title = pendingDeleteForm.propertyTitle;
            await deleteForm(pendingDeleteForm.id);
            setForms((prev) => prev.filter((f) => f.id !== pendingDeleteForm.id));
            setPendingDeleteForm(null);
            refreshOverview();
            showPopup('Form Deleted', title);
          }
        }}
      />

      {/* Quick Save Form with Title Modal */}
      <AnimatePresence>
        {quickSaveForm && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.2}}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <motion.form
              onSubmit={handleConfirmQuickSave}
              initial={{opacity: 0, scale: 0.94, y: 16}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.94, y: 10}}
              transition={{type: 'spring', stiffness: 340, damping: 28}}
              className="w-full max-w-md rounded-2xl bg-[#FFFDF8] dark:bg-[#1E1B18] border border-[#E5DDD0] dark:border-[#332E29] tactile-cream-card p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[#F4EFE6] dark:bg-[#292521] border border-[#DDD3C2] dark:border-[#38332E] text-amber-800 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <BookmarkPlus className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                      Save Form with Title
                    </h3>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] truncate max-w-[260px]">
                      {quickSaveForm.shortAddress} · {quickSaveForm.rentPrice}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickSaveForm(null)}
                  className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1">
                    Saved Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={quickSaveTitle}
                    onChange={(e) => setQuickSaveTitle(e.target.value)}
                    placeholder="e.g. Downtown 2BR Template"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#D6C7B2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1">
                    Folder Name
                  </label>
                  <input
                    type="text"
                    value={quickSaveFolder}
                    onChange={(e) => setQuickSaveFolder(e.target.value)}
                    placeholder="General"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#D6C7B2]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <TactileClickButton
                  onClick={() => setQuickSaveForm(null)}
                  className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-xl bg-[#F4EFE6] dark:bg-[#292521] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E]"
                >
                  <span>Cancel</span>
                </TactileClickButton>
                <TactileClickButton
                  type="submit"
                  disabled={isQuickSaving}
                  className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-xl bg-[#1C1917] dark:bg-[#EFE8DC] text-[#FAF7F2] dark:text-[#171412] tactile-btn"
                >
                  <span>{isQuickSaving ? 'Saving...' : 'Save to Library'}</span>
                </TactileClickButton>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        key={reloadCycle}
        initial={{opacity: 0, y: 12, rotateX: 4, scale: 0.985}}
        animate={{opacity: 1, y: 0, rotateX: 0, scale: 1}}
        transition={{duration: 0.55, ease: [0.22, 1, 0.36, 1]}}
        className="relative z-10 min-h-screen flex flex-col lg:flex-row"
      >
        <aside className="w-full lg:w-60 bg-[#EAE3D5]/90 dark:bg-[#181614]/90 backdrop-blur-md shrink-0 border-b lg:border-b-0 lg:border-r border-[#DDD3C2] dark:border-[#2C2824]">
          <div className="px-5 py-4 border-b border-[#DDD3C2] dark:border-[#2C2824] flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#1C1917] dark:bg-[#EFE8DC] text-[#FAF7F2] dark:text-[#171412] flex items-center justify-center shrink-0 tactile-btn">
              <Home className="w-4 h-4" />
            </span>
            <span className="text-base font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0E6] truncate">
              {brandTitle}
            </span>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{scale: 0.97}}
                  onClick={() => {
                    if (item.id === 'builder' && activeTab !== 'builder') {
                      setEditingForm(null);
                      setDraftPreset(null);
                    }
                    setActiveTab(item.id);
                  }}
                  className={`relative w-full px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 flex items-center justify-between cursor-pointer transition-colors ${
                    isActive
                      ? 'text-[#FAF7F2] dark:text-[#171412]'
                      : 'text-[#44403C] dark:text-[#C7BEB2] hover:bg-[#DFD6C5]/75 dark:hover:bg-[#24201C]/75'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="admin-active-nav"
                      transition={{type: 'spring', stiffness: 380, damping: 32}}
                      className="absolute inset-0 rounded-xl bg-[#1C1917] dark:bg-[#EFE8DC] tactile-btn"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`relative z-10 text-xs font-mono tabular-nums ${
                        isActive
                          ? 'text-[#D6C7B2] dark:text-[#57534E]'
                          : 'text-[#78716C] dark:text-[#8C8275]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </nav>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="bg-[#FFFDF8]/90 dark:bg-[#1E1B18]/90 backdrop-blur-md border-b border-[#E5DDD0] dark:border-[#2F2A25] px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6] truncate">
              {activeLabel}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <TactileClickButton
                onClick={handleFull3DReload}
                disabled={reloading3D}
                title="Reload Admin"
                className="px-3 py-2 min-h-[38px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#26221E] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl hover:bg-[#EAE2D3] dark:hover:bg-[#302B26] whitespace-nowrap"
              >
                <RotateCw
                  className={`w-3.5 h-3.5 ${reloading3D ? 'animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">Reload</span>
              </TactileClickButton>

              <TactileClickButton
                onClick={() => setDarkMode((d) => !d)}
                title={darkMode ? 'Light Mode' : 'Dark Mode'}
                className="p-2 min-h-[38px] min-w-[38px] text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#26221E] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl hover:bg-[#EAE2D3] dark:hover:bg-[#302B26]"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </TactileClickButton>

              <TactileClickButton
                onClick={handleLock}
                title="Lock Admin"
                className="p-2 min-h-[38px] min-w-[38px] text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#26221E] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl hover:bg-[#EAE2D3] dark:hover:bg-[#302B26]"
              >
                <LogOut className="w-4 h-4" />
              </TactileClickButton>

              <TactileClickButton
                onClick={() => {
                  setEditingForm(null);
                  setDraftPreset(null);
                  setActiveTab('builder');
                }}
                className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-xl tactile-btn whitespace-nowrap"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>New Form</span>
              </TactileClickButton>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            {loading ? (
              <BrandPageLoader
                compact
                label="Loading Workspace Data"
                subtitle="Syncing forms and submissions..."
              />
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{opacity: 0, y: 10}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -6}}
                  transition={{duration: 0.24, ease: [0.22, 1, 0.36, 1]}}
                >
                  {activeTab === 'overview' && isMainAdmin ? (
                    <AdminMainOverview
                      overview={overview}
                      mainForms={forms}
                      recentSubmissions={submissions}
                      defaultUrlPrefix={defaultUrlPrefix}
                      onGoToSubmissions={() => setActiveTab('submissions')}
                      onGoToCopyAdmins={() => setActiveTab('copy-admins')}
                      onGoToUrlCustomizer={() => setActiveTab('url-customizer')}
                      onEditCopyAdmin={(id) => {
                        setEditCopyAdminId(id);
                        setActiveTab('copy-admins');
                      }}
                      onNotify={showPopup}
                    />
                  ) : activeTab === 'copy-admins' && isMainAdmin ? (
                    <AdminCopyManager
                      copyAdmins={overview?.copyAdmins ?? []}
                      initialEditId={editCopyAdminId}
                      onClearInitialEdit={() => setEditCopyAdminId(null)}
                      onRefresh={refreshOverview}
                      onNotify={showPopup}
                    />
                  ) : activeTab === 'submissions' ? (
                    <SubmissionsPanel
                      submissions={submissions}
                      forms={forms}
                      onDeleteSubmission={handleDeleteSubmission}
                      onNotify={showPopup}
                    />
                  ) : activeTab === 'saved-forms' ? (
                    <AdminSavedForms
                      savedForms={savedForms}
                      liveForms={forms}
                      defaultUrlPrefix={defaultUrlPrefix}
                      onCreated={(entry) => setSavedForms((prev) => [entry, ...prev])}
                      onUpdated={(entry) =>
                        setSavedForms((prev) =>
                          prev.map((item) => (item.id === entry.id ? entry : item)),
                        )
                      }
                      onDeleted={(id) =>
                        setSavedForms((prev) => prev.filter((item) => item.id !== id))
                      }
                      onUseInBuilder={(entry) => {
                        setEditingForm(null);
                        setDraftPreset(entry);
                        setActiveTab('builder');
                        showPopup('Loaded from Saved Forms', entry.savedTitle);
                      }}
                      onPreview={(draft) => setPreviewDraft(draft)}
                      onNotify={showPopup}
                    />
                  ) : activeTab === 'url-customizer' ? (
                    <AdminUrlCustomizer
                      forms={forms}
                      defaultPrefix={defaultUrlPrefix}
                      onDefaultPrefixChanged={setDefaultUrlPrefix}
                      onFormUpdated={handleFormUrlUpdated}
                      onNotify={showPopup}
                    />
                  ) : activeTab === 'builder' ? (
                    <AdminFormBuilder
                      key={editingForm?.id ?? draftPreset?.id ?? 'new-blank-form'}
                      editingForm={editingForm}
                      draftPreset={draftPreset}
                      defaultUrlPrefix={defaultUrlPrefix}
                      onSaved={handleFormSaved}
                      onSavedFormEntry={(entry) =>
                        setSavedForms((prev) => [entry, ...prev])
                      }
                      onCancel={() => {
                        setEditingForm(null);
                        setDraftPreset(null);
                        setActiveTab('forms');
                      }}
                      onPreview={(draft) => setPreviewDraft(draft)}
                    />
                  ) : activeTab === 'settings' ? (
                    <AdminSettingsPanel
                      role={workspace?.role ?? (isMainAdmin ? 'main' : 'copy')}
                      ownerEmail={workspace?.ownerEmail || ''}
                      defaultUrlPrefix={defaultUrlPrefix}
                      onDefaultPrefixChanged={setDefaultUrlPrefix}
                      onOpenUrlCustomizer={() => setActiveTab('url-customizer')}
                      onSignOut={handleLock}
                      onNotify={showPopup}
                    />
                  ) : activeTab === 'backup' ? (
                    <div className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-6 max-w-xl space-y-4 tactile-cream-card">
                      <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                        Backup
                      </h2>
                      <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                        Download a JSON backup of all your forms and inquiries stored in Firebase.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <TactileClickButton
                          onClick={handleExport}
                          className="px-4 py-2 min-h-[40px] text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-xl tactile-btn"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export JSON</span>
                        </TactileClickButton>

                        <label className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] hover:bg-[#EAE2D3] dark:hover:bg-[#2E2924] rounded-xl cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Import JSON</span>
                          <input
                            type="file"
                            accept="application/json"
                            onChange={handleImport}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {forms.length === 0 ? (
                        <div className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-10 text-center space-y-3 tactile-cream-card">
                          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                            No forms yet
                          </p>
                          <TactileClickButton
                            onClick={() => setActiveTab('builder')}
                            className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-xl tactile-btn"
                          >
                            <span>Create Form</span>
                          </TactileClickButton>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {forms.map((form, idx) => {
                            const theme = getThemeById(form.themeId);
                            const isCopied = copiedLinkId === form.id;
                            const formSubmissionCount = submissions.filter(
                              (s) => s.formId === form.id || s.formSlug === form.slug,
                            ).length;
                            const shortPath = buildShortFormPath(form, defaultUrlPrefix);

                            return (
                              <motion.div
                                key={form.id}
                                initial={{opacity: 0, y: 12}}
                                animate={{opacity: 1, y: 0}}
                                whileHover={{y: -2}}
                                transition={{
                                  duration: 0.35,
                                  delay: idx * 0.04,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl overflow-hidden flex flex-col justify-between tactile-cream-card"
                              >
                                <div>
                                  <div
                                    className="h-24 relative bg-stone-900 overflow-hidden"
                                    style={{background: theme.fallbackGradient}}
                                  >
                                    {(resolveBackgroundImage(form.backgroundImage) || theme.defaultBackground) && (
                                      <img
                                        src={
                                          resolveBackgroundImage(form.backgroundImage) ||
                                          theme.defaultBackground
                                        }
                                        alt={form.propertyTitle}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover opacity-80"
                                      />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                                    <div className="absolute bottom-2.5 left-4 right-4 flex items-end justify-between gap-3 text-white">
                                      <div className="min-w-0">
                                        <div className="text-[11px] text-white/80 truncate">
                                          {theme.name} · {form.subadminName}
                                        </div>
                                        <div className="text-sm font-semibold truncate">
                                          {form.propertyTitle}
                                        </div>
                                      </div>
                                      <div className="text-sm font-bold font-mono tabular-nums shrink-0">
                                        {form.rentPrice}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="p-4 space-y-1 text-xs">
                                    <div className="font-semibold text-sm text-[#1C1917] dark:text-[#F5F0E6]">
                                      {form.shortAddress}
                                    </div>
                                    <div className="text-[#78716C] dark:text-[#A8A29E] truncate">
                                      {form.fullAddress}
                                    </div>
                                    <div className="font-mono text-[#78716C] dark:text-[#A8A29E] pt-1 tabular-nums flex items-center justify-between gap-2">
                                      <span>
                                        {shortPath} · {formSubmissionCount} leads
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('url-customizer')}
                                        className="text-amber-800 dark:text-amber-400 hover:underline font-sans font-medium cursor-pointer"
                                      >
                                        Customize URL
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                <div className="px-4 py-3 bg-[#F6F2EA] dark:bg-[#171513] border-t border-[#E5DDD0] dark:border-[#2F2A25] flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <TactileClickButton
                                      onClick={() => handleCopyLink(form)}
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
                                          <span>Copy Short URL</span>
                                        </>
                                      )}
                                    </TactileClickButton>

                                    <a
                                      href={buildShareUrl(form)}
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
                                      onClick={() => {
                                        setQuickSaveForm(form);
                                        setQuickSaveTitle(`${form.shortAddress} · ${form.propertyTitle}`);
                                        setQuickSaveFolder('General');
                                      }}
                                      title="Save to Saved Forms with Title"
                                      className="p-2 text-amber-800 dark:text-amber-400 hover:bg-[#EAE2D3] dark:hover:bg-[#2E2924] border border-[#DDD3C2] dark:border-[#332E29] bg-[#FFFDF8] dark:bg-[#24201C] rounded-xl"
                                    >
                                      <BookmarkPlus className="w-3.5 h-3.5" />
                                    </TactileClickButton>
                                    <TactileClickButton
                                      onClick={() => {
                                        setDraftPreset(null);
                                        setEditingForm(form);
                                        setActiveTab('builder');
                                      }}
                                      title="Edit"
                                      className="p-2 text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] bg-[#FFFDF8] dark:bg-[#24201C] rounded-xl"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </TactileClickButton>
                                    <TactileClickButton
                                      onClick={() => setPendingDeleteForm(form)}
                                      title="Delete"
                                      className="p-2 text-[#78716C] hover:text-red-700 dark:hover:text-red-400 border border-[#DDD3C2] dark:border-[#332E29] bg-[#FFFDF8] dark:bg-[#24201C] rounded-xl"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </TactileClickButton>
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>
      </motion.div>
    </div>
  );
}
