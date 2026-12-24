import type { TemplateDesignSystem } from "../types";
import { theGardenConfig } from "./template.config";
import { theGardenBaseCss, theGardenResponsiveCss } from "./styles";

export const theGardenTemplate: TemplateDesignSystem = {
  ...theGardenConfig,
  baseCss: theGardenBaseCss,
  responsiveCss: theGardenResponsiveCss,
};
