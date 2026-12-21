import type { TemplateComponentOverrides } from "@/src/templates/types";
import { BotanicalOpening } from "./BotanicalOpening";
import {
  BotanicalCountdown,
  BotanicalCouple,
  BotanicalEvents,
  BotanicalImageBreak,
  BotanicalQuote,
} from "./BotanicalSectionsA";
import {
  BotanicalClosing,
  BotanicalDigitalGift,
  BotanicalGallery,
  BotanicalRSVP,
  BotanicalStory,
  BotanicalWishes,
} from "./BotanicalSectionsB";
import {
  BotanicalFloatingBar,
  BotanicalFooter,
  BotanicalMusicWidget,
} from "./BotanicalChrome";

export const botanicalSageComponents: TemplateComponentOverrides = {
  opening: BotanicalOpening,
  couple: BotanicalCouple,
  quote: BotanicalQuote,
  events: BotanicalEvents,
  countdown: BotanicalCountdown,
  imageBreak: BotanicalImageBreak,
  story: BotanicalStory,
  gallery: BotanicalGallery,
  rsvp: BotanicalRSVP,
  wishes: BotanicalWishes,
  digitalGift: BotanicalDigitalGift,
  closing: BotanicalClosing,
  footer: BotanicalFooter,
  musicWidget: BotanicalMusicWidget,
  floatingBar: BotanicalFloatingBar,
};
