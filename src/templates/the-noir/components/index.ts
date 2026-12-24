import type { TemplateComponentOverrides } from "@/src/templates/types";
import { NoirFloatingBar, NoirFooter, NoirMusicWidget } from "./NoirChrome";
import { NoirOpening } from "./NoirOpening";
import {
  NoirCountdown,
  NoirCouple,
  NoirEvents,
  NoirImageBreak,
  NoirQuote,
} from "./NoirSectionsA";
import {
  NoirClosing,
  NoirDigitalGift,
  NoirGallery,
  NoirRSVP,
  NoirStory,
  NoirWishes,
} from "./NoirSectionsB";

export const theNoirComponents: TemplateComponentOverrides = {
  opening: NoirOpening,
  couple: NoirCouple,
  quote: NoirQuote,
  events: NoirEvents,
  countdown: NoirCountdown,
  imageBreak: NoirImageBreak,
  story: NoirStory,
  gallery: NoirGallery,
  rsvp: NoirRSVP,
  wishes: NoirWishes,
  digitalGift: NoirDigitalGift,
  closing: NoirClosing,
  footer: NoirFooter,
  musicWidget: NoirMusicWidget,
  floatingBar: NoirFloatingBar,
};
