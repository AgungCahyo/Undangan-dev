import type { TemplateComponentOverrides } from "@/src/templates/types";
import { EditorialOpening } from "./EditorialOpening";
import {
  EditorialCountdown,
  EditorialCouple,
  EditorialEventDetails,
  EditorialGallery,
  EditorialImageBreak,
  EditorialQuote,
} from "./EditorialSectionsA";
import {
  EditorialClosing,
  EditorialDigitalGift,
  EditorialRSVP,
  EditorialStory,
  EditorialWishes,
} from "./EditorialSectionsB";
import {
  EditorialFloatingBar,
  EditorialFooter,
  EditorialMusicWidget,
} from "./EditorialChrome";

export const editorialGoldComponents: TemplateComponentOverrides = {
  opening: EditorialOpening,
  couple: EditorialCouple,
  quote: EditorialQuote,
  events: EditorialEventDetails,
  countdown: EditorialCountdown,
  imageBreak: EditorialImageBreak,
  story: EditorialStory,
  gallery: EditorialGallery,
  rsvp: EditorialRSVP,
  wishes: EditorialWishes,
  digitalGift: EditorialDigitalGift,
  closing: EditorialClosing,
  footer: EditorialFooter,
  musicWidget: EditorialMusicWidget,
  floatingBar: EditorialFloatingBar,
};
