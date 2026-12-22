import type { TemplateDesignSystem } from "../types";
import { classicSignatureConfig } from "./template.config";
import { classicSignatureBaseCss, classicSignatureResponsiveCss } from "./styles";

export const classicSignatureTemplate: TemplateDesignSystem = {
  ...classicSignatureConfig,
  baseCss: classicSignatureBaseCss,
  responsiveCss: classicSignatureResponsiveCss,
};
