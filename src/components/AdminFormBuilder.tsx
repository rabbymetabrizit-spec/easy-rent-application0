import React, {useEffect, useState} from 'react';
import {
  BookmarkPlus,
  Check,
  Eye,
  Image as ImageIcon,
  Link2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type {
  FormUrlPrefix,
  RentalFormConfig,
  SavedFormEntry,
  ThemeId,
} from '../types/rental';
import {
  BACKGROUND_PRESETS,
  bgNordicApartment,
  RENTAL_THEMES,
  resolveBackgroundImage,
} from '../themes/themes';
import {
  buildPropertyTitle,
  makeShortFormSlug,
  shortenAddress,
} from '../utils/address';
import {createForm, createSavedForm, updateForm} from '../utils/api';
import {TactileClickButton} from './AdminOverlays';

interface AdminFormBuilderProps {
  editingForm: RentalFormConfig | null;
  draftPreset?: SavedFormEntry | null;
  defaultUrlPrefix?: FormUrlPrefix;
  onSaved: (form: RentalFormConfig) => void;
  onSavedFormEntry?: (entry: SavedFormEntry) => void;
  onCancel: () => void;
  onPreview: (draft: RentalFormConfig) => void;
}

const BED_OPTIONS = ['Studio', '1', '2', '3', '4', '5', '6'];
const BATH_OPTIONS = ['1', '1.5', '2', '2.5', '3', '3.5', '4'];
const RENTAL_TYPE_OPTIONS = [
  'Apartment',
  'House',
  'Townhouse',
  'Condo',
  'Duplex',
  'Room',
  'Studio',
];

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        if (dataUrl.length > 350000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.52);
        }
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

