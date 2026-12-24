import type { TemplateComponentOverrides } from "@/src/templates/types";
import { BotanicalV2Opening } from "./BotanicalV2Opening";
import {
  BotanicalV2Countdown,
  BotanicalV2Couple,
  BotanicalV2Events,
  BotanicalV2Gallery,
  BotanicalV2ImageBreak,
  BotanicalV2Quote,
} from "./BotanicalV2SectionsA";
import {
  BotanicalV2Closing,
  BotanicalV2DigitalGift,
  BotanicalV2RSVP,
  BotanicalV2Story,
  BotanicalV2Wishes,
} from "./BotanicalV2SectionsB";
import {
  BotanicalV2FloatingBar,
  BotanicalV2Footer,
  BotanicalV2MusicWidget,
} from "./BotanicalV2Chrome";

export const botanicalSageV2Components: TemplateComponentOverrides = {
  opening: BotanicalV2Opening,
  couple: BotanicalV2Couple,
  quote: BotanicalV2Quote,
  events: BotanicalV2Events,
  countdown: BotanicalV2Countdown,
  imageBreak: BotanicalV2ImageBreak,
  story: BotanicalV2Story,
  gallery: BotanicalV2Gallery,
  rsvp: BotanicalV2RSVP,
  wishes: BotanicalV2Wishes,
  digitalGift: BotanicalV2DigitalGift,
  closing: BotanicalV2Closing,
  footer: BotanicalV2Footer,
  musicWidget: BotanicalV2MusicWidget,
  floatingBar: BotanicalV2FloatingBar,
};
