import React, {useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion, useScroll, useSpring, useTransform} from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  Check,
  Eye,
  FileText,
  Globe,
  Home,
  Loader2,
  MapPin,
  PawPrint,
  Phone,
  User,
  Users,
  X,
} from 'lucide-react';
import type {InquiryIntent, Language, RentalFormConfig, RentalSubmission} from '../types/rental';
import {getThemeById, resolveBackgroundImage} from '../themes/themes';
import {FORM_TRANSLATIONS} from '../utils/i18n';
import {DuplicateSubmissionError, submitRentalInquiry} from '../utils/api';
import {
  AnimatedCheckIcon,
  AnimatedClickOption,
  AnimatedSubmitButton,
  getBoxMotionProps,
  LiveAnimatedText,
  ScrollSlideSection,
} from './ThemeMotionPrimitives';

interface ClientRentalFormProps {
  form: RentalFormConfig;
  initialLanguage?: Language;
  previewMode?: boolean;
  onSubmitted?: (submission: RentalSubmission) => void;
}

export function ClientRentalForm({
  form,
  initialLanguage = 'en',
  previewMode = false,
  onSubmitted,
}: ClientRentalFormProps) {
  const theme = useMemo(() => getThemeById(form.themeId), [form.themeId]);
  const [lang, setLang] = useState<Language>(initialLanguage);
  const t = FORM_TRANSLATIONS[lang];

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [occupants, setOccupants] = useState(t.occupantsOptions[0]);
  const [customOccupants, setCustomOccupants] = useState('');
  const [hasPets, setHasPets] = useState<'yes' | 'no'>('no');
  const [petDetails, setPetDetails] = useState('');
  const [moveInDate, setMoveInDate] = useState('');
  // Default selection: Request Full Property Details
  const [inquiryIntent, setInquiryIntent] = useState<InquiryIntent>('full_details');

  const [errors, setErrors] = useState<{name?: string; phone?: string; general?: string}>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedSubmission, setConfirmedSubmission] = useState<RentalSubmission | null>(null);
  const [duplicateAlert, setDuplicateAlert] = useState<'phone' | 'name' | 'both' | null>(null);
  const [isExited, setIsExited] = useState(false);
  const [bgLoadError, setBgLoadError] = useState(false);
  const [previewHistory, setPreviewHistory] = useState<Array<{name: string; phone: string}>>([]);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const mobileNameInputRef = useRef<HTMLInputElement>(null);
  const mobilePhoneInputRef = useRef<HTMLInputElement>(null);

  const {scrollYProgress} = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {stiffness: 200, damping: 28});
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);

  const effectiveBg =
    resolveBackgroundImage(form.backgroundImage) || theme.defaultBackground;
  const showPhotoBg = Boolean(effectiveBg) && !bgLoadError;
  const displayLocation = form.shortAddress || form.propertyTitle;

  const handleToggleLanguage = () => {
    const nextLang: Language = lang === 'en' ? 'es' : 'en';
    const currentIdx = FORM_TRANSLATIONS[lang].occupantsOptions.indexOf(occupants);
    setLang(nextLang);
    if (currentIdx !== -1) {
      setOccupants(FORM_TRANSLATIONS[nextLang].occupantsOptions[currentIdx]);
    }
    setErrors({});
  };

  const validate = (): boolean => {
    const nextErrors: {name?: string; phone?: string} = {};
    const trimmedName = clientName.trim();
    const trimmedPhone = clientPhone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');

    if (!trimmedName) {
      nextErrors.name = t.nameRequiredError;
    }
    if (!trimmedPhone) {
      nextErrors.phone = t.phoneRequiredError;
    } else if (phoneDigits.length < 7) {
      nextErrors.phone = t.phoneInvalidError;
    }

    setErrors(nextErrors);

    if (nextErrors.name) {
      const target = window.innerWidth < 768 ? mobileNameInputRef.current : nameInputRef.current;
      target?.focus();
      target?.scrollIntoView({behavior: 'smooth', block: 'center'});
      return false;
    }
    if (nextErrors.phone) {
      const target = window.innerWidth < 768 ? mobilePhoneInputRef.current : phoneInputRef.current;
      target?.focus();
      target?.scrollIntoView({behavior: 'smooth', block: 'center'});
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setErrors({});
    const finalOccupants = customOccupants.trim() || occupants;
    const normName = clientName.trim().replace(/\s+/g, ' ').toLowerCase();
    const normPhone = clientPhone.replace(/\D/g, '');

    try {
      let saved: RentalSubmission;
      if (previewMode) {
        const dupPhone = previewHistory.some((h) => h.phone === normPhone);
        const dupName = previewHistory.some((h) => h.name === normName);
        if (dupPhone || dupName) {
          setDuplicateAlert(dupPhone && dupName ? 'both' : dupPhone ? 'phone' : 'name');
          setIsSubmitting(false);
          return;
        }
        setPreviewHistory((prev) => [...prev, {name: normName, phone: normPhone}]);

        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        saved = {
          id: `preview-${Date.now()}`,
          formId: form.id,
          formSlug: form.slug,
          submittedAt: now.toISOString(),
          dateKey: `${year}-${month}-${day}`,
          formattedDate: `${day}/${month}/${year}`,
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          occupants: finalOccupants,
          hasPets,
          petDetails: hasPets === 'yes' ? petDetails.trim() : '',
          moveInDate: moveInDate.trim(),
          inquiryIntent,
          preferredLanguage: lang,
          subadminName: form.subadminName,
          shortAddress: form.shortAddress,
          rentPrice: form.rentPrice,
          propertyTitle: form.propertyTitle,
          fullAddress: '',
          listingLink: form.listingLink,
        };
      } else {
        saved = await submitRentalInquiry({
          formId: form.id,
          formSlug: form.slug,
          workspaceId: form.workspaceId,
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          occupants: finalOccupants,
          hasPets,
          petDetails: hasPets === 'yes' ? petDetails.trim() : '',
          moveInDate: moveInDate.trim(),
          inquiryIntent,
          preferredLanguage: lang,
          subadminName: form.subadminName,
          shortAddress: form.shortAddress,
          rentPrice: form.rentPrice,
          propertyTitle: form.propertyTitle,
          listingLink: form.listingLink,
        });
      }

      setConfirmedSubmission(saved);
      onSubmitted?.(saved);
    } catch (err) {
      if (err instanceof DuplicateSubmissionError) {
        setDuplicateAlert(err.duplicateField);
      } else {
        setErrors({
          general: err instanceof Error ? err.message : t.submitErrorGeneric,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setClientName('');
    setClientPhone('');
    setOccupants(t.occupantsOptions[0]);
    setCustomOccupants('');
    setHasPets('no');
    setPetDetails('');
    setMoveInDate('');
    setInquiryIntent('full_details');
    setErrors({});
    setConfirmedSubmission(null);
  };

  const handleExitForm = () => {
    setConfirmedSubmission(null);
    setIsExited(true);
    try {
      window.open('', '_self');
      window.close();
    } catch {
      // Fallback screen renders cleanly when browser restricts window.close()
    }
  };

  const handleCloseDuplicateAlert = () => {
    const field = duplicateAlert;
    setDuplicateAlert(null);
    window.setTimeout(() => {
      if (field === 'name') {
        const target = window.innerWidth < 768 ? mobileNameInputRef.current : nameInputRef.current;
        target?.focus();
        target?.scrollIntoView({behavior: 'smooth', block: 'center'});
      } else {
        const target = window.innerWidth < 768 ? mobilePhoneInputRef.current : phoneInputRef.current;
        target?.focus();
        target?.scrollIntoView({behavior: 'smooth', block: 'center'});
      }
    }, 100);
  };

  const heroBoxMotion = getBoxMotionProps(theme.boxMotion, 0.04);
  const formBoxMotion = getBoxMotionProps(theme.boxMotion, 0.12);
  const mobileRadius = theme.cardRadius === 'rounded-none' ? 'rounded-none' : 'rounded-2xl';
  const inputRadius = theme.cardRadius === 'rounded-none' ? 'rounded-none' : 'rounded-xl';

  if (isExited) {
    return (
      <div
        style={{fontFamily: theme.bodyFont}}
        className={`relative min-h-screen w-full flex items-center justify-center p-6 ${theme.pageBg}`}
      >
        <div className="fixed inset-0 z-0 overflow-hidden">
          {showPhotoBg ? (
            <img
              src={effectiveBg}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full" style={{background: theme.fallbackGradient}} />
          )}
          <div className={`absolute inset-0 ${theme.scrimClass}`} />
        </div>

        <motion.div
          initial={{opacity: 0, scale: 0.94, y: 16}}
          animate={{opacity: 1, scale: 1, y: 0}}
          transition={{type: 'spring', stiffness: 280, damping: 24}}
          className={`relative z-10 max-w-md w-full p-8 text-center space-y-4 ${theme.popupBg} ${theme.popupBorder} ${mobileRadius} ${theme.cardShadow}`}
        >
          <div
            className={`w-14 h-14 mx-auto flex items-center justify-center ${
              theme.cardRadius === 'rounded-none' ? 'rounded-none' : 'rounded-full'
            } ${theme.accentBg} ${theme.accentText}`}
          >
            <AnimatedCheckIcon className="w-7 h-7" />
          </div>
          <h1
            style={{fontFamily: theme.displayFont}}
            className={`text-2xl font-bold ${theme.textPrimary}`}
          >
            {t.exitedTitle}
          </h1>
          <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
            {t.exitedSubtitle}
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      style={{fontFamily: theme.bodyFont}}
      className={`relative min-h-screen w-full overflow-x-hidden ${theme.pageBg}`}
    >
      <motion.div
        style={{scaleX: smoothProgress, transformOrigin: '0% 50%'}}
        className={`fixed top-0 left-0 right-0 h-1 z-50 ${theme.progressBarColor}`}
      />

      <div className="fixed inset-0 z-0 overflow-hidden">
        {showPhotoBg ? (
          <motion.img
            src={effectiveBg}
            alt={form.propertyTitle || 'Rental property'}
            referrerPolicy="no-referrer"
            onError={() => setBgLoadError(true)}
            style={{scale: bgScale}}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full" style={{background: theme.fallbackGradient}} />
        )}
        <div className={`absolute inset-0 ${theme.scrimClass}`} />
      </div>

      {/* =====================================================================
          MOBILE PHONE UI (< 768px)
         ===================================================================== */}
      <div className="md:hidden relative z-10 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 h-14 px-4 flex items-center justify-between gap-3 bg-black/45 backdrop-blur-md border-b border-white/15">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center text-white shrink-0">
              <Home className="w-4 h-4" />
            </span>
            <span
              style={{fontFamily: theme.displayFont}}
              className="text-sm font-semibold text-white truncate"
            >
              {displayLocation}
            </span>
          </div>

          <motion.button
            type="button"
            whileTap={{scale: 0.94}}
            onClick={handleToggleLanguage}
            aria-label={t.switchLanguageAria}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-white/20 border border-white/25 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'ES' : 'EN'}</span>
          </motion.button>
        </header>

        <div className="px-4 pt-4 pb-3">
          <motion.div
            {...heroBoxMotion}
            className={`${theme.cardBg} ${theme.cardBorder} ${mobileRadius} ${theme.cardShadow} overflow-hidden`}
          >
            {showPhotoBg && (
              <div className="relative h-40 w-full overflow-hidden">
                <img
                  src={effectiveBg}
                  alt={form.propertyTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-white/80">
                      {t.propertySummaryLabel}
                    </div>
                    <div
                      style={{fontFamily: theme.displayFont}}
                      className="text-lg font-bold leading-snug truncate"
                    >
                      {form.propertyTitle}
                    </div>
                  </div>
                  {form.rentPrice && (
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-white/75">{t.monthlyRentLabel}</div>
                      <div
                        style={{fontFamily: theme.displayFont}}
                        className="text-xl font-bold tabular-nums"
                      >
                        {form.rentPrice}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="p-4 space-y-2.5">
              {!showPhotoBg && (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className={`text-[11px] font-medium ${theme.textMuted}`}>
                      {t.propertySummaryLabel}
                    </div>
                    <h1
                      style={{fontFamily: theme.displayFont}}
                      className={`text-xl font-bold leading-snug ${theme.textPrimary}`}
                    >
                      {form.propertyTitle}
                    </h1>
                  </div>
                  {form.rentPrice && (
                    <div
                      style={{fontFamily: theme.displayFont}}
                      className={`text-xl font-bold tabular-nums shrink-0 ${theme.textPrimary}`}
                    >
                      {form.rentPrice}
                    </div>
                  )}
                </div>
              )}

              <div className={`flex flex-wrap items-center justify-between gap-2 text-xs ${theme.textSecondary}`}>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span>{form.shortAddress}</span>
                </span>
                {form.subadminName && (
                  <span className={theme.textMuted}>
                    {t.representativeLabel}: {form.subadminName}
                  </span>
                )}
              </div>

              <div className={`pt-2 border-t ${theme.dividerColor} text-xs font-medium ${theme.textMuted}`}>
                <LiveAnimatedText phrases={t.livePhrases} mode={theme.liveTextMode} />
              </div>

              {form.listingLink && (
                <a
                  href={form.listingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-1 inline-flex items-center justify-center gap-1.5 w-full py-2.5 min-h-[42px] text-xs font-semibold border ${inputRadius} ${theme.optionIdleBorder} ${theme.textPrimary}`}
                >
                  <span>{t.viewListingLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </motion.div>
        </div>

        <div className="px-4 pb-10 flex-1">
          <motion.form
            {...formBoxMotion}
            onSubmit={handleSubmit}
            noValidate
            className={`${theme.cardBg} ${theme.cardBorder} ${mobileRadius} ${theme.cardShadow} p-5 space-y-6`}
          >
            <div className={`pb-4 border-b ${theme.dividerColor}`}>
              <h2
                style={{fontFamily: theme.displayFont, textWrap: 'balance'}}
                className={`text-lg font-bold ${theme.textPrimary}`}
              >
                {t.formHeading}
              </h2>
              <p className={`mt-1 text-xs leading-relaxed ${theme.textSecondary}`}>
                {t.requiredNote}
              </p>
            </div>

            <ScrollSlideSection direction={theme.scrollDirection} delay={0.03}>
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="m-client-name"
                    className={`flex items-center gap-2 text-sm font-semibold mb-1.5 ${theme.textPrimary}`}
                  >
                    <User className="w-4 h-4 opacity-70" />
                    <span>{t.nameLabel}</span>
                    <span className="text-red-500" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={mobileNameInputRef}
                    id="m-client-name"
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => {
                      setClientName(e.target.value);
                      if (errors.name) setErrors((prev) => ({...prev, name: undefined}));
                    }}
                    placeholder={t.namePlaceholder}
                    className={`w-full px-4 py-3 min-h-[48px] text-base border outline-none transition-all focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputText} ${errors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : `${theme.inputBorder} ${theme.inputFocusBorder}`}`}
                  />
                  {errors.name && (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-red-500">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="m-client-phone"
                    className={`flex items-center gap-2 text-sm font-semibold mb-1.5 ${theme.textPrimary}`}
                  >
                    <Phone className="w-4 h-4 opacity-70" />
                    <span>{t.phoneLabel}</span>
                    <span className="text-red-500" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={mobilePhoneInputRef}
                    id="m-client-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    value={clientPhone}
                    onChange={(e) => {
                      setClientPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({...prev, phone: undefined}));
                    }}
                    placeholder={t.phonePlaceholder}
                    className={`w-full px-4 py-3 min-h-[48px] text-base tabular-nums border outline-none transition-all focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputText} ${errors.phone ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : `${theme.inputBorder} ${theme.inputFocusBorder}`}`}
                  />
                  {errors.phone && (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-red-500">
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>
            </ScrollSlideSection>

            <ScrollSlideSection direction={theme.scrollDirection} delay={0.06}>
              <div>
                <label className={`flex items-center gap-2 text-sm font-semibold mb-2.5 ${theme.textPrimary}`}>
                  <Users className="w-4 h-4 opacity-70" />
                  <span>{t.occupantsLabel}</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                  {t.occupantsOptions.map((option) => {
                    const isSelected = !customOccupants.trim() && occupants === option;
                    return (
                      <AnimatedClickOption
                        key={option}
                        selected={isSelected}
                        clickEffect={theme.clickEffect}
                        onClick={() => {
                          setOccupants(option);
                          setCustomOccupants('');
                        }}
                        className={`px-3 py-3 min-h-[46px] text-sm font-semibold border text-center cursor-pointer ${inputRadius} ${
                          isSelected
                            ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                            : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                        }`}
                      >
                        {option}
                      </AnimatedClickOption>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={customOccupants}
                  onChange={(e) => setCustomOccupants(e.target.value)}
                  placeholder={t.occupantsCustomPlaceholder}
                  className={`w-full px-4 py-2.5 min-h-[46px] text-base border outline-none transition-all focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputBorder} ${theme.inputFocusBorder} ${theme.inputText}`}
                />
              </div>
            </ScrollSlideSection>

            <ScrollSlideSection direction={theme.scrollDirection} delay={0.09}>
              <div className="space-y-5">
                <div>
                  <label className={`flex items-center gap-2 text-sm font-semibold mb-2.5 ${theme.textPrimary}`}>
                    <PawPrint className="w-4 h-4 opacity-70" />
                    <span>{t.petsLabel}</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <AnimatedClickOption
                      selected={hasPets === 'no'}
                      clickEffect={theme.clickEffect}
                      onClick={() => setHasPets('no')}
                      className={`px-3 py-3 min-h-[46px] text-sm font-semibold border text-center cursor-pointer ${inputRadius} ${
                        hasPets === 'no'
                          ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                          : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                      }`}
                    >
                      {t.petsNo}
                    </AnimatedClickOption>
                    <AnimatedClickOption
                      selected={hasPets === 'yes'}
                      clickEffect={theme.clickEffect}
                      onClick={() => setHasPets('yes')}
                      className={`px-3 py-3 min-h-[46px] text-sm font-semibold border text-center cursor-pointer ${inputRadius} ${
                        hasPets === 'yes'
                          ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                          : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                      }`}
                    >
                      {t.petsYes}
                    </AnimatedClickOption>
                  </div>

                  <AnimatePresence>
                    {hasPets === 'yes' && (
                      <motion.div
                        initial={{opacity: 0, height: 0, marginTop: 0}}
                        animate={{opacity: 1, height: 'auto', marginTop: 10}}
                        exit={{opacity: 0, height: 0, marginTop: 0}}
                        transition={{duration: 0.24}}
                        className="overflow-hidden"
                      >
                        <input
                          type="text"
                          value={petDetails}
                          onChange={(e) => setPetDetails(e.target.value)}
                          placeholder={t.petDetailsPlaceholder}
                          className={`w-full px-4 py-2.5 min-h-[46px] text-base border outline-none transition-all focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputBorder} ${theme.inputFocusBorder} ${theme.inputText}`}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div>
                  <label
                    htmlFor="m-move-in-date"
                    className={`flex items-center gap-2 text-sm font-semibold mb-1.5 ${theme.textPrimary}`}
                  >
                    <Calendar className="w-4 h-4 opacity-70" />
                    <span>{t.moveInDateLabel}</span>
                  </label>
                  <input
                    id="m-move-in-date"
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className={`w-full px-4 py-3 min-h-[48px] text-base tabular-nums border outline-none transition-all focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputBorder} ${theme.inputFocusBorder} ${theme.inputText}`}
                  />
                </div>
              </div>
            </ScrollSlideSection>

            {/* Mobile Intent Section: Request Full Property Details FIRST (default), then Schedule Viewing Only */}
            <ScrollSlideSection direction={theme.scrollDirection} delay={0.12}>
              <div>
                <label className={`block text-sm font-semibold mb-2.5 ${theme.textPrimary}`}>
                  {t.intentLabel}
                </label>
                <div className="space-y-2.5">
                  <AnimatedClickOption
                    selected={inquiryIntent === 'full_details'}
                    clickEffect={theme.clickEffect}
                    onClick={() => setInquiryIntent('full_details')}
                    className={`w-full p-4 text-left border cursor-pointer ${inputRadius} ${
                      inquiryIntent === 'full_details'
                        ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                        : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 font-semibold text-sm">
                          <FileText className="w-4 h-4 shrink-0" />
                          <span>{t.intentFullDetailsTitle}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed opacity-80">
                          {t.intentFullDetailsDesc}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          inquiryIntent === 'full_details'
                            ? `${theme.accentBg} ${theme.accentText} border-transparent`
                            : theme.inputBorder
                        }`}
                      >
                        {inquiryIntent === 'full_details' && <Check className="w-3 h-3" />}
                      </span>
                    </div>
                  </AnimatedClickOption>

                  <AnimatedClickOption
                    selected={inquiryIntent === 'tour_only'}
                    clickEffect={theme.clickEffect}
                    onClick={() => setInquiryIntent('tour_only')}
                    className={`w-full p-4 text-left border cursor-pointer ${inputRadius} ${
                      inquiryIntent === 'tour_only'
                        ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                        : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 font-semibold text-sm">
                          <Eye className="w-4 h-4 shrink-0" />
                          <span>{t.intentTourOnlyTitle}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed opacity-80">
                          {t.intentTourOnlyDesc}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          inquiryIntent === 'tour_only'
                            ? `${theme.accentBg} ${theme.accentText} border-transparent`
                            : theme.inputBorder
                        }`}
                      >
                        {inquiryIntent === 'tour_only' && <Check className="w-3 h-3" />}
                      </span>
                    </div>
                  </AnimatedClickOption>
                </div>
              </div>
            </ScrollSlideSection>

            {errors.general && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-medium"
              >
                {errors.general}
              </div>
            )}

            <AnimatedSubmitButton
              effect={theme.buttonEffect}
              disabled={isSubmitting}
              className={`group w-full py-4 px-5 min-h-[54px] text-base font-semibold transition-all ${inputRadius} ${theme.accentBg} ${theme.accentText} ${theme.accentHoverBg}`}
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? t.submittingButton : t.submitButton}</span>
            </AnimatedSubmitButton>
          </motion.form>
        </div>
      </div>

      {/* =====================================================================
          DESKTOP / TABLET UI (>= 768px)
         ===================================================================== */}
      <div className="hidden md:block relative z-10">
        <header className="max-w-5xl mx-auto px-6 pt-6 pb-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 backdrop-blur-md border border-white/25 text-white shrink-0">
              <Home className="w-4 h-4" />
            </span>
            <span
              style={{fontFamily: theme.displayFont}}
              className="text-lg font-semibold text-white tracking-tight truncate"
            >
              {displayLocation}
            </span>
          </div>

          <motion.button
            type="button"
            whileHover={{scale: 1.02}}
            whileTap={{scale: 0.96}}
            onClick={handleToggleLanguage}
            aria-label={t.switchLanguageAria}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>{lang === 'en' ? 'English · ES' : 'Español · EN'}</span>
          </motion.button>
        </header>

        <main className="max-w-5xl mx-auto px-6 pt-4 pb-16">
          <motion.section
            {...heroBoxMotion}
            className={`${theme.cardBg} ${theme.cardBorder} ${theme.cardRadius} ${theme.cardShadow} p-8 mb-6`}
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 min-w-0">
                <div className={`flex flex-wrap items-center gap-2 text-xs font-medium ${theme.textMuted}`}>
                  <span>{t.propertySummaryLabel}</span>
                  {form.subadminName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.representativeLabel}: {form.subadminName}
                      </span>
                    </>
                  )}
                </div>

                <motion.h1
                  key={`${form.propertyTitle}-${lang}`}
                  initial={{opacity: 0, y: 12}}
                  animate={{opacity: 1, y: 0}}
                  transition={{duration: 0.48, ease: [0.22, 1, 0.36, 1]}}
                  style={{fontFamily: theme.displayFont, textWrap: 'balance'}}
                  className={`text-4xl font-bold tracking-tight leading-tight ${theme.textPrimary}`}
                >
                  {form.propertyTitle || 'Residential Rental Property'}
                </motion.h1>

                <div className={`flex items-center gap-2 text-sm font-medium ${theme.textSecondary}`}>
                  <MapPin className="w-4 h-4 shrink-0 opacity-75" />
                  <span>{form.shortAddress}</span>
                </div>

                <div className={`pt-2 border-t ${theme.dividerColor} text-sm font-medium ${theme.textMuted}`}>
                  <LiveAnimatedText phrases={t.livePhrases} mode={theme.liveTextMode} />
                </div>
              </div>

              <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
                {form.rentPrice && (
                  <div className="lg:text-right">
                    <div className={`text-xs ${theme.textMuted}`}>{t.monthlyRentLabel}</div>
                    <div
                      style={{fontFamily: theme.displayFont}}
                      className={`text-3xl font-bold tabular-nums ${theme.textPrimary}`}
                    >
                      {form.rentPrice}
                    </div>
                  </div>
                )}

                {form.listingLink && (
                  <motion.a
                    whileHover={{y: -1}}
                    whileTap={{scale: 0.97}}
                    href={form.listingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold ${inputRadius} border ${theme.optionIdleBorder} ${theme.textPrimary} hover:opacity-85 transition-opacity whitespace-nowrap shrink-0`}
                  >
                    <span>{t.viewListingLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </motion.a>
                )}
              </div>
            </div>
          </motion.section>

          <motion.section
            {...formBoxMotion}
            className={`${theme.cardBg} ${theme.cardBorder} ${theme.cardRadius} ${theme.cardShadow} p-10`}
          >
            <div className={`pb-6 mb-8 border-b ${theme.dividerColor}`}>
              <h2
                style={{fontFamily: theme.displayFont, textWrap: 'balance'}}
                className={`text-2xl font-bold tracking-tight ${theme.textPrimary}`}
              >
                {t.formHeading}
              </h2>
              <p className={`mt-2 text-base leading-relaxed max-w-2xl ${theme.textSecondary}`}>
                {t.formSubheading}
              </p>
              <p className={`mt-2 text-xs font-medium ${theme.textMuted}`}>
                {t.requiredNote}
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-8">
              <ScrollSlideSection direction={theme.scrollDirection} delay={0.04}>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="client-name"
                      className={`flex items-center gap-2 text-sm font-semibold mb-2 ${theme.textPrimary}`}
                    >
                      <User className="w-4 h-4 opacity-70" />
                      <span>{t.nameLabel}</span>
                      <span className="text-red-500" aria-hidden="true">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id="client-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => {
                        setClientName(e.target.value);
                        if (errors.name) setErrors((prev) => ({...prev, name: undefined}));
                      }}
                      placeholder={t.namePlaceholder}
                      className={`w-full px-4 py-3 min-h-[46px] text-sm border outline-none transition-all focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputText} ${errors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : `${theme.inputBorder} ${theme.inputFocusBorder}`}`}
                    />
                    {errors.name && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-500">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="client-phone"
                      className={`flex items-center gap-2 text-sm font-semibold mb-2 ${theme.textPrimary}`}
                    >
                      <Phone className="w-4 h-4 opacity-70" />
                      <span>{t.phoneLabel}</span>
                      <span className="text-red-500" aria-hidden="true">*</span>
                    </label>
                    <input
                      ref={phoneInputRef}
                      id="client-phone"
                      type="tel"
                      required
                      value={clientPhone}
                      onChange={(e) => {
                        setClientPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({...prev, phone: undefined}));
                      }}
                      placeholder={t.phonePlaceholder}
                      className={`w-full px-4 py-3 min-h-[46px] text-sm border outline-none transition-all tabular-nums focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputText} ${errors.phone ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : `${theme.inputBorder} ${theme.inputFocusBorder}`}`}
                    />
                    {errors.phone && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-500">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>
              </ScrollSlideSection>

              <ScrollSlideSection direction={theme.scrollDirection} delay={0.08}>
                <div>
                  <label className={`flex items-center gap-2 text-sm font-semibold mb-3 ${theme.textPrimary}`}>
                    <Users className="w-4 h-4 opacity-70" />
                    <span>{t.occupantsLabel}</span>
                  </label>

                  <div className="grid grid-cols-4 gap-3 mb-3">
                    {t.occupantsOptions.map((option) => {
                      const isSelected = !customOccupants.trim() && occupants === option;
                      return (
                        <AnimatedClickOption
                          key={option}
                          selected={isSelected}
                          clickEffect={theme.clickEffect}
                          onClick={() => {
                            setOccupants(option);
                            setCustomOccupants('');
                          }}
                          className={`px-4 py-3 min-h-[44px] text-sm font-medium border text-center cursor-pointer ${inputRadius} ${
                            isSelected
                              ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                              : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                          }`}
                        >
                          <span className="whitespace-nowrap">{option}</span>
                        </AnimatedClickOption>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={customOccupants}
                    onChange={(e) => setCustomOccupants(e.target.value)}
                    placeholder={t.occupantsCustomPlaceholder}
                    className={`w-full max-w-xs px-4 py-2.5 min-h-[42px] text-sm border outline-none transition-all focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputBorder} ${theme.inputFocusBorder} ${theme.inputText}`}
                  />
                </div>
              </ScrollSlideSection>

              <ScrollSlideSection direction={theme.scrollDirection} delay={0.12}>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className={`flex items-center gap-2 text-sm font-semibold mb-3 ${theme.textPrimary}`}>
                      <PawPrint className="w-4 h-4 opacity-70" />
                      <span>{t.petsLabel}</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <AnimatedClickOption
                        selected={hasPets === 'no'}
                        clickEffect={theme.clickEffect}
                        onClick={() => setHasPets('no')}
                        className={`px-4 py-3 min-h-[44px] text-sm font-medium border cursor-pointer ${inputRadius} ${
                          hasPets === 'no'
                            ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                            : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                        }`}
                      >
                        <span>{t.petsNo}</span>
                      </AnimatedClickOption>
                      <AnimatedClickOption
                        selected={hasPets === 'yes'}
                        clickEffect={theme.clickEffect}
                        onClick={() => setHasPets('yes')}
                        className={`px-4 py-3 min-h-[44px] text-sm font-medium border cursor-pointer ${inputRadius} ${
                          hasPets === 'yes'
                            ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                            : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                        }`}
                      >
                        <span>{t.petsYes}</span>
                      </AnimatedClickOption>
                    </div>

                    <AnimatePresence>
                      {hasPets === 'yes' && (
                        <motion.div
                          initial={{opacity: 0, height: 0, marginTop: 0}}
                          animate={{opacity: 1, height: 'auto', marginTop: 12}}
                          exit={{opacity: 0, height: 0, marginTop: 0}}
                          transition={{duration: 0.24}}
                          className="overflow-hidden"
                        >
                          <input
                            type="text"
                            value={petDetails}
                            onChange={(e) => setPetDetails(e.target.value)}
                            placeholder={t.petDetailsPlaceholder}
                            className={`w-full px-4 py-2.5 min-h-[42px] text-sm border outline-none transition-all focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputBorder} ${theme.inputFocusBorder} ${theme.inputText}`}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div>
                    <label
                      htmlFor="move-in-date"
                      className={`flex items-center gap-2 text-sm font-semibold mb-3 ${theme.textPrimary}`}
                    >
                      <Calendar className="w-4 h-4 opacity-70" />
                      <span>{t.moveInDateLabel}</span>
                    </label>
                    <input
                      id="move-in-date"
                      type="date"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      className={`w-full px-4 py-3 min-h-[46px] text-sm border outline-none transition-all tabular-nums focus:ring-2 ${inputRadius} ${theme.inputBg} ${theme.inputBorder} ${theme.inputFocusBorder} ${theme.inputText}`}
                    />
                    <p className={`mt-1.5 text-xs ${theme.textMuted}`}>{t.moveInDateHint}</p>
                  </div>
                </div>
              </ScrollSlideSection>

              {/* Desktop Intent Section: Request Full Property Details FIRST (default), then Schedule Viewing Only */}
              <ScrollSlideSection direction={theme.scrollDirection} delay={0.16}>
                <div>
                  <label className={`block text-sm font-semibold mb-3 ${theme.textPrimary}`}>
                    {t.intentLabel}
                  </label>

                  <div className="grid grid-cols-2 gap-4">
                    <AnimatedClickOption
                      selected={inquiryIntent === 'full_details'}
                      clickEffect={theme.clickEffect}
                      onClick={() => setInquiryIntent('full_details')}
                      className={`p-5 text-left border cursor-pointer ${inputRadius} ${
                        inquiryIntent === 'full_details'
                          ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                          : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 font-semibold text-base">
                            <FileText className="w-4 h-4 shrink-0" />
                            <span>{t.intentFullDetailsTitle}</span>
                          </div>
                          <p className="text-sm leading-relaxed opacity-80">
                            {t.intentFullDetailsDesc}
                          </p>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                            inquiryIntent === 'full_details'
                              ? `${theme.accentBg} ${theme.accentText} border-transparent`
                              : theme.inputBorder
                          }`}
                        >
                          {inquiryIntent === 'full_details' && <Check className="w-3 h-3" />}
                        </span>
                      </div>
                    </AnimatedClickOption>

                    <AnimatedClickOption
                      selected={inquiryIntent === 'tour_only'}
                      clickEffect={theme.clickEffect}
                      onClick={() => setInquiryIntent('tour_only')}
                      className={`p-5 text-left border cursor-pointer ${inputRadius} ${
                        inquiryIntent === 'tour_only'
                          ? `${theme.optionActiveBg} ${theme.optionActiveBorder} ${theme.optionActiveText}`
                          : `${theme.optionIdleBg} ${theme.optionIdleBorder} ${theme.textPrimary}`
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 font-semibold text-base">
                            <Eye className="w-4 h-4 shrink-0" />
                            <span>{t.intentTourOnlyTitle}</span>
                          </div>
                          <p className="text-sm leading-relaxed opacity-80">
                            {t.intentTourOnlyDesc}
                          </p>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                            inquiryIntent === 'tour_only'
                              ? `${theme.accentBg} ${theme.accentText} border-transparent`
                              : theme.inputBorder
                          }`}
                        >
                          {inquiryIntent === 'tour_only' && <Check className="w-3 h-3" />}
                        </span>
                      </div>
                    </AnimatedClickOption>
                  </div>
                </div>
              </ScrollSlideSection>

              {errors.general && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-sm font-medium"
                >
                  {errors.general}
                </div>
              )}

              <div className="pt-2">
                <AnimatedSubmitButton
                  effect={theme.buttonEffect}
                  disabled={isSubmitting}
                  className={`group w-full py-4 px-6 min-h-[54px] text-base font-semibold transition-all ${inputRadius} ${theme.accentBg} ${theme.accentText} ${theme.accentHoverBg}`}
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSubmitting ? t.submittingButton : t.submitButton}</span>
                </AnimatedSubmitButton>
              </div>
            </form>
          </motion.section>
        </main>
      </div>

      {/* =====================================================================
          DUPLICATE PHONE / NAME WARNING POPUP
         ===================================================================== */}
      <AnimatePresence>
        {duplicateAlert && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.2}}
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4 bg-black/65 backdrop-blur-md"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="duplicate-alert-title"
          >
            <motion.div
              initial={{opacity: 0, y: 40, scale: 0.94}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 24, scale: 0.95}}
              transition={{type: 'spring', stiffness: 300, damping: 24}}
              className={`relative w-full md:max-w-md p-6 sm:p-7 ${theme.popupBg} ${theme.popupBorder} ${
                theme.cardRadius === 'rounded-none'
                  ? 'rounded-none'
                  : 'rounded-t-3xl md:rounded-2xl'
              } ${theme.cardShadow}`}
            >
              <div className="md:hidden w-10 h-1 rounded-full bg-current opacity-20 mx-auto mb-5" />

              <div className="flex items-center gap-3 mb-3">
                <span className="w-11 h-11 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-6 h-6" />
                </span>
                <h3
                  id="duplicate-alert-title"
                  style={{fontFamily: theme.displayFont}}
                  className={`text-xl font-bold ${theme.textPrimary}`}
                >
                  {t.duplicateTitle}
                </h3>
              </div>

              <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
                {duplicateAlert === 'phone'
                  ? t.duplicatePhoneMessage
                  : duplicateAlert === 'name'
                    ? t.duplicateNameMessage
                    : t.duplicateBothMessage}
              </p>

              <div className="mt-6">
                <motion.button
                  type="button"
                  whileTap={{scale: 0.97}}
                  onClick={handleCloseDuplicateAlert}
                  className={`w-full py-3.5 px-4 min-h-[48px] text-sm font-semibold cursor-pointer ${inputRadius} ${theme.accentBg} ${theme.accentText} ${theme.accentHoverBg}`}
                >
                  {t.duplicateActionButton}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          SUBMIT CONFIRMATION POPUP (Exit + Another One)
         ===================================================================== */}
      <AnimatePresence>
        {confirmedSubmission && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.24}}
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4 bg-black/65 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="submission-confirmation-title"
          >
            <motion.div
              initial={{opacity: 0, y: 48, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 36, scale: 0.97}}
              transition={{type: 'spring', stiffness: 280, damping: 26}}
              className={`relative w-full md:max-w-lg p-6 sm:p-8 ${theme.popupBg} ${theme.popupBorder} ${
                theme.cardRadius === 'rounded-none'
                  ? 'rounded-none'
                  : 'rounded-t-3xl md:rounded-2xl'
              } ${theme.cardShadow}`}
            >
              <div className="md:hidden w-10 h-1 rounded-full bg-current opacity-20 mx-auto mb-5" />

              <motion.button
                type="button"
                whileTap={{scale: 0.9}}
                onClick={() => setConfirmedSubmission(null)}
                aria-label="Close"
                className={`absolute top-4 right-4 p-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${theme.textMuted} hover:opacity-80`}
              >
                <X className="w-5 h-5" />
              </motion.button>

              <div className="flex items-center gap-3.5 mb-4">
                <motion.div
                  initial={{scale: 0.5, opacity: 0}}
                  animate={{scale: 1, opacity: 1}}
                  transition={{type: 'spring', stiffness: 320, damping: 22, delay: 0.05}}
                  className={`w-12 h-12 flex items-center justify-center shrink-0 ${
                    theme.cardRadius === 'rounded-none' ? 'rounded-none' : 'rounded-full'
                  } ${theme.accentBg} ${theme.accentText}`}
                >
                  <AnimatedCheckIcon className="w-6 h-6" />
                </motion.div>
                <div className={`text-xs font-semibold tracking-wide ${theme.textMuted}`}>
                  {t.popupBadge} · {confirmedSubmission.formattedDate}
                </div>
              </div>

              <h3
                id="submission-confirmation-title"
                style={{fontFamily: theme.displayFont, textWrap: 'balance'}}
                className={`text-2xl font-bold ${theme.textPrimary}`}
              >
                {t.popupTitle}
              </h3>
              <p className={`mt-2 text-sm leading-relaxed ${theme.textSecondary}`}>
                {t.popupSubtitle}
              </p>

              <motion.div
                initial={{opacity: 0, y: 10}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.35, delay: 0.12}}
                className={`mt-6 pt-5 border-t ${theme.dividerColor} space-y-2.5 text-sm`}
              >
                <div className="flex justify-between gap-4">
                  <span className={theme.textMuted}>{t.popupSummaryName}</span>
                  <span className={`font-semibold text-right ${theme.textPrimary}`}>
                    {confirmedSubmission.clientName}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className={theme.textMuted}>{t.popupSummaryPhone}</span>
                  <span className={`font-semibold tabular-nums text-right ${theme.textPrimary}`}>
                    {confirmedSubmission.clientPhone}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className={theme.textMuted}>{t.popupSummaryProperty}</span>
                  <span className={`font-semibold text-right ${theme.textPrimary}`}>
                    {confirmedSubmission.propertyTitle}
                  </span>
                </div>
                {confirmedSubmission.shortAddress && (
                  <div className="flex justify-between gap-4">
                    <span className={theme.textMuted}>
                      {lang === 'es' ? 'Ubicación' : 'Location'}
                    </span>
                    <span className={`font-semibold text-right ${theme.textPrimary}`}>
                      {confirmedSubmission.shortAddress}
                    </span>
                  </div>
                )}
                {confirmedSubmission.moveInDate && (
                  <div className="flex justify-between gap-4">
                    <span className={theme.textMuted}>{t.popupSummaryMoveIn}</span>
                    <span className={`font-semibold tabular-nums text-right ${theme.textPrimary}`}>
                      {confirmedSubmission.moveInDate}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className={theme.textMuted}>{t.popupSummaryIntent}</span>
                  <span className={`font-semibold text-right ${theme.textPrimary}`}>
                    {confirmedSubmission.inquiryIntent === 'tour_only'
                      ? t.intentTourOnlyTitle
                      : t.intentFullDetailsTitle}
                  </span>
                </div>
              </motion.div>

              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <motion.button
                  type="button"
                  whileTap={{scale: 0.97}}
                  onClick={handleExitForm}
                  className={`flex-1 py-3.5 px-4 min-h-[48px] text-sm font-semibold cursor-pointer ${inputRadius} ${theme.accentBg} ${theme.accentText} ${theme.accentHoverBg}`}
                >
                  {t.popupExitButton}
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{scale: 0.97}}
                  onClick={resetForm}
                  className={`flex-1 py-3.5 px-4 min-h-[48px] text-sm font-semibold border cursor-pointer ${inputRadius} ${theme.optionIdleBorder} ${theme.textPrimary}`}
                >
                  {t.popupSubmitAnother}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
