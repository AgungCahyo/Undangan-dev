import type { TemplateComponentOverrides } from "@/src/templates/types";
import { SignatureV2Opening } from "./SignatureV2Opening";
import {
  SignatureV2Countdown,
  SignatureV2Couple,
  SignatureV2Events,
  SignatureV2ImageBreak,
  SignatureV2Quote,
} from "./SignatureV2SectionsA";
import {
  SignatureV2Closing,
  SignatureV2DigitalGift,
  SignatureV2Gallery,
  SignatureV2RSVP,
  SignatureV2Story,
  SignatureV2Wishes,
} from "./SignatureV2SectionsB";
import {
  SignatureV2FloatingBar,
  SignatureV2Footer,
  SignatureV2MusicWidget,
} from "./SignatureV2Chrome";

export const classicSignatureV2Components: TemplateComponentOverrides = {
  opening: SignatureV2Opening,
  couple: SignatureV2Couple,
  quote: SignatureV2Quote,
  events: SignatureV2Events,
  countdown: SignatureV2Countdown,
  imageBreak: SignatureV2ImageBreak,
  story: SignatureV2Story,
  gallery: SignatureV2Gallery,
  rsvp: SignatureV2RSVP,
  wishes: SignatureV2Wishes,
  digitalGift: SignatureV2DigitalGift,
  closing: SignatureV2Closing,
  footer: SignatureV2Footer,
  musicWidget: SignatureV2MusicWidget,
  floatingBar: SignatureV2FloatingBar,
};
