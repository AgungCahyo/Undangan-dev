import type { TemplateDesignSystem } from "../types";
import { classicBurgundyV2Config } from "./template.config";
import {
  classicBurgundyV2BaseCss,
  classicBurgundyV2ResponsiveCss,
} from "./styles";

export const classicBurgundyV2Template: TemplateDesignSystem = {
  ...classicBurgundyV2Config,
  baseCss: classicBurgundyV2BaseCss,
  responsiveCss: classicBurgundyV2ResponsiveCss,
};
