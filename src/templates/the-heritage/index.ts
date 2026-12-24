import type { TemplateDesignSystem } from "../types";
import { theHeritageConfig } from "./template.config";
import { theHeritageBaseCss, theHeritageResponsiveCss } from "./styles";

export const theHeritageTemplate: TemplateDesignSystem = {
  ...theHeritageConfig,
  baseCss: theHeritageBaseCss,
  responsiveCss: theHeritageResponsiveCss,
};
