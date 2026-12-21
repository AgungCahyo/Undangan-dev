import type { TemplateComponentOverrides } from "@/src/templates/types";
import { MinimalOpening } from "./MinimalOpening";
import {
  MinimalCountdown,
  MinimalCouple,
  MinimalEventDetails,
  MinimalGallery,
  MinimalImageBreak,
  MinimalQuote,
} from "./MinimalSectionsA";
import {
  MinimalClosing,
  MinimalDigitalGift,
  MinimalRSVP,
  MinimalStory,
  MinimalWishes,
} from "./MinimalSectionsB";
import {
  MinimalFloatingBar,
  MinimalFooter,
  MinimalMusicWidget,
} from "./MinimalChrome";

export const minimalIvoryComponents: TemplateComponentOverrides = {
  opening: MinimalOpening,
  couple: MinimalCouple,
  quote: MinimalQuote,
  events: MinimalEventDetails,
  countdown: MinimalCountdown,
  imageBreak: MinimalImageBreak,
  story: MinimalStory,
  gallery: MinimalGallery,
  rsvp: MinimalRSVP,
  wishes: MinimalWishes,
  digitalGift: MinimalDigitalGift,
  closing: MinimalClosing,
  footer: MinimalFooter,
  musicWidget: MinimalMusicWidget,
  floatingBar: MinimalFloatingBar,
};
