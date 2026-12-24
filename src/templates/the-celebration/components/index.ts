import type { TemplateComponentOverrides } from "../../types";
import { CelebrationOpening } from "./CelebrationOpening";
import {
  CelebrationCountdown,
  CelebrationCouple,
  CelebrationEvents,
  CelebrationImageBreak,
  CelebrationQuote,
} from "./CelebrationSectionsA";
import {
  CelebrationClosing,
  CelebrationDigitalGift,
  CelebrationGallery,
  CelebrationRSVP,
  CelebrationStory,
  CelebrationWishes,
} from "./CelebrationSectionsB";
import {
  CelebrationFloatingBar,
  CelebrationFooter,
  CelebrationMusicWidget,
} from "./CelebrationChrome";

export const theCelebrationComponents: TemplateComponentOverrides = {
  opening: CelebrationOpening,
  couple: CelebrationCouple,
  quote: CelebrationQuote,
  events: CelebrationEvents,
  countdown: CelebrationCountdown,
  imageBreak: CelebrationImageBreak,
  story: CelebrationStory,
  gallery: CelebrationGallery,
  rsvp: CelebrationRSVP,
  wishes: CelebrationWishes,
  digitalGift: CelebrationDigitalGift,
  closing: CelebrationClosing,
  footer: CelebrationFooter,
  musicWidget: CelebrationMusicWidget,
  floatingBar: CelebrationFloatingBar,
};
