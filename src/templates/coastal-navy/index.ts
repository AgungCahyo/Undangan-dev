import type { TemplateDesignSystem } from "../types";
import { coastalNavyConfig } from "./template.config";
import { coastalNavyBaseCss, coastalNavyResponsiveCss } from "./styles";

export const coastalNavyTemplate: TemplateDesignSystem = {
  ...coastalNavyConfig,
  baseCss: coastalNavyBaseCss,
  responsiveCss: coastalNavyResponsiveCss,
};
