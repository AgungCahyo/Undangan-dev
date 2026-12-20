import type { TemplateDesignSystem } from "../types";
import { minimalIvoryConfig } from "./template.config";
import { minimalIvoryBaseCss, minimalIvoryResponsiveCss } from "./styles";

export const minimalIvoryTemplate: TemplateDesignSystem = {
  ...minimalIvoryConfig,
  baseCss: minimalIvoryBaseCss,
  responsiveCss: minimalIvoryResponsiveCss,
};
