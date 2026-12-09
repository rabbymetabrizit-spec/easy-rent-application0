import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  BookmarkPlus,
  Check,
  ChevronsDownUp,
  ChevronsUpDown,
  ChevronRight,
  Copy,
  Eye,
  FilePlus2,
  Folder,
  FolderOpen,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  FormUrlPrefix,
  RentalFormConfig,
  SavedFormEntry,
} from '../types/rental';
import {getThemeById, resolveBackgroundImage} from '../themes/themes';
import {shortenAddress} from '../utils/address';
import {
  createSavedForm,
  deleteSavedForm,
  updateSavedForm,
} from '../utils/api';
import {AdminConfirmDialog, TactileClickButton} from './AdminOverlays';

interface AdminSavedFormsProps {
  savedForms: SavedFormEntry[];
  liveForms: RentalFormConfig[];
  defaultUrlPrefix: FormUrlPrefix;
  onCreated: (entry: SavedFormEntry) => void;
  onUpdated: (entry: SavedFormEntry) => void;
  onDeleted: (id: string) => void;
  onUseInBuilder: (entry: SavedFormEntry) => void;
  onPreview: (draft: RentalFormConfig) => void;
  onNotify: (title: string, subtitle?: string) => void;
}

const SEARCH_HINTS = [
  'Search by saved title...',
  'Search by folder name...',
  'Search by address or coordinator...',
  'Type rent price, beds, or slug...',
];

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function AdminSavedForms({
  savedForms,
  liveForms,
  defaultUrlPrefix,
  onCreated,
  onUpdated,
  onDeleted,
  onUseInBuilder,
  onPreview,
  onNotify,
}: AdminSavedFormsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);

  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  // Quick Save Drawer State
  const [showCreatePanel, setShowCreatePanel] = useState(false);
  const [sourceFormId, setSourceFormId] = useState<string>('');
  const [savedTitle, setSavedTitle] = useState('');
  const [folderName, setFolderName] = useState('General');
  const [fullAddress, setFullAddress] = useState('');
  const [shortAddress, setShortAddress] = useState('');
  const [subadminName, setSubadminName] = useState('');
  const [rentPrice, setRentPrice] = useState('');
  const [listingLink, setListingLink] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Inline Rename / Folder Move State
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editFolder, setEditFolder] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Copy & Delete State
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SavedFormEntry | null>(null);

  // Cycle animated placeholder hints when search bar is empty
  useEffect(() => {
    if (searchQuery || searchFocused) return;
    const timer = window.setInterval(() => {
      setHintIndex((prev) => (prev + 1) % SEARCH_HINTS.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [searchQuery, searchFocused]);

  // Existing distinct folder names for quick selection
  const existingFolders = useMemo(() => {
    const map = new Map<string, string>();
    map.set('general', 'General');
    for (const item of savedForms) {
      const clean = (item.folderName || 'General').trim() || 'General';
      const key = clean.toLowerCase();
      if (!map.has(key)) map.set(key, clean);
    }
    return Array.from(map.values());
  }, [savedForms]);

  // Pre-fill quick save fields when choosing an existing live form
  const handleSelectSourceForm = (nextId: string) => {
    setSourceFormId(nextId);
    setCreateError('');
    if (!nextId) return;
    const matched = liveForms.find((f) => f.id === nextId);
    if (!matched) return;
    setFullAddress(matched.fullAddress || matched.shortAddress);
    setShortAddress(matched.shortAddress);
    setSubadminName(matched.subadminName);
    setRentPrice(matched.rentPrice);
    setListingLink(matched.listingLink || '');
    if (!savedTitle.trim()) {
      setSavedTitle(`${matched.shortAddress} · ${matched.propertyTitle}`);
    }
  };

  // Filter saved forms live across all relevant fields
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const filteredForms = useMemo(() => {
    if (!normalizedQuery) return savedForms;
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    return savedForms.filter((item) => {
      const haystack = [
        item.savedTitle,
        item.folderName,
        item.propertyTitle,
        item.shortAddress,
        item.fullAddress,
        item.subadminName,
        item.rentPrice,
        item.slug,
        item.rentalType,
        item.beds,
        item.baths,
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((tok) => haystack.includes(tok));
    });
  }, [savedForms, normalizedQuery]);

  // Group filtered forms into folding folders
  const folderGroups = useMemo(() => {
    const groups = new Map<string, {label: string; items: SavedFormEntry[]}>();
    for (const item of filteredForms) {
      const label = (item.folderName || 'General').trim() || 'General';
      const key = label.toLowerCase();
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(key, {label, items: [item]});
      }
    }
    return Array.from(groups.entries()).map(([key, val]) => ({
      key,
      label: val.label,
      items: val.items,
    }));
  }, [filteredForms]);

  // Default first folder open on initial load
  useEffect(() => {
    if (folderGroups.length === 0) return;
    setOpenFolders((prev) => {
      const next = {...prev};
      let changed = false;
      folderGroups.forEach((g, idx) => {
        if (next[g.key] === undefined) {
          next[g.key] = idx === 0;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [folderGroups]);

  const anyFolderOpen = folderGroups.some((g) => isSearching || openFolders[g.key] !== false && Boolean(openFolders[g.key]));

  const handleToggleAllFolders = () => {
    const nextOpen = !anyFolderOpen;
    const nextFolders: Record<string, boolean> = {};
    for (const g of folderGroups) {
      nextFolders[g.key] = nextOpen;
    }
    setOpenFolders(nextFolders);

    if (!nextOpen) {
      setExpandedCards({});
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    const cleanTitle = savedTitle.trim();
    if (!cleanTitle) {
      setCreateError('Please enter a Saved Title for this form.');
      return;
    }

    const matchedLive = liveForms.find((f) => f.id === sourceFormId);
    const addr = (fullAddress.trim() || matchedLive?.fullAddress || shortAddress.trim()).trim();
    if (!addr) {
      setCreateError('Please enter a Full Address or choose an existing form.');
      return;
    }

    setIsCreating(true);
    try {
      const created = await createSavedForm({
        savedTitle: cleanTitle,
        folderName: folderName.trim() || 'General',
        sourceFormId: matchedLive?.id || '',
        slug: matchedLive?.slug || '',
        urlPrefix: matchedLive?.urlPrefix || defaultUrlPrefix,
        fullAddress: addr,
        shortAddress: shortAddress.trim() || matchedLive?.shortAddress || shortenAddress(addr),
        listingLink: listingLink.trim() || matchedLive?.listingLink || '',
        subadminName: subadminName.trim() || matchedLive?.subadminName || 'Coordinator',
        rentPrice: rentPrice.trim() || matchedLive?.rentPrice || '$1,450',
        beds: matchedLive?.beds || '2',
        baths: matchedLive?.baths || '2',
        rentalType: matchedLive?.rentalType || 'Apartment',
        propertyTitle: matchedLive?.propertyTitle || cleanTitle,
        themeId: matchedLive?.themeId || 'nordic-daylight',
        backgroundImage: matchedLive?.backgroundImage || '',
      });

      onCreated(created);
      const createdFolderKey = (created.folderName || 'General').trim().toLowerCase();
      setOpenFolders((prev) => ({...prev, [createdFolderKey]: true}));
      setExpandedCards((prev) => ({...prev, [created.id]: true}));

      setSavedTitle('');
      setSourceFormId('');
      setFullAddress('');
      setShortAddress('');
      setSubadminName('');
      setRentPrice('');
      setListingLink('');
      setShowCreatePanel(false);
      onNotify('Form Saved with Title', `${created.savedTitle} · ${created.folderName}`);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to save form.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleSaveInlineRename = async (entry: SavedFormEntry) => {
    const cleanTitle = editTitle.trim();
    if (!cleanTitle) {
      onNotify('Title Required', 'Please enter a valid title.');
      return;
    }
    setIsUpdating(true);
    try {
      const updated = await updateSavedForm(entry.id, {
        savedTitle: cleanTitle,
        folderName: editFolder.trim() || 'General',
      });
      onUpdated(updated);
      const nextFolderKey = (updated.folderName || 'General').trim().toLowerCase();
      setOpenFolders((prev) => ({...prev, [nextFolderKey]: true}));
      setEditingEntryId(null);
      onNotify('Saved Form Updated', `${updated.savedTitle} · ${updated.folderName}`);
    } catch (err) {
      onNotify('Update Failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCopySlugUrl = async (entry: SavedFormEntry) => {
    const prefix = entry.urlPrefix || defaultUrlPrefix;
    const url = `${window.location.origin}/${prefix}/${entry.slug}`;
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
    setCopiedId(entry.id);
    onNotify('Short URL Copied', url);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === entry.id ? null : curr));
    }, 2000);
  };

  const toPreviewConfig = (entry: SavedFormEntry): RentalFormConfig => ({
    id: entry.sourceFormId || entry.id,
    slug: entry.slug,
    urlPrefix: entry.urlPrefix || defaultUrlPrefix,
    workspaceId: entry.workspaceId,
    fullAddress: '',
    shortAddress: entry.shortAddress,
    listingLink: entry.listingLink,
    subadminName: entry.subadminName,
    rentPrice: entry.rentPrice,
    beds: entry.beds,
    baths: entry.baths,
    rentalType: entry.rentalType,
    propertyTitle: entry.propertyTitle,
    themeId: entry.themeId,
    backgroundImage: entry.backgroundImage,
    isActive: true,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  });

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] placeholder:text-[#8C8275] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#D6C7B2]';
  const labelClass = 'block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1';

  return (
    <div className="space-y-5">
      <AdminConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Saved Form"
        message={`Remove "${pendingDelete?.savedTitle ?? ''}" from Saved Forms? Your live form links will not be affected.`}
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          const target = pendingDelete;
          await deleteSavedForm(target.id);
          onDeleted(target.id);
          setPendingDelete(null);
          onNotify('Saved Form Removed', target.savedTitle);
        }}
      />

      {/* Top Section Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#1C1917] dark:text-[#F5F0E6] tracking-tight">
            Saved Forms Library
          </h2>
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-mono tabular-nums">
            {savedForms.length} saved · {existingFolders.length} folders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {folderGroups.length > 0 && (
            <TactileClickButton
              onClick={handleToggleAllFolders}
              className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#FFFDF8] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl hover:bg-[#EAE2D3] dark:hover:bg-[#2E2924] whitespace-nowrap"
            >
              {anyFolderOpen ? (
                <>
                  <ChevronsDownUp className="w-3.5 h-3.5" />
                  <span>Fold All</span>
                </>
              ) : (
                <>
                  <ChevronsUpDown className="w-3.5 h-3.5" />
                  <span>Unfold All</span>
                </>
              )}
            </TactileClickButton>
          )}

          <TactileClickButton
            onClick={() => setShowCreatePanel((v) => !v)}
            className="px-4 py-2 min-h-[38px] text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-xl tactile-btn whitespace-nowrap"
          >
            {showCreatePanel ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>Close Drawer</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Save Form with Title</span>
              </>
            )}
          </TactileClickButton>
        </div>
      </div>

      {/* Live Animated Search Bar */}
      <motion.div
        animate={{
          scale: searchFocused ? 1.005 : 1,
        }}
        transition={{type: 'spring', stiffness: 420, damping: 32}}
        className={`relative rounded-2xl border transition-colors bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm tactile-cream-card ${
          searchFocused
            ? 'border-[#1C1917] dark:border-[#D6C7B2] ring-2 ring-[#1C1917]/10 dark:ring-[#D6C7B2]/15'
            : 'border-[#E5DDD0] dark:border-[#2F2A25]'
        }`}
      >
        <div className="flex items-center gap-3 px-4 py-3">
          <motion.span
            animate={{
              scale: searchFocused || isSearching ? 1.1 : 1,
              rotate: isSearching ? -8 : 0,
            }}
            transition={{type: 'spring', stiffness: 450, damping: 24}}
            className="text-[#78716C] dark:text-[#A8A29E] shrink-0"
          >
            <Search className="w-4 h-4" />
          </motion.span>

          <div className="relative flex-1 min-w-0">
            <input
              type="search"
              aria-label="Search saved forms"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              className="w-full bg-transparent text-sm text-[#1C1917] dark:text-[#F5F0E6] focus:outline-none pr-2"
            />
            {!searchQuery && (
              <div className="pointer-events-none absolute inset-0 flex items-center overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={hintIndex}
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.25, ease: LUXURY_EASE}}
                    className="text-sm text-[#8C8275] truncate"
                  >
                    {SEARCH_HINTS[hintIndex]}
                  </motion.span>
                </AnimatePresence>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <AnimatePresence>
              {isSearching && (
                <motion.span
                  initial={{opacity: 0, scale: 0.9}}
                  animate={{opacity: 1, scale: 1}}
                  exit={{opacity: 0, scale: 0.9}}
                  className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#C7BEB2]"
                >
                  {filteredForms.length} / {savedForms.length}
                </motion.span>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {searchQuery && (
                <motion.button
                  type="button"
                  initial={{opacity: 0, scale: 0.8}}
                  animate={{opacity: 1, scale: 1}}
                  exit={{opacity: 0, scale: 0.8}}
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] hover:bg-[#EAE2D3]/70 dark:hover:bg-[#2C2824] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Animated active bottom search beam */}
        <motion.div
          initial={false}
          animate={{
            scaleX: searchFocused || isSearching ? 1 : 0,
            opacity: searchFocused || isSearching ? 1 : 0,
          }}
          transition={{duration: 0.28, ease: LUXURY_EASE}}
          style={{transformOrigin: 'left'}}
          className="h-0.5 bg-gradient-to-r from-[#1C1917] via-amber-700 to-[#1C1917] dark:from-[#EFE8DC] dark:via-amber-400 dark:to-[#EFE8DC] rounded-b-2xl"
        />
      </motion.div>

      {/* Animated Collapsible "Save Form with Title" Drawer */}
      <AnimatePresence initial={false}>
        {showCreatePanel && (
          <motion.div
            initial={{opacity: 0, height: 0}}
            animate={{opacity: 1, height: 'auto'}}
            exit={{opacity: 0, height: 0}}
            transition={{duration: 0.28, ease: LUXURY_EASE}}
            className="overflow-hidden"
          >
            <form
              onSubmit={handleCreateSubmit}
              className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 space-y-4 tactile-cream-card"
            >
              <div className="flex items-center justify-between gap-3 pb-2 border-b border-[#E5DDD0] dark:border-[#2F2A25]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                  <BookmarkPlus className="w-4 h-4 text-amber-800 dark:text-amber-400" />
                  <span>Save Form with Title</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreatePanel(false)}
                  className="p-1 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {liveForms.length > 0 && (
                <div>
                  <label className={labelClass}>Load from Created Form (optional)</label>
                  <select
                    value={sourceFormId}
                    onChange={(e) => handleSelectSourceForm(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Manual entry or pick a live form...</option>
                    {liveForms.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.shortAddress} · {f.propertyTitle} ({f.rentPrice})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Saved Title *</label>
                  <input
                    type="text"
                    value={savedTitle}
                    onChange={(e) => setSavedTitle(e.target.value)}
                    placeholder="e.g. Wilmington 2BR VIP Listing"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Folder Name</label>
                  <input
                    type="text"
                    value={folderName}
                    onChange={(e) => setFolderName(e.target.value)}
                    placeholder="General"
                    className={inputClass}
                  />
                  {existingFolders.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {existingFolders.slice(0, 6).map((fName) => (
                        <button
                          key={fName}
                          type="button"
                          onClick={() => setFolderName(fName)}
                          className={`px-2 py-0.5 text-[11px] font-medium rounded-md border cursor-pointer transition-colors ${
                            folderName.trim().toLowerCase() === fName.toLowerCase()
                              ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] dark:border-[#EFE8DC]'
                              : 'bg-[#F6F2EA] dark:bg-[#141210] text-[#57534E] dark:text-[#A8A29E] border-[#DDD3C2] dark:border-[#332E29]'
                          }`}
                        >
                          {fName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="md:col-span-2">
                  <label className={labelClass}>Full Address *</label>
                  <input
                    type="text"
                    value={fullAddress}
                    onChange={(e) => {
                      setFullAddress(e.target.value);
                      if (!shortAddress) {
                        setShortAddress(shortenAddress(e.target.value));
                      }
                    }}
                    placeholder="1900 W 3rd St, APT C, Wilmington, DE 19805"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Rent Price</label>
                  <input
                    type="text"
                    value={rentPrice}
                    onChange={(e) => setRentPrice(e.target.value)}
                    placeholder="$1,450"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Coordinator / Subadmin</label>
                  <input
                    type="text"
                    value={subadminName}
                    onChange={(e) => setSubadminName(e.target.value)}
                    placeholder="Elena Vance"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Listing Link (optional)</label>
                  <input
                    type="url"
                    value={listingLink}
                    onChange={(e) => setListingLink(e.target.value)}
                    placeholder="https://..."
                    className={inputClass}
                  />
                </div>
              </div>

              {createError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 font-medium"
                >
                  {createError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <TactileClickButton
                  onClick={() => setShowCreatePanel(false)}
                  className="px-4 py-2 min-h-[38px] text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] bg-[#F6F2EA] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl"
                >
                  <span>Cancel</span>
                </TactileClickButton>
                <TactileClickButton
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 min-h-[38px] text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-xl tactile-btn"
                >
                  <span>{isCreating ? 'Saving...' : 'Save to Library'}</span>
                </TactileClickButton>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Folding Folder & Card List */}
      {savedForms.length === 0 ? (
        <div className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-10 text-center space-y-3 tactile-cream-card">
          <div className="mx-auto w-11 h-11 rounded-2xl bg-[#F4EFE6] dark:bg-[#26221E] border border-[#DDD3C2] dark:border-[#38332E] flex items-center justify-center text-[#57534E] dark:text-[#A8A29E]">
            <Folder className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            No saved forms yet
          </p>
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] max-w-md mx-auto">
            Save any created rental form with a custom title and folder so you can find, unfold, and reuse it anytime.
          </p>
          <div className="pt-1">
            <TactileClickButton
              onClick={() => setShowCreatePanel(true)}
              className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-xl tactile-btn"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save First Form</span>
            </TactileClickButton>
          </div>
        </div>
      ) : folderGroups.length === 0 ? (
        <div className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-8 text-center space-y-3 tactile-cream-card">
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            No saved forms match "{searchQuery}"
          </p>
          <TactileClickButton
            onClick={() => setSearchQuery('')}
            className="px-4 py-2 text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl"
          >
            <span>Clear Search</span>
          </TactileClickButton>
        </div>
      ) : (
        <div className="space-y-3.5">
          {folderGroups.map((group) => {
            const isFolderOpen = isSearching || Boolean(openFolders[group.key]);

            return (
              <div
                key={group.key}
                className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl overflow-hidden tactile-cream-card"
              >
                {/* Folding Folder Header */}
                <button
                  type="button"
                  onClick={() =>
                    setOpenFolders((prev) => ({
                      ...prev,
                      [group.key]: !isFolderOpen,
                    }))
                  }
                  aria-expanded={isFolderOpen}
                  className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F6F2EA]/70 dark:hover:bg-[#24201C]/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <motion.span
                      animate={{rotate: isFolderOpen ? 90 : 0}}
                      transition={{type: 'spring', stiffness: 380, damping: 28}}
                      className="text-[#78716C] dark:text-[#A8A29E] shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </motion.span>
                    <span className="text-amber-800 dark:text-amber-400 shrink-0">
                      {isFolderOpen ? (
                        <FolderOpen className="w-4 h-4" />
                      ) : (
                        <Folder className="w-4 h-4" />
                      )}
                    </span>
                    <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6] truncate">
                      {group.label}
                    </span>
                    <span className="text-xs text-[#78716C] dark:text-[#A8A29E] font-mono tabular-nums shrink-0">
                      · {group.items.length} {group.items.length === 1 ? 'form' : 'forms'}
                    </span>
                  </div>

                  <span className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E] whitespace-nowrap shrink-0">
                    {isFolderOpen ? 'Fold' : 'Unfold'}
                  </span>
                </button>

                {/* Folder Contents (Smooth Folding) */}
                <AnimatePresence initial={false}>
                  {isFolderOpen && (
                    <motion.div
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      transition={{duration: 0.28, ease: LUXURY_EASE}}
                      className="overflow-hidden border-t border-[#E5DDD0] dark:border-[#2F2A25]"
                    >
                      <div className="divide-y divide-[#EDE6D8] dark:divide-[#2A2622]">
                        {group.items.map((entry) => {
                          const theme = getThemeById(entry.themeId);
                          const isCardExpanded =
                            isSearching || Boolean(expandedCards[entry.id]);
                          const isEditingThis = editingEntryId === entry.id;
                          const isCopied = copiedId === entry.id;
                          const resolvedBg =
                            resolveBackgroundImage(entry.backgroundImage) ||
                            theme.defaultBackground;

                          return (
                            <div key={entry.id} className="bg-transparent">
                              {/* Folded Form Summary Row */}
                              <div className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCards((prev) => ({
                                      ...prev,
                                      [entry.id]: !isCardExpanded,
                                    }))
                                  }
                                  aria-expanded={isCardExpanded}
                                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer flex-1"
                                >
                                  <motion.span
                                    animate={{rotate: isCardExpanded ? 90 : 0}}
                                    transition={{type: 'spring', stiffness: 400, damping: 28}}
                                    className="text-[#78716C] dark:text-[#A8A29E] shrink-0"
                                  >
                                    <ChevronRight className="w-4 h-4" />
                                  </motion.span>

                                  <div className="flex items-center gap-1 shrink-0">
                                    {theme.previewSwatch.slice(0, 2).map((hex, i) => (
                                      <span
                                        key={i}
                                        style={{backgroundColor: hex}}
                                        className="w-2.5 h-2.5 rounded-full border border-black/15"
                                      />
                                    ))}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6] truncate">
                                      {entry.savedTitle}
                                    </div>
                                    <div className="text-xs text-[#78716C] dark:text-[#A8A29E] truncate flex items-center gap-1.5">
                                      <span className="truncate">{entry.shortAddress}</span>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono tabular-nums shrink-0">
                                        {entry.rentPrice}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate">{entry.subadminName}</span>
                                    </div>
                                  </div>
                                </button>

                                <div className="flex items-center gap-1.5 shrink-0 pl-7 sm:pl-0">
                                  <TactileClickButton
                                    onClick={() => onUseInBuilder(entry)}
                                    className="px-3 py-1.5 min-h-[34px] text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-xl tactile-btn whitespace-nowrap"
                                  >
                                    <FilePlus2 className="w-3.5 h-3.5" />
                                    <span>Use in Builder</span>
                                  </TactileClickButton>

                                  <TactileClickButton
                                    onClick={() =>
                                      setExpandedCards((prev) => ({
                                        ...prev,
                                        [entry.id]: !isCardExpanded,
                                      }))
                                    }
                                    className="px-2.5 py-1.5 min-h-[34px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl whitespace-nowrap"
                                  >
                                    <span>{isCardExpanded ? 'Hide' : 'Details'}</span>
                                  </TactileClickButton>
                                </div>
                              </div>

                              {/* Unfolded Form Card Details */}
                              <AnimatePresence initial={false}>
                                {isCardExpanded && (
                                  <motion.div
                                    initial={{opacity: 0, height: 0}}
                                    animate={{opacity: 1, height: 'auto'}}
                                    exit={{opacity: 0, height: 0}}
                                    transition={{duration: 0.25, ease: LUXURY_EASE}}
                                    className="overflow-hidden"
                                  >
                                    <div className="px-4 sm:px-5 pb-4 pt-1 space-y-3">
                                      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4 p-3.5 rounded-xl bg-[#F6F2EA]/75 dark:bg-[#141210]/75 border border-[#E5DDD0] dark:border-[#2C2824]">
                                        <div
                                          className="h-28 md:h-full min-h-[112px] relative rounded-lg overflow-hidden bg-stone-900"
                                          style={{background: theme.fallbackGradient}}
                                        >
                                          {resolvedBg && (
                                            <img
                                              src={resolvedBg}
                                              alt={entry.savedTitle}
                                              referrerPolicy="no-referrer"
                                              className="w-full h-full object-cover opacity-85"
                                            />
                                          )}
                                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                                          <div className="absolute bottom-2 left-2.5 right-2.5 text-white">
                                            <div className="text-[11px] text-white/80 truncate">
                                              {theme.name}
                                            </div>
                                            <div className="text-xs font-semibold truncate">
                                              {entry.propertyTitle}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex flex-col justify-between gap-3 min-w-0">
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                            <div className="min-w-0">
                                              <div className="text-[#78716C] dark:text-[#A8A29E]">
                                                Full Address
                                              </div>
                                              <div className="font-medium text-[#1C1917] dark:text-[#F5F0E6] truncate">
                                                {entry.fullAddress}
                                              </div>
                                            </div>

                                            <div className="min-w-0">
                                              <div className="text-[#78716C] dark:text-[#A8A29E]">
                                                Layout & Coordinator
                                              </div>
                                              <div className="font-medium text-[#1C1917] dark:text-[#F5F0E6] truncate">
                                                {entry.beds} Bed / {entry.baths} Bath {entry.rentalType} · {entry.subadminName}
                                              </div>
                                            </div>

                                            <div className="min-w-0">
                                              <div className="text-[#78716C] dark:text-[#A8A29E]">
                                                Short Path
                                              </div>
                                              <div className="font-mono text-[#1C1917] dark:text-[#F5F0E6] truncate">
                                                /{entry.urlPrefix || defaultUrlPrefix}/{entry.slug}
                                              </div>
                                            </div>

                                            <div className="min-w-0">
                                              <div className="text-[#78716C] dark:text-[#A8A29E]">
                                                Listing Link
                                              </div>
                                              {entry.listingLink ? (
                                                <a
                                                  href={entry.listingLink}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-400 hover:underline truncate max-w-full"
                                                >
                                                  <Link2 className="w-3 h-3 shrink-0" />
                                                  <span className="truncate">{entry.listingLink}</span>
                                                </a>
                                              ) : (
                                                <div className="text-[#8C8275]">None</div>
                                              )}
                                            </div>
                                          </div>

                                          {isEditingThis ? (
                                            <div className="pt-2 border-t border-[#E5DDD0] dark:border-[#2C2824] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                              <input
                                                type="text"
                                                value={editTitle}
                                                onChange={(e) => setEditTitle(e.target.value)}
                                                placeholder="Saved Title"
                                                className="flex-1 px-3 py-1.5 text-xs bg-[#FFFDF8] dark:bg-[#1E1B18] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E] rounded-lg focus:outline-none"
                                              />
                                              <input
                                                type="text"
                                                value={editFolder}
                                                onChange={(e) => setEditFolder(e.target.value)}
                                                placeholder="Folder"
                                                className="w-full sm:w-36 px-3 py-1.5 text-xs bg-[#FFFDF8] dark:bg-[#1E1B18] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E] rounded-lg focus:outline-none"
                                              />
                                              <div className="flex items-center gap-1.5 shrink-0">
                                                <TactileClickButton
                                                  disabled={isUpdating}
                                                  onClick={() => handleSaveInlineRename(entry)}
                                                  className="px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-lg"
                                                >
                                                  <span>{isUpdating ? 'Saving...' : 'Save'}</span>
                                                </TactileClickButton>
                                                <TactileClickButton
                                                  onClick={() => setEditingEntryId(null)}
                                                  className="px-2.5 py-1.5 text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] bg-[#FFFDF8] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-lg"
                                                >
                                                  <span>Cancel</span>
                                                </TactileClickButton>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="pt-2 border-t border-[#E5DDD0] dark:border-[#2C2824] flex flex-wrap items-center justify-between gap-2">
                                              <div className="flex flex-wrap items-center gap-2">
                                                <TactileClickButton
                                                  onClick={() => onPreview(toPreviewConfig(entry))}
                                                  className="px-2.5 py-1.5 min-h-[32px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#FFFDF8] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-lg hover:bg-[#EAE2D3] dark:hover:bg-[#2E2924]"
                                                >
                                                  <Eye className="w-3.5 h-3.5" />
                                                  <span>Preview</span>
                                                </TactileClickButton>

                                                <TactileClickButton
                                                  onClick={() => handleCopySlugUrl(entry)}
                                                  className={`px-2.5 py-1.5 min-h-[32px] text-xs font-semibold rounded-lg border ${
                                                    isCopied
                                                      ? 'bg-emerald-800 text-white border-emerald-800 dark:bg-emerald-500 dark:text-stone-950'
                                                      : 'text-[#1C1917] dark:text-[#F5F0E6] bg-[#FFFDF8] dark:bg-[#24201C] border-[#DDD3C2] dark:border-[#38332E]'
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
                                              </div>

                                              <div className="flex items-center gap-1.5">
                                                <TactileClickButton
                                                  onClick={() => {
                                                    setEditingEntryId(entry.id);
                                                    setEditTitle(entry.savedTitle);
                                                    setEditFolder(entry.folderName || 'General');
                                                  }}
                                                  title="Rename Title or Folder"
                                                  className="px-2.5 py-1.5 min-h-[32px] text-xs font-semibold text-[#57534E] dark:text-[#C7BEB2] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] bg-[#FFFDF8] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-lg"
                                                >
                                                  <Pencil className="w-3.5 h-3.5" />
                                                  <span>Rename</span>
                                                </TactileClickButton>

                                                <TactileClickButton
                                                  onClick={() => setPendingDelete(entry)}
                                                  title="Delete Saved Form"
                                                  className="p-1.5 min-h-[32px] min-w-[32px] text-[#78716C] hover:text-red-700 dark:hover:text-red-400 bg-[#FFFDF8] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-lg"
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </TactileClickButton>
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
