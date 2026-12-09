import React, {useState} from 'react';
import {motion} from 'motion/react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {FormUrlPrefix, RentalFormConfig} from '../types/rental';
import {
  buildShortFormPath,
  makeShortFormSlug,
  sanitizeFormSlug,
} from '../utils/address';
import {saveDefaultUrlPrefix, updateFormCustomUrl} from '../utils/api';
import {TactileClickButton} from './AdminOverlays';

interface AdminUrlCustomizerProps {
  forms: RentalFormConfig[];
  defaultPrefix: FormUrlPrefix;
  onDefaultPrefixChanged: (next: FormUrlPrefix) => void;
  onFormUpdated: (updated: RentalFormConfig) => void;
  onNotify: (title: string, subtitle?: string) => void;
}

const PREFIX_OPTIONS: Array<{
  value: FormUrlPrefix;
  label: string;
  hint: string;
}> = [
  {value: 'f', label: '/f/', hint: 'Short Form Link'},
  {value: 'r', label: '/r/', hint: 'Rental Link'},
  {value: 'p', label: '/p/', hint: 'Property Link'},
];

export function AdminUrlCustomizer({
  forms,
  defaultPrefix,
  onDefaultPrefixChanged,
  onFormUpdated,
  onNotify,
}: AdminUrlCustomizerProps) {
  const [savingPrefix, setSavingPrefix] = useState(false);
  const [draftSlugs, setDraftSlugs] = useState<Record<string, string>>({});
  const [draftPrefixes, setDraftPrefixes] = useState<Record<string, FormUrlPrefix>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorById, setErrorById] = useState<Record<string, string>>({});

  const origin = window.location.origin;

  const handleSelectDefaultPrefix = async (prefix: FormUrlPrefix) => {
    if (savingPrefix || prefix === defaultPrefix) return;
    setSavingPrefix(true);
    try {
      const saved = await saveDefaultUrlPrefix(prefix);
      onDefaultPrefixChanged(saved);
      onNotify('Default Short URL Prefix Saved', `New forms will use /${saved}/`);
    } catch (err) {
      onNotify(
        'Failed to Update Prefix',
        err instanceof Error ? err.message : 'Please try again',
      );
    } finally {
      setSavingPrefix(false);
    }
  };

  const getDraftSlug = (form: RentalFormConfig) =>
    draftSlugs[form.id] !== undefined ? draftSlugs[form.id] : form.slug;

  const getDraftPrefix = (form: RentalFormConfig): FormUrlPrefix =>
    draftPrefixes[form.id] ?? form.urlPrefix ?? defaultPrefix;

  const handleRandomShortSlug = (form: RentalFormConfig) => {
    const shortCode = makeShortFormSlug('');
    setDraftSlugs((prev) => ({...prev, [form.id]: shortCode}));
    setErrorById((prev) => ({...prev, [form.id]: ''}));
  };

  const handleSaveFormUrl = async (form: RentalFormConfig) => {
    const slug = sanitizeFormSlug(getDraftSlug(form));
    const prefix = getDraftPrefix(form);
    if (slug.length < 2) {
      setErrorById((prev) => ({
        ...prev,
        [form.id]: 'Short code must be at least 2 characters.',
      }));
      return;
    }

    setSavingId(form.id);
    setErrorById((prev) => ({...prev, [form.id]: ''}));
    try {
      const updated = await updateFormCustomUrl(form.id, slug, prefix);
      onFormUpdated(updated);
      setDraftSlugs((prev) => {
        const next = {...prev};
        delete next[form.id];
        return next;
      });
      setDraftPrefixes((prev) => {
        const next = {...prev};
        delete next[form.id];
        return next;
      });
      onNotify('Short URL Updated', `${origin}/${prefix}/${updated.slug}`);
    } catch (err) {
      setErrorById((prev) => ({
        ...prev,
        [form.id]: err instanceof Error ? err.message : 'Could not update short URL.',
      }));
    } finally {
      setSavingId(null);
    }
  };

  const handleCopyShortUrl = async (form: RentalFormConfig) => {
    const path = buildShortFormPath(
      {slug: getDraftSlug(form), urlPrefix: getDraftPrefix(form)},
      defaultPrefix,
    );
    const fullUrl = `${origin}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = fullUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(form.id);
    onNotify('Short Link Copied', fullUrl);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === form.id ? null : curr));
    }, 2000);
  };

  return (
    <div className="space-y-6">
      {/* Default Short URL Format Selector */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.35, ease: [0.22, 1, 0.36, 1]}}
        className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 sm:p-6 tactile-cream-card space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F0E6] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#78716C] dark:text-[#A8A29E]" />
            <span>Short Form URL Customizer</span>
          </h2>
          <span className="text-xs font-mono text-[#78716C] dark:text-[#A8A29E]">
            No long query strings
          </span>
        </div>

        <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
          Choose the default short path prefix for your shared rental forms, or customize each form link individually below.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PREFIX_OPTIONS.map((opt) => {
            const active = defaultPrefix === opt.value;
            return (
              <TactileClickButton
                key={opt.value}
                disabled={savingPrefix}
                onClick={() => handleSelectDefaultPrefix(opt.value)}
                className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                  active
                    ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917] dark:bg-[#EFE8DC] dark:text-[#171412] dark:border-[#EFE8DC] tactile-btn'
                    : 'bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] border-[#DDD3C2] dark:border-[#332E29] hover:border-[#A89F91]'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-sm font-bold">{opt.label}</div>
                    <div
                      className={`text-[11px] ${
                        active
                          ? 'text-[#D6C7B2] dark:text-[#57534E]'
                          : 'text-[#78716C] dark:text-[#A8A29E]'
                      }`}
                    >
                      {opt.hint}
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4 shrink-0" />}
                </div>
              </TactileClickButton>
            );
          })}
        </div>
      </motion.section>

      {/* Per-Form Short Link Customizer List */}
      {forms.length === 0 ? (
        <div className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-10 text-center tactile-cream-card">
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            No forms created yet
          </p>
          <p className="mt-1 text-xs text-[#78716C] dark:text-[#A8A29E]">
            Create a rental form first to customize its short link.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {forms.map((form, idx) => {
            const currentSlug = getDraftSlug(form);
            const currentPrefix = getDraftPrefix(form);
            const hasChanges =
              sanitizeFormSlug(currentSlug) !== form.slug ||
              currentPrefix !== (form.urlPrefix || defaultPrefix);
            const isSaving = savingId === form.id;
            const isCopied = copiedId === form.id;
            const liveShortUrl = `${origin}/${currentPrefix}/${sanitizeFormSlug(currentSlug) || form.slug}`;
            const savedShortUrl = `${origin}${buildShortFormPath(form, defaultPrefix)}`;

            return (
              <motion.div
                key={form.id}
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                transition={{
                  duration: 0.34,
                  delay: idx * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-4 sm:p-5 tactile-cream-card space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1C1917] dark:text-[#F5F0E6] truncate">
                      {form.propertyTitle} · {form.rentPrice}
                    </div>
                    <div className="text-xs text-[#78716C] dark:text-[#A8A29E] truncate">
                      {form.shortAddress} · {form.subadminName}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <TactileClickButton
                      onClick={() => handleCopyShortUrl(form)}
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
                      href={savedShortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] bg-[#F6F2EA] dark:bg-[#24201C] border border-[#DDD3C2] dark:border-[#38332E] rounded-xl hover:bg-[#EAE2D3] dark:hover:bg-[#2E2924] whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </a>
                  </div>
                </div>

                {/* Inline Short URL Customizer */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
                  <div className="flex-1 flex items-center bg-[#F6F2EA] dark:bg-[#141210] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl overflow-hidden focus-within:border-[#1C1917] dark:focus-within:border-[#D6C7B2]">
                    <select
                      aria-label={`Prefix for ${form.propertyTitle}`}
                      value={currentPrefix}
                      onChange={(e) =>
                        setDraftPrefixes((prev) => ({
                          ...prev,
                          [form.id]: e.target.value as FormUrlPrefix,
                        }))
                      }
                      className="px-3 py-2.5 text-xs font-mono font-bold text-[#1C1917] dark:text-[#F5F0E6] bg-[#EDE6D8] dark:bg-[#1A1815] border-r border-[#DDD3C2] dark:border-[#332E29] focus:outline-none cursor-pointer"
                    >
                      <option value="f">/f/</option>
                      <option value="r">/r/</option>
                      <option value="p">/p/</option>
                    </select>

                    <input
                      type="text"
                      value={currentSlug}
                      onChange={(e) => {
                        setDraftSlugs((prev) => ({
                          ...prev,
                          [form.id]: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]+/g, '-'),
                        }));
                        setErrorById((prev) => ({...prev, [form.id]: ''}));
                      }}
                      placeholder="apt1"
                      className="w-full px-3 py-2 text-sm font-mono text-[#1C1917] dark:text-[#F5F0E6] bg-transparent focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <TactileClickButton
                      onClick={() => handleRandomShortSlug(form)}
                      title="Generate 5-char ultra-short code"
                      className="px-3 py-2 min-h-[38px] text-xs font-semibold rounded-xl bg-[#F6F2EA] dark:bg-[#24201C] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E]"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Shorten</span>
                    </TactileClickButton>

                    <TactileClickButton
                      disabled={isSaving || !hasChanges}
                      onClick={() => handleSaveFormUrl(form)}
                      className="px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Saving...' : 'Save URL'}</span>
                    </TactileClickButton>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#78716C] dark:text-[#A8A29E]">
                  <span className="truncate">Live: {liveShortUrl}</span>
                  {errorById[form.id] && (
                    <span className="text-red-600 dark:text-red-400 font-sans font-medium">
                      {errorById[form.id]}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
