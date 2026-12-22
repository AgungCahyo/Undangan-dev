import type { TemplateComponentOverrides } from "@/src/templates/types";
import { SignatureOpening } from "./SignatureOpening";
import {
  SignatureCountdown,
  SignatureCouple,
  SignatureEvents,
  SignatureImageBreak,
  SignatureQuote,
} from "./SignatureSectionsA";
import {
  SignatureClosing,
  SignatureDigitalGift,
  SignatureGallery,
  SignatureRSVP,
  SignatureStory,
  SignatureWishes,
} from "./SignatureSectionsB";
import {
  SignatureFloatingBar,
  SignatureFooter,
  SignatureMusicWidget,
} from "./SignatureChrome";

export const classicSignatureComponents: TemplateComponentOverrides = {
  opening: SignatureOpening,
  couple: SignatureCouple,
  quote: SignatureQuote,
  events: SignatureEvents,
  countdown: SignatureCountdown,
  imageBreak: SignatureImageBreak,
  story: SignatureStory,
  gallery: SignatureGallery,
  rsvp: SignatureRSVP,
  wishes: SignatureWishes,
  digitalGift: SignatureDigitalGift,
  closing: SignatureClosing,
  footer: SignatureFooter,
  musicWidget: SignatureMusicWidget,
  floatingBar: SignatureFloatingBar,
};
