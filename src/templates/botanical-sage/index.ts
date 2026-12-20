import type { TemplateDesignSystem } from "../types";
import { botanicalSageConfig } from "./template.config";
import { botanicalSageBaseCss, botanicalSageResponsiveCss } from "./styles";

export const botanicalSageTemplate: TemplateDesignSystem = {
  ...botanicalSageConfig,
  baseCss: botanicalSageBaseCss,
  responsiveCss: botanicalSageResponsiveCss,
};
