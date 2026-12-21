import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";
import type {
  CoupleLayoutVariant,
  EventsLayoutVariant,
  FontFamilyToken,
  GalleryLayoutVariant,
  MediaStyleData,
  StoryLayoutVariant,
} from "@/src/modules/invitations/schema";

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

export interface TemplateCoverConfig {
  image: string;
  label: string;
  guestGreetingLabel?: string;
  openHint?: string;
  layoutVariant?: "editorial" | "centered" | "split" | "framed";
  fontFamily?: FontFamilyToken;
  textColor?: string;
  showCornerFrame?: boolean;
  showFlourish?: boolean;
  showMonogram?: boolean;
  mediaStyle?: MediaStyleData;
  overlayColor?: string;
  overlayOpacity?: number;
}

export interface TemplateOpeningPerson {
  name: string;
  displayName?: string;
  monogramInitial?: string;
}

export interface TemplateOpeningProps {
  onEnter: () => void;
  guestName?: string;
  cover?: TemplateCoverConfig;
  bride?: TemplateOpeningPerson;
  groom?: TemplateOpeningPerson;
  displayDate?: string;
  renderMode?: InvitationRenderMode;
  onSelectCover?: () => void;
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

export interface TemplateEventItem {
  id: string;
  title: string;
  dateISO: string;
  dayName: string;
  times: { label: string; value: string }[];
  venue: string;
  address: string;
  mapsUrl: string;
}

export interface TemplateEventsProps {
  sectionLabel?: string;
  layoutVariant?: EventsLayoutVariant;
  items?: TemplateEventItem[];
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
  subtitle?: string;
  layoutVariant?: StoryLayoutVariant;
  backdropImage?: string;
  backdropPosition?: string;
  backdropStyle?: MediaStyleData;
  items?: TemplateStoryItem[];
}

export interface TemplateGallerySectionItem {
  id: string | number;
  src: string;
  alt: string;
  aspect?: "tall" | "square" | "wide" | "portrait" | "landscape";
  mediaStyle?: MediaStyleData;
}

export interface TemplateGalleryProps {
  sectionLabel?: string;
  layoutVariant?: GalleryLayoutVariant;
  items?: TemplateGallerySectionItem[];
}

export interface TemplateRsvpProps {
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
  message?: string;
  signatureHeading?: string;
  eyebrow?: string;
  familyNote?: string;
  monogram?: string;
}

export interface TemplateFooterProps {
  coupleLabel?: string;
  maker?: { name: string; url?: string } | null;
}

export type TemplateMusicWidgetProps = Record<string, never>;

export interface TemplateFloatingBarProps {
  showThemeMenu?: boolean;
  showGameButton?: boolean;
  showPhotoBooth?: boolean;
  showMusicButton?: boolean;
}
