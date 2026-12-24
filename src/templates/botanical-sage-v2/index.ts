import type { TemplateDesignSystem } from "../types";
import { botanicalSageV2Config } from "./template.config";
import {
  botanicalSageV2BaseCss,
  botanicalSageV2ResponsiveCss,
} from "./styles";

export const botanicalSageV2Template: TemplateDesignSystem = {
  ...botanicalSageV2Config,
  baseCss: botanicalSageV2BaseCss,
  responsiveCss: botanicalSageV2ResponsiveCss,
};
