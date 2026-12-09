import React, {useState} from 'react';
import {motion} from 'motion/react';
import {
  Activity,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Inbox,
  Link2,
  Pencil,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  FormUrlPrefix,
  MainOverviewStats,
  RentalFormConfig,
  RentalSubmission,
} from '../types/rental';
import {buildShortFormPath} from '../utils/address';
import {internalEmailToUsername} from '../utils/api';
import {buildCopyAdminFullUrl} from './AdminCopyManager';
import {TactileClickButton} from './AdminOverlays';

interface AdminMainOverviewProps {
  overview: MainOverviewStats | null;
  mainForms: RentalFormConfig[];
  recentSubmissions: RentalSubmission[];
  defaultUrlPrefix?: FormUrlPrefix;
  onGoToSubmissions: () => void;
  onGoToCopyAdmins: () => void;
  onGoToUrlCustomizer: () => void;
  onEditCopyAdmin: (id: string) => void;
  onNotify: (title: string, subtitle?: string) => void;
}

const CARD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function AdminMainOverview({
  overview,
  mainForms,
  recentSubmissions,
  defaultUrlPrefix = 'f',
  onGoToSubmissions,
  onGoToCopyAdmins,
  onGoToUrlCustomizer,
  onEditCopyAdmin,
  onNotify,
}: AdminMainOverviewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyQuickUrl = async (url: string, id: string, title: string, subtitle: string) => {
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
    setCopiedId(id);
    onNotify(title, subtitle);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 2000);
  };

  if (!overview) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 bg-[#FFFDF8]/90 dark:bg-[#1E1B18]/90 border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 bg-[#FFFDF8]/90 dark:bg-[#1E1B18]/90 border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl animate-pulse" />
      </div>
    );
  }

  const totalCustomers =
    overview.mainSubmissionsCount + overview.copyAdminsSubmissionsCount;
  const totalLiveForms = overview.mainFormsCount + overview.copyAdminsFormsCount;
  const maxDailyTotal = Math.max(
    1,
    ...overview.dailyActivity.map((d) => d.mainCount + d.copyCount),
  );
  const maxCopySubs = Math.max(
    1,
    ...overview.copyAdmins.map((ca) => ca.submissionsCount),
  );

  const origin = window.location.origin;

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          whileHover={{y: -2}}
          transition={{duration: 0.34, ease: CARD_EASE}}
          className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 tactile-cream-card flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
            <span>Main Admin Leads</span>
            <Inbox className="w-4 h-4 text-amber-700 dark:text-amber-400" />
          </div>
          <div>
            <div className="text-3xl font-bold font-mono tabular-nums text-[#1C1917] dark:text-[#F5F0E6]">
              {overview.mainSubmissionsCount}
            </div>
            <div className="mt-1.5 text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
              {overview.mainFormsCount} Active Main Forms
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          whileHover={{y: -2}}
          transition={{duration: 0.34, delay: 0.05, ease: CARD_EASE}}
          className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 tactile-cream-card flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
            <span>Copy Admins</span>
            <UserPlus className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div>
            <div className="text-3xl font-bold font-mono tabular-nums text-[#1C1917] dark:text-[#F5F0E6]">
              {overview.copyAdminsCount}
            </div>
            <div className="mt-1.5 text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
              Isolated Cloud Workspaces
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          whileHover={{y: -2}}
          transition={{duration: 0.34, delay: 0.1, ease: CARD_EASE}}
          className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 tactile-cream-card flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
            <span>Copy Admin Leads</span>
            <Users className="w-4 h-4 text-sky-700 dark:text-sky-400" />
          </div>
          <div>
            <div className="text-3xl font-bold font-mono tabular-nums text-[#1C1917] dark:text-[#F5F0E6]">
              {overview.copyAdminsSubmissionsCount}
            </div>
            <div className="mt-1.5 text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
              Total Network: {totalCustomers} Leads
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          whileHover={{y: -2}}
          transition={{duration: 0.34, delay: 0.15, ease: CARD_EASE}}
          className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 tactile-cream-card flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
            <span>Live Short Forms</span>
            <Link2 className="w-4 h-4 text-[#78716C] dark:text-[#A8A29E]" />
          </div>
          <div>
            <div className="text-3xl font-bold font-mono tabular-nums text-[#1C1917] dark:text-[#F5F0E6]">
              {totalLiveForms}
            </div>
            <div className="mt-1.5 text-xs font-mono text-[#78716C] dark:text-[#A8A29E]">
              Default path: /{defaultUrlPrefix}/code
            </div>
          </div>
        </motion.div>
      </div>

      {/* 7-Day Activity & Quick Short Links Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 7-Day Network Activity Chart */}
        <motion.section
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.38, delay: 0.08, ease: CARD_EASE}}
          className="lg:col-span-7 bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl p-5 tactile-cream-card flex flex-col justify-between space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
              <Activity className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>7-Day Network Leads</span>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#1C1917] dark:bg-[#EFE8DC]" />
                Main Admin
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 dark:bg-amber-400" />
                Copy Admins
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-40 pt-4 pb-1 px-1">
            {overview.dailyActivity.map((day, i) => {
              const mainPct = Math.round((day.mainCount / maxDailyTotal) * 100);
              const copyPct = Math.round((day.copyCount / maxDailyTotal) * 100);
              const total = day.mainCount + day.copyCount;

              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center justify-end h-full gap-1.5 group"
                >
                  <div className="text-[11px] font-mono tabular-nums text-[#78716C] dark:text-[#A8A29E] opacity-80 group-hover:opacity-100">
                    {total}
                  </div>
                  <div className="w-full max-w-[34px] h-24 rounded-lg bg-[#F2ECE0] dark:bg-[#141210] border border-[#E5DDD0] dark:border-[#2A2622] p-1 flex flex-col justify-end gap-0.5 overflow-hidden">
                    {day.copyCount > 0 && (
                      <motion.div
                        initial={{height: 0}}
                        animate={{height: `${Math.max(10, copyPct)}%`}}
                        transition={{duration: 0.45, delay: 0.1 + i * 0.04, ease: CARD_EASE}}
                        title={`${day.label} Copy Admins: ${day.copyCount}`}
                        className="w-full rounded-[4px] bg-amber-600 dark:bg-amber-400"
                      />
                    )}
                    {day.mainCount > 0 && (
                      <motion.div
                        initial={{height: 0}}
                        animate={{height: `${Math.max(10, mainPct)}%`}}
                        transition={{duration: 0.45, delay: 0.14 + i * 0.04, ease: CARD_EASE}}
                        title={`${day.label} Main Admin: ${day.mainCount}`}
                        className="w-full rounded-[4px] bg-[#1C1917] dark:bg-[#EFE8DC]"
                      />
                    )}
                  </div>
                  <div className="text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E]">
                    {day.label}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Quick Short Form Links Bar */}
        <motion.section
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.38, delay: 0.12, ease: CARD_EASE}}
          className="lg:col-span-5 bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl overflow-hidden tactile-cream-card flex flex-col justify-between"
        >
          <div className="px-5 py-3.5 bg-[#F6F2EA] dark:bg-[#171513] border-b border-[#E5DDD0] dark:border-[#2F2A25] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
              <Link2 className="w-4 h-4 text-[#78716C] dark:text-[#A8A29E]" />
              <span>Quick Short Links</span>
            </div>
            <TactileClickButton
              onClick={onGoToUrlCustomizer}
              className="px-3 py-1.5 min-h-[30px] text-xs font-semibold rounded-xl bg-[#FFFDF8] dark:bg-[#24201C] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E]"
            >
              <span>Customize</span>
              <ArrowRight className="w-3 h-3" />
            </TactileClickButton>
          </div>

          {mainForms.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#78716C] dark:text-[#A8A29E]">
              Create a form to generate its short shareable link.
            </div>
          ) : (
            <div className="divide-y divide-[#EFE8DC] dark:divide-[#2A2622] flex-1">
              {mainForms.slice(0, 4).map((form) => {
                const path = buildShortFormPath(form, defaultUrlPrefix);
                const fullUrl = `${origin}${path}`;
                const isCopied = copiedId === `form-${form.id}`;

                return (
                  <div
                    key={form.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#FAF6EE] dark:hover:bg-[#25211D] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6] truncate">
                        {form.shortAddress || form.propertyTitle}
                      </div>
                      <div className="text-[11px] font-mono text-[#78716C] dark:text-[#A8A29E] truncate">
                        {path} · {form.rentPrice}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <TactileClickButton
                        onClick={() =>
                          copyQuickUrl(
                            fullUrl,
                            `form-${form.id}`,
                            'Short Link Copied',
                            fullUrl,
                          )
                        }
                        className={`px-2.5 py-1.5 min-h-[30px] text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap tactile-btn ${
                          isCopied
                            ? 'bg-emerald-800 text-white dark:bg-emerald-500 dark:text-stone-950'
                            : 'bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412]'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </TactileClickButton>

                      <a
                        href={fullUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open Short Form"
                        className="p-1.5 text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] rounded-lg bg-[#F6F2EA] dark:bg-[#141210]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>
      </div>

      {/* Copy Admins Breakdown */}
      <section className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl overflow-hidden tactile-cream-card">
        <div className="px-5 py-3.5 bg-[#F6F2EA] dark:bg-[#171513] border-b border-[#E5DDD0] dark:border-[#2F2A25] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            <span>Copy Admins Breakdown</span>
            <span className="text-[#C7BCA9] dark:text-[#443E37]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
              {overview.copyAdminsCount}
            </span>
          </div>

          <TactileClickButton
            onClick={onGoToCopyAdmins}
            className="px-3.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Manage Copy Admins</span>
          </TactileClickButton>
        </div>

        {overview.copyAdmins.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#57534E] dark:text-[#A8A29E]">
              No copy admins created yet.
            </p>
            <TactileClickButton
              onClick={onGoToCopyAdmins}
              className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] dark:bg-[#EFE8DC] dark:text-[#171412] tactile-btn"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create First Copy Admin</span>
            </TactileClickButton>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5DDD0] dark:border-[#2F2A25] text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E]">
                  <th className="py-2.5 px-5 whitespace-nowrap">Owner &amp; Username</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Admin URL</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">Forms</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Customers Share</th>
                  <th className="py-2.5 px-5 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC] dark:divide-[#2A2622] text-sm">
                {overview.copyAdmins.map((ca) => {
                  const isCopied = copiedId === ca.id;
                  const fullUrl = buildCopyAdminFullUrl(ca);
                  const pct = Math.round((ca.submissionsCount / maxCopySubs) * 100);

                  return (
                    <tr
                      key={ca.id}
                      className="hover:bg-[#FAF6EE] dark:hover:bg-[#25211D] transition-colors"
                    >
                      <td className="py-3 px-5 whitespace-nowrap">
                        <div className="font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                          {ca.ownerName}
                        </div>
                        {ca.ownerEmail && (
                          <div className="text-[11px] font-mono text-[#78716C] dark:text-[#A8A29E] flex items-center gap-1 mt-0.5">
                            <User className="w-3 h-3" />
                            <span>@{internalEmailToUsername(ca.ownerEmail)}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#57534E] dark:text-[#A8A29E] whitespace-nowrap">
                        /a/{ca.slug}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#57534E] dark:text-[#A8A29E]">
                        {ca.formsCount}
                      </td>
                      <td className="py-3 px-4 min-w-[160px]">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono tabular-nums font-bold text-[#1C1917] dark:text-[#F5F0E6] w-8">
                            {ca.submissionsCount}
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-[#EFE8DC] dark:bg-[#2A2622] overflow-hidden">
                            <motion.div
                              initial={{width: 0}}
                              animate={{width: `${ca.submissionsCount > 0 ? Math.max(8, pct) : 0}%`}}
                              transition={{duration: 0.45, ease: CARD_EASE}}
                              className="h-full rounded-full bg-[#1C1917] dark:bg-[#EFE8DC]"
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <TactileClickButton
                            onClick={() =>
                              copyQuickUrl(
                                fullUrl,
                                ca.id,
                                'Copy Admin URL Copied',
                                `${ca.ownerName} · ${ca.ownerEmail ? `@${internalEmailToUsername(ca.ownerEmail)}` : `/a/${ca.slug}`}`,
                              )
                            }
                            className={`px-3 py-1.5 min-h-[32px] text-xs font-semibold rounded-xl transition-colors whitespace-nowrap tactile-btn ${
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

                          <TactileClickButton
                            onClick={() => onEditCopyAdmin(ca.id)}
                            title="Edit Copy Admin"
                            className="p-2 text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl bg-[#F6F2EA] dark:bg-[#141210]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </TactileClickButton>

                          <a
                            href={fullUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open Copy Admin"
                            className="p-2 text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#332E29] rounded-xl bg-[#F6F2EA] dark:bg-[#141210]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Main Admin Inquiries */}
      <section className="bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border border-[#E5DDD0] dark:border-[#2F2A25] rounded-2xl overflow-hidden tactile-cream-card">
        <div className="px-5 py-3.5 bg-[#F6F2EA] dark:bg-[#171513] border-b border-[#E5DDD0] dark:border-[#2F2A25] flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            Recent Main Admin Inquiries
          </div>

          <TactileClickButton
            onClick={onGoToSubmissions}
            className="px-3 py-1.5 min-h-[32px] text-xs font-semibold rounded-xl bg-[#FFFDF8] dark:bg-[#24201C] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E]"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </TactileClickButton>
        </div>

        {recentSubmissions.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">
            No customer inquiries received in Main Admin yet.
          </div>
        ) : (
          <div className="divide-y divide-[#EFE8DC] dark:divide-[#2A2622]">
            {recentSubmissions.slice(0, 5).map((sub) => (
              <div
                key={sub.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sm hover:bg-[#FAF6EE] dark:hover:bg-[#25211D] transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                    {sub.clientName}
                  </div>
                  <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-mono tabular-nums">
                    {sub.clientPhone} · {sub.shortAddress}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                    {sub.propertyTitle}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#78716C] dark:text-[#A8A29E]">
                    {sub.formattedDate} · {sub.rentPrice}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
