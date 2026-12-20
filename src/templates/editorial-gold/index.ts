import type { TemplateDesignSystem } from "../types";
import { editorialGoldConfig } from "./template.config";
import { editorialGoldBaseCss, editorialGoldResponsiveCss } from "./styles";

export const editorialGoldTemplate: TemplateDesignSystem = {
  ...editorialGoldConfig,
  baseCss: editorialGoldBaseCss,
  responsiveCss: editorialGoldResponsiveCss,
};
