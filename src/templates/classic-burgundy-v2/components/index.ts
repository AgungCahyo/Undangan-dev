import type { TemplateComponentOverrides } from "@/src/templates/types";
import { BalaiOpening } from "./BalaiOpening";
import {
  BalaiCountdown,
  BalaiCouple,
  BalaiEventDetails,
  BalaiGallery,
  BalaiImageBreak,
  BalaiQuote,
} from "./BalaiSectionsA";
import {
  BalaiClosing,
  BalaiDigitalGift,
  BalaiRSVP,
  BalaiStory,
  BalaiWishes,
} from "./BalaiSectionsB";
import {
  BalaiFloatingBar,
  BalaiFooter,
  BalaiMusicWidget,
} from "./BalaiChrome";

export const classicBurgundyV2Components: TemplateComponentOverrides = {
  opening: BalaiOpening,
  couple: BalaiCouple,
  quote: BalaiQuote,
  events: BalaiEventDetails,
  countdown: BalaiCountdown,
  imageBreak: BalaiImageBreak,
  story: BalaiStory,
  gallery: BalaiGallery,
  rsvp: BalaiRSVP,
  wishes: BalaiWishes,
  digitalGift: BalaiDigitalGift,
  closing: BalaiClosing,
  footer: BalaiFooter,
  musicWidget: BalaiMusicWidget,
  floatingBar: BalaiFloatingBar,
};
