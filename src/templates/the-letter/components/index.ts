import type { TemplateComponentOverrides } from "../../types";
import {
  LetterFloatingBar,
  LetterFooter,
  LetterMusicWidget,
} from "./LetterChrome";
import { LetterOpening } from "./LetterOpening";
import {
  LetterCountdown,
  LetterCouple,
  LetterEvents,
  LetterImageBreak,
  LetterQuote,
} from "./LetterSectionsA";
import {
  LetterClosing,
  LetterDigitalGift,
  LetterGallery,
  LetterRSVP,
  LetterStory,
  LetterWishes,
} from "./LetterSectionsB";

export const theLetterComponents: TemplateComponentOverrides = {
  opening: LetterOpening,
  couple: LetterCouple,
  quote: LetterQuote,
  events: LetterEvents,
  countdown: LetterCountdown,
  imageBreak: LetterImageBreak,
  story: LetterStory,
  gallery: LetterGallery,
  rsvp: LetterRSVP,
  wishes: LetterWishes,
  digitalGift: LetterDigitalGift,
  closing: LetterClosing,
  footer: LetterFooter,
  musicWidget: LetterMusicWidget,
  floatingBar: LetterFloatingBar,
};
