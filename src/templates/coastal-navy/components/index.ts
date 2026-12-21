import type { TemplateComponentOverrides } from "@/src/templates/types";
import { CoastalOpening } from "./CoastalOpening";
import {
  CoastalCountdown,
  CoastalCouple,
  CoastalEventDetails,
  CoastalGallery,
  CoastalImageBreak,
  CoastalQuote,
} from "./CoastalSectionsA";
import {
  CoastalClosing,
  CoastalDigitalGift,
  CoastalRSVP,
  CoastalStory,
  CoastalWishes,
} from "./CoastalSectionsB";
import {
  CoastalFloatingBar,
  CoastalFooter,
  CoastalMusicWidget,
} from "./CoastalChrome";

export const coastalNavyComponents: TemplateComponentOverrides = {
  opening: CoastalOpening,
  couple: CoastalCouple,
  quote: CoastalQuote,
  events: CoastalEventDetails,
  countdown: CoastalCountdown,
  imageBreak: CoastalImageBreak,
  story: CoastalStory,
  gallery: CoastalGallery,
  rsvp: CoastalRSVP,
  wishes: CoastalWishes,
  digitalGift: CoastalDigitalGift,
  closing: CoastalClosing,
  footer: CoastalFooter,
  musicWidget: CoastalMusicWidget,
  floatingBar: CoastalFloatingBar,
};