export function AdminFormBuilder({
  editingForm,
  draftPreset = null,
  defaultUrlPrefix = 'f',
  onSaved,
  onSavedFormEntry,
  onCancel,
  onPreview,
}: AdminFormBuilderProps) {
  const initialSource = editingForm ?? draftPreset;

  const [fullAddress, setFullAddress] = useState(initialSource?.fullAddress ?? '');
  const [shortAddress, setShortAddress] = useState(initialSource?.shortAddress ?? '');
  const [shortAddressManual, setShortAddressManual] = useState(Boolean(initialSource));

  const [listingLink, setListingLink] = useState(initialSource?.listingLink ?? '');
  const [subadminName, setSubadminName] = useState(initialSource?.subadminName ?? '');
  const [rentPrice, setRentPrice] = useState(initialSource?.rentPrice ?? '');

  const [beds, setBeds] = useState(initialSource?.beds ?? '2');
  const [baths, setBaths] = useState(initialSource?.baths ?? '2');
  const [rentalType, setRentalType] = useState(initialSource?.rentalType ?? 'Apartment');
  const [propertyTitle, setPropertyTitle] = useState(
    initialSource?.propertyTitle ?? buildPropertyTitle('2', '2', 'Apartment'),
  );
  const [titleManual, setTitleManual] = useState(Boolean(initialSource));

  const [urlPrefix, setUrlPrefix] = useState<FormUrlPrefix>(
    initialSource?.urlPrefix ?? defaultUrlPrefix,
  );
  const [slug, setSlug] = useState(
    editingForm ? editingForm.slug : draftPreset ? makeShortFormSlug(draftPreset.shortAddress || draftPreset.savedTitle) : '',
  );
  const [slugManual, setSlugManual] = useState(Boolean(editingForm));

  const [themeId, setThemeId] = useState<ThemeId>(
    initialSource?.themeId ?? 'nordic-daylight',
  );
  const [backgroundImage, setBackgroundImage] = useState(
    initialSource
      ? resolveBackgroundImage(initialSource.backgroundImage)
      : bgNordicApartment,
  );
  const [customImageUrl, setCustomImageUrl] = useState(() => {
    const resolved = resolveBackgroundImage(initialSource?.backgroundImage);
    return resolved &&
      !BACKGROUND_PRESETS.some((p) => p.url === resolved) &&
      !resolved.startsWith('data:')
      ? resolved
      : '';
  });

  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [savedTitleInput, setSavedTitleInput] = useState(
    draftPreset?.savedTitle ? `${draftPreset.savedTitle} (Copy)` : '',
  );
  const [folderNameInput, setFolderNameInput] = useState(
    draftPreset?.folderName ?? 'General',
  );
  const [isSavingToLibrary, setIsSavingToLibrary] = useState(false);
  const [libraryNotice, setLibraryNotice] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!shortAddressManual) {
      setShortAddress(shortenAddress(fullAddress));
    }
  }, [fullAddress, shortAddressManual]);

  useEffect(() => {
    if (!titleManual) {
      setPropertyTitle(buildPropertyTitle(beds, baths, rentalType));
    }
  }, [beds, baths, rentalType, titleManual]);

  useEffect(() => {
    if (!slugManual && fullAddress.trim()) {
      setSlug(makeShortFormSlug(shortenAddress(fullAddress) || fullAddress));
    }
  }, [fullAddress, slugManual]);

  const handleSelectTheme = (nextThemeId: ThemeId) => {
    setThemeId(nextThemeId);
    const matched = RENTAL_THEMES.find((t) => t.id === nextThemeId);
    const isPresetOrEmpty =
      !backgroundImage ||
      BACKGROUND_PRESETS.some((p) => p.url === backgroundImage);
    if (matched && isPresetOrEmpty) {
      setBackgroundImage(matched.defaultBackground);
      setCustomImageUrl('');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      if (compressed.length > 390000) {
        setError('Image is too large even after compression. Use a smaller photo or image URL.');
        return;
      }
      setBackgroundImage(compressed);
      setCustomImageUrl('');
    } catch {
      setError('Invalid image file.');
    }
  };

  const buildDraftConfig = (): RentalFormConfig => ({
    id: editingForm?.id ?? 'draft-preview',
    slug: slug.trim() || makeShortFormSlug(fullAddress || 'rental'),
    urlPrefix,
    fullAddress: '',
    shortAddress:
      shortAddress.trim() ||
      shortenAddress(fullAddress.trim() || '1900 W 3rd St, APT C, Wilmington, DE 19805'),
    listingLink: listingLink.trim(),
    subadminName: subadminName.trim() || 'Coordinator',
    rentPrice: rentPrice.trim() || '$1,450',
    beds,
    baths,
    rentalType,
    propertyTitle: propertyTitle.trim() || buildPropertyTitle(beds, baths, rentalType),
    themeId,
    backgroundImage,
    isActive: true,
    createdAt: editingForm?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const handleSaveToSavedLibraryOnly = async () => {
    setError('');
    setLibraryNotice('');

    if (!fullAddress.trim() || !subadminName.trim() || !rentPrice.trim()) {
      setError('Full Address, Subadmin Name, and Rent Price are required before saving.');
      return;
    }

    const computedTitle =
      savedTitleInput.trim() ||
      `${shortAddress.trim() || shortenAddress(fullAddress.trim())} · ${propertyTitle.trim() || buildPropertyTitle(beds, baths, rentalType)}`;

    setIsSavingToLibrary(true);
    try {
      const savedEntry = await createSavedForm({
        savedTitle: computedTitle,
        folderName: folderNameInput.trim() || 'General',
        sourceFormId: editingForm?.id || '',
        slug: slug.trim() || makeShortFormSlug(shortAddress || fullAddress),
        urlPrefix,
        fullAddress: fullAddress.trim(),
        shortAddress: shortAddress.trim() || shortenAddress(fullAddress.trim()),
        listingLink: listingLink.trim(),
        subadminName: subadminName.trim(),
        rentPrice: rentPrice.trim(),
        beds,
        baths,
        rentalType,
        propertyTitle:
          propertyTitle.trim() || buildPropertyTitle(beds, baths, rentalType),
        themeId,
        backgroundImage,
      });
      onSavedFormEntry?.(savedEntry);
      setLibraryNotice(`Saved "${savedEntry.savedTitle}" to ${savedEntry.folderName}`);
      if (!savedTitleInput.trim()) {
        setSavedTitleInput(savedEntry.savedTitle);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save to Saved Forms.');
    } finally {
      setIsSavingToLibrary(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLibraryNotice('');

    if (!fullAddress.trim() || !subadminName.trim() || !rentPrice.trim()) {
      setError('Full Address, Subadmin Name, and Rent Price are required.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        slug: slug.trim() || makeShortFormSlug(shortAddress || fullAddress),
        urlPrefix,
        fullAddress: fullAddress.trim(),
        shortAddress: shortAddress.trim() || shortenAddress(fullAddress.trim()),
        listingLink: listingLink.trim(),
        subadminName: subadminName.trim(),
        rentPrice: rentPrice.trim(),
        beds,
        baths,
        rentalType,
        propertyTitle:
          propertyTitle.trim() || buildPropertyTitle(beds, baths, rentalType),
        themeId,
        backgroundImage,
        isActive: true,
      };

      const saved = editingForm
        ? await updateForm(editingForm.id, payload)
        : await createForm(payload);

      if (saveToLibrary) {
        const computedTitle =
          savedTitleInput.trim() ||
          `${saved.shortAddress} · ${saved.propertyTitle}`;
        const savedEntry = await createSavedForm({
          savedTitle: computedTitle,
          folderName: folderNameInput.trim() || 'General',
          sourceFormId: saved.id,
          slug: saved.slug,
          urlPrefix: saved.urlPrefix || urlPrefix,
          fullAddress: saved.fullAddress,
          shortAddress: saved.shortAddress,
          listingLink: saved.listingLink,
          subadminName: saved.subadminName,
          rentPrice: saved.rentPrice,
          beds: saved.beds,
          baths: saved.baths,
          rentalType: saved.rentalType,
          propertyTitle: saved.propertyTitle,
          themeId: saved.themeId,
          backgroundImage: saved.backgroundImage,
        });
        onSavedFormEntry?.(savedEntry);
      }

      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save form.');
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] placeholder:text-[#8C8275] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#D6C7B2]';
  const labelClass = 'block text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5] mb-1';
  const cardClass =
    'bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 tactile-cream-card';

  const previewShortUrl = `${window.location.origin}/${urlPrefix}/${slug || 'short'}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E5DDD0] dark:border-[#2F2A25]">
        <h2 className="text-lg font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
          {editingForm ? 'Edit Form' : 'New Form'}
        </h2>

        <div className="flex items-center gap-2 shrink-0">
          <TactileClickButton
            onClick={() => onPreview(buildDraftConfig())}
            className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#FFFDF8] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl hover:bg-[#EFE8DC] dark:hover:bg-[#2E2924] whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </TactileClickButton>
          {editingForm && (
            <TactileClickButton
              onClick={onCancel}
              className="px-3 py-2 min-h-[38px] text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] rounded-xl"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </TactileClickButton>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`space-y-4 ${cardClass}`}>
          <div>
            <label className={labelClass}>Full Address *</label>
            <input
              type="text"
              value={fullAddress}
              onChange={(e) => setFullAddress(e.target.value)}
              placeholder="1900 W 3rd St, APT C, Wilmington, DE 19805"
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5]">
                Short Address
              </label>
              {shortAddressManual && (
                <button
                  type="button"
                  onClick={() => {
                    setShortAddressManual(false);
                    setShortAddress(shortenAddress(fullAddress));
                  }}
                  className="text-xs text-amber-800 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  Auto
                </button>
              )}
            </div>
            <input
              type="text"
              value={shortAddress}
              onChange={(e) => {
                setShortAddressManual(true);
                setShortAddress(e.target.value);
              }}
              placeholder="W 3rd St, Wilmington, DE"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass}>Subadmin Name *</label>
              <input
                type="text"
                value={subadminName}
                onChange={(e) => setSubadminName(e.target.value)}
                placeholder="Elena Vance"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Rent Price *</label>
              <input
                type="text"
                value={rentPrice}
                onChange={(e) => setRentPrice(e.target.value)}
                placeholder="$1,450"
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Listing Link</label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-[#8C8275] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={listingLink}
                onChange={(e) => setListingLink(e.target.value)}
                placeholder="https://..."
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>
        </div>

        <div className={`space-y-4 ${cardClass}`}>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Beds</label>
              <select
                value={beds}
                onChange={(e) => {
                  setBeds(e.target.value);
                  setTitleManual(false);
                }}
                className={inputClass}
              >
                {BED_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b === 'Studio' ? 'Studio' : `${b} ${b === '1' ? 'Bed' : 'Beds'}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Baths</label>
              <select
                value={baths}
                onChange={(e) => {
                  setBaths(e.target.value);
                  setTitleManual(false);
                }}
                className={inputClass}
              >
                {BATH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b} {b === '1' ? 'Bath' : 'Baths'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Type</label>
              <select
                value={rentalType}
                onChange={(e) => {
                  setRentalType(e.target.value);
                  setTitleManual(false);
                }}
                className={inputClass}
              >
                {RENTAL_TYPE_OPTIONS.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5]">
                Property Title
              </label>
              {titleManual && (
                <button
                  type="button"
                  onClick={() => {
                    setTitleManual(false);
                    setPropertyTitle(buildPropertyTitle(beds, baths, rentalType));
                  }}
                  className="text-xs text-amber-800 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  Auto
                </button>
              )}
            </div>
            <input
              type="text"
              value={propertyTitle}
              onChange={(e) => {
                setTitleManual(true);
                setPropertyTitle(e.target.value);
              }}
              placeholder="2 Beds 2 Baths House"
              className={`${inputClass} font-medium`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#44403C] dark:text-[#D6CFC5]">
                Custom Short URL
              </label>
              <button
                type="button"
                onClick={() => {
                  setSlugManual(true);
                  setSlug(makeShortFormSlug(''));
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                <span>Short Code</span>
              </button>
            </div>
            <div className="flex items-center bg-[#F6F2EA] dark:bg-[#141210] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl overflow-hidden focus-within:border-[#1C1917] dark:focus-within:border-[#D6C7B2]">
              <select
                aria-label="Short URL Prefix"
                value={urlPrefix}
                onChange={(e) => setUrlPrefix(e.target.value as FormUrlPrefix)}
                className="px-3 py-2.5 text-xs font-mono font-bold text-[#1C1917] dark:text-[#F5F0E6] bg-[#EDE6D8] dark:bg-[#1A1815] border-r border-[#DDD3C2] dark:border-[#332E29] focus:outline-none cursor-pointer"
              >
                <option value="f">/f/</option>
                <option value="r">/r/</option>
                <option value="p">/p/</option>
              </select>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugManual(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'));
                }}
                placeholder="w3rd"
                className="w-full px-3 py-2.5 text-sm font-mono text-[#1C1917] dark:text-[#F5F0E6] bg-transparent focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] font-mono text-[#78716C] dark:text-[#A8A29E] truncate">
              {previewShortUrl}
            </p>
          </div>
        </div>
      </div>

      {/* 10 Themes Selector */}
      <div className={`space-y-3 ${cardClass}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            Theme
          </h3>
          <span className="text-xs font-mono text-[#78716C] dark:text-[#A8A29E] tabular-nums">
            10
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {RENTAL_THEMES.map((theme, idx) => {
            const selected = themeId === theme.id;
            return (
              <TactileClickButton
                key={theme.id}
                onClick={() => handleSelectTheme(theme.id)}
                className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                  selected
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF7F2] dark:border-[#EFE8DC] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn'
                    : 'border-[#DDD3C2] dark:border-[#332E29] bg-[#F6F2EA] dark:bg-[#141210] hover:border-[#A89F91] text-[#1C1917] dark:text-[#F5F0E6]'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {theme.previewSwatch.map((hex, sIdx) => (
                      <span
                        key={sIdx}
                        style={{backgroundColor: hex}}
                        className="w-3.5 h-3.5 rounded-full border border-black/15"
                      />
                    ))}
                  </div>
                  {selected ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <span className="text-[11px] font-mono opacity-45 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  )}
                </div>

                <div className="w-full text-left text-xs font-semibold leading-tight truncate">
                  {theme.name}
                </div>
              </TactileClickButton>
            );
          })}
        </div>
      </div>

      {/* Background Picture */}
      <div className={`space-y-4 ${cardClass}`}>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6] flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#78716C] dark:text-[#A8A29E]" />
            <span>Background Picture</span>
          </h3>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#24201C] hover:bg-[#EAE2D3] dark:hover:bg-[#2E2924] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setBackgroundImage('');
              setCustomImageUrl('');
            }}
            className={`relative aspect-[16/10] rounded-xl overflow-hidden border text-left p-2 flex flex-col justify-end cursor-pointer transition-all ${
              backgroundImage === ''
                ? 'border-[#1C1917] dark:border-[#EFE8DC] ring-2 ring-[#1C1917] dark:ring-[#EFE8DC]'
                : 'border-[#DDD3C2] dark:border-[#332E29] hover:border-[#A89F91]'
            }`}
            style={{
              background:
                RENTAL_THEMES.find((t) => t.id === themeId)?.fallbackGradient ??
                '#1e293b',
            }}
          >
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-black/55 text-white w-fit">
              None
            </span>
          </button>

          {BACKGROUND_PRESETS.map((preset) => {
            const active = backgroundImage === preset.url;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setBackgroundImage(preset.url);
                  setCustomImageUrl('');
                }}
                className={`group relative aspect-[16/10] rounded-xl overflow-hidden border cursor-pointer transition-all ${
                  active
                    ? 'border-[#1C1917] dark:border-[#EFE8DC] ring-2 ring-[#1C1917] dark:ring-[#EFE8DC]'
                    : 'border-[#DDD3C2] dark:border-[#332E29] hover:border-[#A89F91]'
                }`}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <span className="absolute bottom-1 left-1.5 right-1.5 text-[10px] font-medium text-white truncate text-left">
                  {preset.label}
                </span>
                {active && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#1C1917] text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <input
          type="url"
          value={customImageUrl}
          onChange={(e) => {
            setCustomImageUrl(e.target.value);
            setBackgroundImage(e.target.value.trim());
          }}
          placeholder="Custom image URL (https://...)"
          className={inputClass}
        />
      </div>

      {/* Save with Custom Title to Saved Forms Library */}
      <div className={`space-y-4 ${cardClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookmarkPlus className="w-4 h-4 text-amber-800 dark:text-amber-400 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                Save Form with Title
              </h3>
              <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                Store this form in your searchable Saved Forms library with a custom title and folder.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={saveToLibrary}
              onChange={(e) => setSaveToLibrary(e.target.checked)}
              className="w-4 h-4 rounded accent-[#1C1917] dark:accent-[#EFE8DC] cursor-pointer"
            />
            <span>Also save on Create / Update</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px_auto] gap-3 items-end">
          <div>
            <label className={labelClass}>Saved Title</label>
            <input
              type="text"
              value={savedTitleInput}
              onChange={(e) => setSavedTitleInput(e.target.value)}
              placeholder={`${shortAddress || 'W 3rd St'} · VIP Template`}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Folder Name</label>
            <input
              type="text"
              value={folderNameInput}
              onChange={(e) => setFolderNameInput(e.target.value)}
              placeholder="General"
              className={inputClass}
            />
          </div>

          <TactileClickButton
            disabled={isSavingToLibrary}
            onClick={handleSaveToSavedLibraryOnly}
            className="px-4 py-2.5 min-h-[42px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] hover:bg-[#EAE2D3] dark:hover:bg-[#2E2924] rounded-xl whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>{isSavingToLibrary ? 'Saving...' : 'Save to Saved Forms'}</span>
          </TactileClickButton>
        </div>

        {libraryNotice && (
          <div className="text-xs font-medium text-emerald-800 dark:text-emerald-400">
            {libraryNotice}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 font-medium"
        >
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <TactileClickButton
          onClick={() => onPreview(buildDraftConfig())}
          className="px-4 py-2.5 min-h-[42px] text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#FFFDF8] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl hover:bg-[#EFE8DC] dark:hover:bg-[#2E2924]"
        >
          <span>Preview</span>
        </TactileClickButton>
        <TactileClickButton
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 min-h-[42px] text-sm font-semibold text-[#FAF7F2] bg-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] rounded-xl tactile-btn"
        >
          <span>{isSaving ? 'Saving...' : editingForm ? 'Save Changes' : 'Create Form'}</span>
        </TactileClickButton>
      </div>
    </form>
  );
}
