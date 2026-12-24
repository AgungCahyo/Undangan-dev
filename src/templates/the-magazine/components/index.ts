import type { TemplateComponentOverrides } from "@/src/templates/types";
import { MagazineOpening } from "./MagazineOpening";
import {
  MagazineCountdown,
  MagazineCouple,
  MagazineEvents,
  MagazineImageBreak,
  MagazineQuote,
} from "./MagazineSectionsA";
import {
  MagazineClosing,
  MagazineDigitalGift,
  MagazineGallery,
  MagazineRSVP,
  MagazineStory,
  MagazineWishes,
} from "./MagazineSectionsB";
import {
  MagazineFloatingBar,
  MagazineFooter,
  MagazineMusicWidget,
} from "./MagazineChrome";

export const theMagazineComponents: TemplateComponentOverrides = {
  opening: MagazineOpening,
  couple: MagazineCouple,
  quote: MagazineQuote,
  events: MagazineEvents,
  countdown: MagazineCountdown,
  imageBreak: MagazineImageBreak,
  story: MagazineStory,
  gallery: MagazineGallery,
  rsvp: MagazineRSVP,
  wishes: MagazineWishes,
  digitalGift: MagazineDigitalGift,
  closing: MagazineClosing,
  footer: MagazineFooter,
  musicWidget: MagazineMusicWidget,
  floatingBar: MagazineFloatingBar,
};
