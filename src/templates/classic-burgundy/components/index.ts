import type { TemplateComponentOverrides } from "@/src/templates/types";
import { BurgundyOpening } from "./BurgundyOpening";
import {
  BurgundyCountdown,
  BurgundyCouple,
  BurgundyEventDetails,
  BurgundyGallery,
  BurgundyImageBreak,
  BurgundyQuote,
} from "./BurgundySectionsA";
import {
  BurgundyClosing,
  BurgundyDigitalGift,
  BurgundyRSVP,
  BurgundyStory,
  BurgundyWishes,
} from "./BurgundySectionsB";
import {
  BurgundyFloatingBar,
  BurgundyFooter,
  BurgundyMusicWidget,
} from "./BurgundyChrome";

export const classicBurgundyComponents: TemplateComponentOverrides = {
  opening: BurgundyOpening,
  couple: BurgundyCouple,
  quote: BurgundyQuote,
  events: BurgundyEventDetails,
  countdown: BurgundyCountdown,
  imageBreak: BurgundyImageBreak,
  story: BurgundyStory,
  gallery: BurgundyGallery,
  rsvp: BurgundyRSVP,
  wishes: BurgundyWishes,
  digitalGift: BurgundyDigitalGift,
  closing: BurgundyClosing,
  footer: BurgundyFooter,
  musicWidget: BurgundyMusicWidget,
  floatingBar: BurgundyFloatingBar,
};
