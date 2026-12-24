import type { TemplateDesignSystem } from "../types";
import { roseTerracottaV2Config } from "./template.config";
import {
  roseTerracottaV2BaseCss,
  roseTerracottaV2ResponsiveCss,
} from "./styles";

export const roseTerracottaV2Template: TemplateDesignSystem = {
  ...roseTerracottaV2Config,
  baseCss: roseTerracottaV2BaseCss,
  responsiveCss: roseTerracottaV2ResponsiveCss,
};
