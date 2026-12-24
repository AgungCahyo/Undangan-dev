import type { TemplateComponentOverrides } from "@/src/templates/types";
import { GardenOpening } from "./GardenOpening";
import {
  GardenCountdown,
  GardenCouple,
  GardenEvents,
  GardenImageBreak,
  GardenQuote,
} from "./GardenSectionsA";
import {
  GardenClosing,
  GardenDigitalGift,
  GardenGallery,
  GardenRSVP,
  GardenStory,
  GardenWishes,
} from "./GardenSectionsB";
import {
  GardenFloatingBar,
  GardenFooter,
  GardenMusicWidget,
} from "./GardenChrome";

export const theGardenComponents: TemplateComponentOverrides = {
  opening: GardenOpening,
  couple: GardenCouple,
  quote: GardenQuote,
  events: GardenEvents,
  countdown: GardenCountdown,
  imageBreak: GardenImageBreak,
  story: GardenStory,
  gallery: GardenGallery,
  rsvp: GardenRSVP,
  wishes: GardenWishes,
  digitalGift: GardenDigitalGift,
  closing: GardenClosing,
  footer: GardenFooter,
  musicWidget: GardenMusicWidget,
  floatingBar: GardenFloatingBar,
};
