import type { TemplateComponentOverrides } from "@/src/templates/types";
import { HeritageOpening } from "./HeritageOpening";
import {
  HeritageCountdown,
  HeritageCouple,
  HeritageEvents,
  HeritageImageBreak,
  HeritageQuote,
} from "./HeritageSectionsA";
import {
  HeritageClosing,
  HeritageDigitalGift,
  HeritageGallery,
  HeritageRSVP,
  HeritageStory,
  HeritageWishes,
} from "./HeritageSectionsB";
import {
  HeritageFloatingBar,
  HeritageFooter,
  HeritageMusicWidget,
} from "./HeritageChrome";

export const theHeritageComponents: TemplateComponentOverrides = {
  opening: HeritageOpening,
  couple: HeritageCouple,
  quote: HeritageQuote,
  events: HeritageEvents,
  countdown: HeritageCountdown,
  imageBreak: HeritageImageBreak,
  story: HeritageStory,
  gallery: HeritageGallery,
  rsvp: HeritageRSVP,
  wishes: HeritageWishes,
  digitalGift: HeritageDigitalGift,
  closing: HeritageClosing,
  footer: HeritageFooter,
  musicWidget: HeritageMusicWidget,
  floatingBar: HeritageFloatingBar,
};
