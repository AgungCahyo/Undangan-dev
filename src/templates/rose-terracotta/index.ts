import type { TemplateDesignSystem } from "../types";
import { roseTerracottaConfig } from "./template.config";
import { roseTerracottaBaseCss, roseTerracottaResponsiveCss } from "./styles";

export const roseTerracottaTemplate: TemplateDesignSystem = {
  ...roseTerracottaConfig,
  baseCss: roseTerracottaBaseCss,
  responsiveCss: roseTerracottaResponsiveCss,
};
