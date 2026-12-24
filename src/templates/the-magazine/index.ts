import type { TemplateDesignSystem } from "../types";
import { theMagazineConfig } from "./template.config";
import { theMagazineBaseCss, theMagazineResponsiveCss } from "./styles";

export const theMagazineTemplate: TemplateDesignSystem = {
  ...theMagazineConfig,
  baseCss: theMagazineBaseCss,
  responsiveCss: theMagazineResponsiveCss,
};
