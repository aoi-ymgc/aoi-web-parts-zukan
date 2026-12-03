import { v22CssLayout } from "./v22-css-layout.ts";
import { v22CssVisual } from "./v22-css-visual.ts";
import { v22CssSelectors } from "./v22-css-selectors.ts";
import { v22Sass } from "./v22-css-sass.ts";

export const v22Css = [...v22CssLayout, ...v22CssVisual, ...v22CssSelectors, ...v22Sass];
