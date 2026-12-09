import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {Check, Copy, ExternalLink, Search, Trash2} from 'lucide-react';
import type {RentalFormConfig, RentalSubmission} from '../types/rental';
import {
  formatMultipleSubmissionsForSheets,
  formatSubmissionForSheets,
} from '../utils/sheets';
import {AdminConfirmDialog, TactileClickButton} from './AdminOverlays';

interface SubmissionsPanelProps {
  submissions: RentalSubmission[];
  forms?: RentalFormConfig[];
  onDeleteSubmission: (submission: RentalSubmission) => Promise<void>;
  onNotify: (title: string, subtitle?: string) => void;
}

export function SubmissionsPanel({
  submissions,
  forms = [],
  onDeleteSubmission,
  onNotify,
}: SubmissionsPanelProps) {
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [selectedSubadmin, setSelectedSubadmin] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<RentalSubmission | null>(null);

  // Enrich private fullAddress from workspace privateForms so Columns A–I paste includes Col G cleanly
  const enrichedSubmissions = useMemo(() => {
    if (forms.length === 0) return submissions;
    const byId = new Map<string, RentalFormConfig>();
    const bySlug = new Map<string, RentalFormConfig>();
    for (const f of forms) {
      byId.set(f.id, f);
      bySlug.set(f.slug, f);
    }
    return submissions.map((sub) => {
      if (sub.fullAddress) return sub;
      const matched = byId.get(sub.formId) || bySlug.get(sub.formSlug);
      return matched?.fullAddress ? {...sub, fullAddress: matched.fullAddress} : sub;
    });
  }, [submissions, forms]);

  const uniqueDates = useMemo(() => {
    const map = new Map<string, string>();
    for (const sub of enrichedSubmissions) {
      map.set(sub.dateKey, sub.formattedDate);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [enrichedSubmissions]);

  const uniqueSubadmins = useMemo(() => {
    const set = new Set<string>();
    for (const sub of enrichedSubmissions) {
      if (sub.subadminName) set.add(sub.subadminName);
    }
    return Array.from(set).sort();
  }, [enrichedSubmissions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedSubmissions.filter((sub) => {
      if (selectedDate !== 'all' && sub.dateKey !== selectedDate) return false;
      if (selectedSubadmin !== 'all' && sub.subadminName !== selectedSubadmin) return false;
      if (!q) return true;
      return (
        sub.clientName.toLowerCase().includes(q) ||
        sub.clientPhone.toLowerCase().includes(q) ||
        sub.subadminName.toLowerCase().includes(q) ||
        sub.shortAddress.toLowerCase().includes(q) ||
        sub.fullAddress.toLowerCase().includes(q) ||
        sub.propertyTitle.toLowerCase().includes(q)
      );
    });
  }, [enrichedSubmissions, search, selectedDate, selectedSubadmin]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{
      dateKey: string;
      formattedDate: string;
      items: RentalSubmission[];
    }> = [];
    const byKey = new Map<string, RentalSubmission[]>();

    for (const sub of filtered) {
      const list = byKey.get(sub.dateKey) ?? [];
      list.push(sub);
      byKey.set(sub.dateKey, list);
    }

    const sortedKeys = Array.from(byKey.keys()).sort((a, b) => b.localeCompare(a));
    for (const dateKey of sortedKeys) {
      const items = byKey.get(dateKey) ?? [];
      groups.push({
        dateKey,
        formattedDate: items[0]?.formattedDate ?? dateKey,
        items,
      });
    }
    return groups;
  }, [filtered]);

  const copyText = async (text: string, markerId: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(markerId);
    onNotify('Copied Columns A–I', label);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === markerId ? null : curr));
    }, 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-3.5 tactile-cream-card">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8C8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, address, subadmin..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] placeholder:text-[#8C8275] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#D6C7B2]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Filter by date"
            className="px-3 py-2 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl tabular-nums focus:outline-none focus:border-[#1C1917] dark:focus:border-[#D6C7B2]"
          >
            <option value="all">All Dates ({submissions.length})</option>
            {uniqueDates.map(([key, formatted]) => (
              <option key={key} value={key}>
                {formatted}
              </option>
            ))}
          </select>

          <select
            value={selectedSubadmin}
            onChange={(e) => setSelectedSubadmin(e.target.value)}
            aria-label="Filter by subadmin"
            className="px-3 py-2 text-sm bg-[#F6F2EA] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl focus:outline-none focus:border-[#1C1917] dark:focus:border-[#D6C7B2]"
          >
            <option value="all">All Subadmins</option>
            {uniqueSubadmins.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {groupedByDate.length === 0 ? (
        <div className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-10 text-center tactile-cream-card">
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            No submissions found
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map((group, gIdx) => {
            const isGroupCopied = copiedId === `group-${group.dateKey}`;
            return (
              <motion.section
                key={group.dateKey}
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.35, delay: gIdx * 0.04, ease: [0.22, 1, 0.36, 1]}}
                className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl overflow-hidden tactile-cream-card"
              >
                <div className="px-4 py-3 bg-[#F6F2EA] dark:bg-[#171513] border-b border-[#E5DDD0] dark:border-[#2F2A25] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-sm">
                    <span className="font-semibold text-[#1C1917] dark:text-[#F5F0E6] font-mono tabular-nums">
                      {group.formattedDate}
                    </span>
                    <span className="text-[#C7BCA9] dark:text-[#443E37]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#57534E] dark:text-[#A8A29E] tabular-nums">
                      {group.items.length}
                    </span>
                  </div>

                  <TactileClickButton
                    onClick={() =>
                      copyText(
                        formatMultipleSubmissionsForSheets(group.items),
                        `group-${group.dateKey}`,
                        `${group.items.length} rows (${group.formattedDate})`,
                      )
                    }
                    className={`px-3.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                      isGroupCopied
                        ? 'bg-emerald-800 text-white border-emerald-800 dark:bg-emerald-500 dark:text-stone-950 dark:border-emerald-500'
                        : 'bg-[#FFFDF8] dark:bg-[#24201C] text-[#1C1917] dark:text-[#F5F0E6] border-[#DDD3C2] dark:border-[#38332E] hover:bg-[#EFE8DC] dark:hover:bg-[#2E2924]'
                    }`}
                  >
                    {isGroupCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied ({group.items.length})</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy All ({group.items.length})</span>
                      </>
                    )}
                  </TactileClickButton>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5DDD0] dark:border-[#2F2A25] text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E] bg-[#FFFDF8] dark:bg-[#1E1B18]">
                        <th className="py-2.5 px-4 whitespace-nowrap">Client</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Details</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Subadmin</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Property</th>
                        <th className="py-2.5 px-4 whitespace-nowrap text-right">Rent</th>
                        <th className="py-2.5 px-4 whitespace-nowrap text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE8DC] dark:divide-[#2A2622] text-sm">
                      {group.items.map((sub) => {
                        const isRowCopied = copiedId === sub.id;
                        return (
                          <tr
                            key={sub.id}
                            className="hover:bg-[#FAF6EE] dark:hover:bg-[#25211D] transition-colors align-top"
                          >
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                                {sub.clientName}
                              </div>
                              <div className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                                {sub.clientPhone}
                              </div>
                            </td>

                            <td className="py-3 px-4 text-xs text-[#44403C] dark:text-[#D6CFC5] space-y-0.5 whitespace-nowrap">
                              <div>
                                {sub.occupants} · Pets:{' '}
                                {sub.hasPets === 'yes' ? sub.petDetails || 'Yes' : 'No'}
                              </div>
                              <div className="text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                                {sub.moveInDate || 'Flexible'} ·{' '}
                                <span className="text-[#1C1917] dark:text-[#F5F0E6] font-medium">
                                  {sub.inquiryIntent === 'tour_only'
                                    ? 'Viewing Only'
                                    : 'Full Details'}
                                </span>
                              </div>
                            </td>

                            <td className="py-3 px-4 text-sm font-medium text-[#292524] dark:text-[#E7E0D5] whitespace-nowrap">
                              {sub.subadminName}
                            </td>

                            <td className="py-3 px-4 max-w-xs">
                              <div className="font-medium text-[#1C1917] dark:text-[#F5F0E6]">
                                {sub.propertyTitle}
                              </div>
                              <div className="text-xs text-[#78716C] dark:text-[#A8A29E] truncate">
                                {sub.shortAddress}
                              </div>
                            </td>

                            <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#1C1917] dark:text-[#F5F0E6] whitespace-nowrap">
                              {sub.rentPrice}
                            </td>

                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <TactileClickButton
                                  title="Copy Columns A–I"
                                  onClick={() =>
                                    copyText(
                                      formatSubmissionForSheets(sub),
                                      sub.id,
                                      sub.clientName,
                                    )
                                  }
                                  className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-xl transition-colors whitespace-nowrap tactile-btn ${
                                    isRowCopied
                                      ? 'bg-emerald-800 text-white dark:bg-emerald-500 dark:text-stone-950'
                                      : 'bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412]'
                                  }`}
                                >
                                  {isRowCopied ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </TactileClickButton>

                                {sub.listingLink && (
                                  <a
                                    href={sub.listingLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Open listing"
                                    className="p-2 text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl bg-[#F6F2EA] dark:bg-[#141210]"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}

                                <TactileClickButton
                                  onClick={() => setPendingDelete(sub)}
                                  title="Delete"
                                  className="p-2 text-[#78716C] hover:text-red-700 dark:hover:text-red-400 border border-[#DDD3C2] dark:border-[#332E29] rounded-xl bg-[#F6F2EA] dark:bg-[#141210]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </TactileClickButton>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </motion.section>
            );
          })}
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Submission"
        message={`Remove inquiry from ${pendingDelete?.clientName ?? 'client'}?`}
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) {
            const target = pendingDelete;
            await onDeleteSubmission(target);
            setPendingDelete(null);
            onNotify('Submission Deleted', target.clientName);
          }
        }}
      />
    </div>
  );
}
