import type { TemplateDesignSystem } from "../types";
import { classicSignatureV2Config } from "./template.config";
import {
  classicSignatureV2BaseCss,
  classicSignatureV2ResponsiveCss,
} from "./styles";

export const classicSignatureV2Template: TemplateDesignSystem = {
  ...classicSignatureV2Config,
  baseCss: classicSignatureV2BaseCss,
  responsiveCss: classicSignatureV2ResponsiveCss,
};
