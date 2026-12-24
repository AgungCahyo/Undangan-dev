import type { TemplateComponentOverrides } from "../../types";
import {
  RivieraFloatingBar,
  RivieraFooter,
  RivieraMusicWidget,
} from "./RivieraChrome";
import { RivieraOpening } from "./RivieraOpening";
import {
  RivieraCountdown,
  RivieraCouple,
  RivieraEvents,
  RivieraImageBreak,
  RivieraQuote,
} from "./RivieraSectionsA";
import {
  RivieraClosing,
  RivieraDigitalGift,
  RivieraGallery,
  RivieraRSVP,
  RivieraStory,
  RivieraWishes,
} from "./RivieraSectionsB";

export const theRivieraComponents: TemplateComponentOverrides = {
  opening: RivieraOpening,
  couple: RivieraCouple,
  quote: RivieraQuote,
  events: RivieraEvents,
  countdown: RivieraCountdown,
  imageBreak: RivieraImageBreak,
  story: RivieraStory,
  gallery: RivieraGallery,
  rsvp: RivieraRSVP,
  wishes: RivieraWishes,
  digitalGift: RivieraDigitalGift,
  closing: RivieraClosing,
  footer: RivieraFooter,
  musicWidget: RivieraMusicWidget,
  floatingBar: RivieraFloatingBar,
};
