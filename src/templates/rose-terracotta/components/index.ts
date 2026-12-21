import type { TemplateComponentOverrides } from "@/src/templates/types";
import { RoseOpening } from "./RoseOpening";
import {
  RoseCountdown,
  RoseCouple,
  RoseEventDetails,
  RoseGallery,
  RoseImageBreak,
  RoseQuote,
} from "./RoseSectionsA";
import {
  RoseClosing,
  RoseDigitalGift,
  RoseRSVP,
  RoseStory,
  RoseWishes,
} from "./RoseSectionsB";
import { RoseFloatingBar, RoseFooter, RoseMusicWidget } from "./RoseChrome";

export const roseTerracottaComponents: TemplateComponentOverrides = {
  opening: RoseOpening,
  couple: RoseCouple,
  quote: RoseQuote,
  events: RoseEventDetails,
  countdown: RoseCountdown,
  imageBreak: RoseImageBreak,
  story: RoseStory,
  gallery: RoseGallery,
  rsvp: RoseRSVP,
  wishes: RoseWishes,
  digitalGift: RoseDigitalGift,
  closing: RoseClosing,
  footer: RoseFooter,
  musicWidget: RoseMusicWidget,
  floatingBar: RoseFloatingBar,
};
