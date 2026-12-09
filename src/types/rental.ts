export type ThemeId =
  | 'nordic-daylight'
  | 'obsidian-penthouse'
  | 'mediterranean-villa'
  | 'coastal-glass'
  | 'bauhaus-grid'
  | 'botanical-conservatory'
  | 'midnight-loft'
  | 'minimalist-gallery'
  | 'sunset-terrace'
  | 'urban-metro';

export type Language = 'en' | 'es';

export type InquiryIntent = 'tour_only' | 'full_details';

export type FormUrlPrefix = 'f' | 'r' | 'p';

export interface RentalFormConfig {
  id: string;
  slug: string;
  urlPrefix?: FormUrlPrefix;
  workspaceId?: string;
  fullAddress: string;
  shortAddress: string;
  listingLink: string;
  subadminName: string;
  rentPrice: string;
  beds: string;
  baths: string;
  rentalType: string;
  propertyTitle: string;
  themeId: ThemeId;
  backgroundImage: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RentalSubmission {
  id: string;
  formId: string;
  formSlug: string;
  workspaceId?: string;
  submittedAt: string;
  dateKey: string; // YYYY-MM-DD
  formattedDate: string; // DD/MM/YYYY e.g. 07/12/2026
  clientName: string;
  clientPhone: string;
  occupants: string;
  hasPets: 'yes' | 'no';
  petDetails: string;
  moveInDate: string;
  inquiryIntent: InquiryIntent;
  preferredLanguage: Language;
  subadminName: string;
  shortAddress: string;
  rentPrice: string;
  propertyTitle: string;
  fullAddress: string;
  listingLink: string;
  phoneLockId?: string;
  nameLockId?: string;
}

export interface AdminSettings {
  defaultUrlPrefix: FormUrlPrefix;
}

export interface CopyAdminWorkspace {
  id: string;
  ownerName: string;
  ownerEmail?: string;
  slug: string;
  forms: RentalFormConfig[];
  submissions: RentalSubmission[];
  settings: AdminSettings;
  createdAt: string;
  updatedAt: string;
}

export interface CopyAdminSummary {
  id: string;
  ownerName: string;
  ownerEmail?: string;
  slug: string;
  formsCount: number;
  submissionsCount: number;
  defaultUrlPrefix: FormUrlPrefix;
  createdAt: string;
  updatedAt: string;
}

export interface DailyActivityPoint {
  dateKey: string;
  label: string;
  mainCount: number;
  copyCount: number;
}

export interface MainOverviewStats {
  mainSubmissionsCount: number;
  mainFormsCount: number;
  copyAdminsCount: number;
  copyAdminsFormsCount: number;
  copyAdminsSubmissionsCount: number;
  copyAdmins: CopyAdminSummary[];
  dailyActivity: DailyActivityPoint[];
}

export interface AdminWorkspaceInfo {
  role: 'main' | 'copy';
  workspaceId: string;
  slug: string;
  ownerName: string;
  ownerEmail?: string;
  defaultUrlPrefix: FormUrlPrefix;
}

export interface StoreData {
  forms: RentalFormConfig[];
  submissions: RentalSubmission[];
}

export interface SavedFormEntry {
  id: string;
  workspaceId: string;
  savedTitle: string;
  folderName: string;
  sourceFormId: string;
  slug: string;
  urlPrefix: FormUrlPrefix;
  fullAddress: string;
  shortAddress: string;
  listingLink: string;
  subadminName: string;
  rentPrice: string;
  beds: string;
  baths: string;
  rentalType: string;
  propertyTitle: string;
  themeId: ThemeId;
  backgroundImage: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackgroundPreset {
  id: string;
  label: string;
  url: string;
}
