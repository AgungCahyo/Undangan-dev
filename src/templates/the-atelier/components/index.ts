import type { TemplateComponentOverrides } from "../../types";
import {
  AtelierFloatingBar,
  AtelierFooter,
  AtelierMusicWidget,
} from "./AtelierChrome";
import { AtelierOpening } from "./AtelierOpening";
import {
  AtelierCountdown,
  AtelierCouple,
  AtelierEvents,
  AtelierImageBreak,
  AtelierQuote,
} from "./AtelierSectionsA";
import {
  AtelierClosing,
  AtelierDigitalGift,
  AtelierGallery,
  AtelierRSVP,
  AtelierStory,
  AtelierWishes,
} from "./AtelierSectionsB";

export const theAtelierComponents: TemplateComponentOverrides = {
  opening: AtelierOpening,
  couple: AtelierCouple,
  quote: AtelierQuote,
  events: AtelierEvents,
  countdown: AtelierCountdown,
  imageBreak: AtelierImageBreak,
  story: AtelierStory,
  gallery: AtelierGallery,
  rsvp: AtelierRSVP,
  wishes: AtelierWishes,
  digitalGift: AtelierDigitalGift,
  closing: AtelierClosing,
  footer: AtelierFooter,
  musicWidget: AtelierMusicWidget,
  floatingBar: AtelierFloatingBar,
};
