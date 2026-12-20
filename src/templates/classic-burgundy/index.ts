import type { TemplateDesignSystem } from "../types";
import { classicBurgundyConfig } from "./template.config";
import { classicBurgundyBaseCss, classicBurgundyResponsiveCss } from "./styles";

export const classicBurgundyTemplate: TemplateDesignSystem = {
  ...classicBurgundyConfig,
  baseCss: classicBurgundyBaseCss,
  responsiveCss: classicBurgundyResponsiveCss,
};
