import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";
import type {
  CoupleLayoutVariant,
  CoverLayoutVariant,
  EventsLayoutVariant,
  FontFamilyToken,
  GalleryLayoutVariant,
  InvitationSectionType,
  MediaStyleData,
  StoryLayoutVariant,
} from "@/src/modules/invitations/schema";

export interface TemplateOpeningPerson {
  name: string;
  displayName?: string;
  monogramInitial?: string;
}

export interface TemplateCoverConfig {
  image: string;
  label: string;
  guestGreetingLabel?: string;
  openHint?: string;
  mediaStyle?: MediaStyleData;
  overlayColor?: string;
  overlayOpacity?: number;
  layoutVariant?: CoverLayoutVariant;
  fontFamily?: FontFamilyToken;
  textColor?: string;
  showCornerFrame?: boolean;
  showFlourish?: boolean;
  showMonogram?: boolean;
}

export interface TemplateOpeningProps {
  onEnter: () => void;
  guestName?: string;
  renderMode?: InvitationRenderMode;
  isSelectedInEditor?: boolean;
  onSelectInEditor?: () => void;
  cover?: TemplateCoverConfig;
  bride?: TemplateOpeningPerson;
  groom?: TemplateOpeningPerson;
  displayDate?: string;
  maker?: { name: string; url?: string } | null;
}

export interface TemplatePersonProfile {
  roleLabel?: string;
  parentLabel?: string;
  name: string;
  fullName?: string;
  shortName?: string;
  displayName?: string;
  monogramInitial?: string;
  parents: string[] | string;
  photo: string;
  instagram?: string;
  socialLinks?: {
    instagram?: string;
  };
  mediaStyle?: MediaStyleData;
}

export interface TemplateCoupleProps {
  sectionLabel?: string;
  layoutVariant?: CoupleLayoutVariant;
  bride?: TemplatePersonProfile;
  groom?: TemplatePersonProfile;
}

export interface TemplateQuoteProps {
  text?: string;
  translation?: string;
  reference?: string;
  dir?: "rtl" | "ltr";
  lang?: string;
  backdropImage?: string;
  backdropPosition?: string;
  backdropStyle?: MediaStyleData;
}

export interface TemplateEventDetailsItem {
  id: string;
  title: string;
  dateISO: string;
  dayName: string;
  times: { label: string; value: string }[];
  venue: string;
  address: string;
  mapsUrl: string;
}

export interface TemplateEventDetailsProps {
  sectionLabel?: string;
  layoutVariant?: EventsLayoutVariant;
  items?: TemplateEventDetailsItem[];
  enableGuestExtraEvents?: boolean;
  calendarHref?: string;
}

export interface TemplateCountdownProps {
  dateISO?: string;
  displayDate?: string;
  timezone?: string;
  pastMessage?: string;
}

export interface TemplateImageBreakProps {
  image?: string;
  caption?: string;
  mediaStyle?: MediaStyleData;
}

export interface TemplateStoryItem {
  id?: string;
  title: string;
  date: string;
  description: string;
}

export interface TemplateStoryProps {
  sectionLabel?: string;
  layoutVariant?: StoryLayoutVariant;
  subtitle?: string;
  backdropImage?: string;
  backdropPosition?: string;
  backdropStyle?: MediaStyleData;
  items?: TemplateStoryItem[];
}

export interface TemplateGallerySectionItem {
  id: string | number;
  src: string;
  alt: string;
  aspect?: "portrait" | "landscape" | "square" | "tall" | "wide";
  mediaStyle?: MediaStyleData;
}

export interface TemplateGalleryProps {
  sectionLabel?: string;
  layoutVariant?: GalleryLayoutVariant;
  items?: TemplateGallerySectionItem[];
}

export interface TemplateRSVPProps {
  guestName?: string;
  sectionLabel?: string;
  subtitle?: string;
  mainEventTitle?: string;
  mainEventDateISO?: string;
  mainEventDayName?: string;
  enableGuestExtraEvents?: boolean;
}

export interface TemplateWishesProps {
  guestName?: string;
  sectionLabel?: string;
}

export interface TemplateDigitalGiftMethod {
  id: string;
  owner: "groom" | "bride";
  type: "bank" | "ewallet";
  label: string;
  accountNumber: string;
  accountHolder: string;
}

export interface TemplateDigitalGiftProps {
  sectionLabel?: string;
  note?: string;
  revealedSubtitle?: string;
  brideLabel?: string;
  groomLabel?: string;
  methods?: TemplateDigitalGiftMethod[];
}

export interface TemplateClosingProps {
  eyebrow?: string;
  message?: string;
  signatureHeading?: string;
  familyNote?: string;
  monogram?: string;
}

export interface TemplateFooterProps {
  coupleLabel?: string;
  maker?: { name: string; url?: string } | null;
}

export type TemplateMusicWidgetProps = Record<string, never>;

export interface TemplateFloatingBarNavSection {
  id: string;
  type: InvitationSectionType | "cover";
  label: string;
  targetId: string;
}

export interface TemplateFloatingBarProps {
  showThemeMenu?: boolean;
  showGameButton?: boolean;
  showPhotoBooth?: boolean;
  showMusicButton?: boolean;
  /** Visible, navigable sections for the FloatingBar navigation drawer. */
  sections?: TemplateFloatingBarNavSection[];
  /** Optional Photo Wall link URL (published route or standalone demo wall). */
  photoWallHref?: string | null;
  /** Whether to show a Photo Wall shortcut inside the navigation drawer. */
  showPhotoWall?: boolean;
  /** Active rendering mode ("editor" | "preview" | "published"). */
  renderMode?: InvitationRenderMode;
}
