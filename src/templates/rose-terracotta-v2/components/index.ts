import type { TemplateComponentOverrides } from "@/src/templates/types";
import { RoseV2Opening } from "./RoseV2Opening";
import {
  RoseV2Countdown,
  RoseV2Couple,
  RoseV2Events,
  RoseV2Gallery,
  RoseV2ImageBreak,
  RoseV2Quote,
} from "./RoseV2SectionsA";
import {
  RoseV2Closing,
  RoseV2DigitalGift,
  RoseV2RSVP,
  RoseV2Story,
  RoseV2Wishes,
} from "./RoseV2SectionsB";
import {
  RoseV2FloatingBar,
  RoseV2Footer,
  RoseV2MusicWidget,
} from "./RoseV2Chrome";

export const roseTerracottaV2Components: TemplateComponentOverrides = {
  opening: RoseV2Opening,
  couple: RoseV2Couple,
  quote: RoseV2Quote,
  events: RoseV2Events,
  countdown: RoseV2Countdown,
  imageBreak: RoseV2ImageBreak,
  story: RoseV2Story,
  gallery: RoseV2Gallery,
  rsvp: RoseV2RSVP,
  wishes: RoseV2Wishes,
  digitalGift: RoseV2DigitalGift,
  closing: RoseV2Closing,
  footer: RoseV2Footer,
  musicWidget: RoseV2MusicWidget,
  floatingBar: RoseV2FloatingBar,
};
