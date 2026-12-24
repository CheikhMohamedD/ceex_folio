import type { SeaColors } from "./circuits";
import { currentTheme, type Theme } from "../theme";

type Sky = {
  sea: SeaColors;
  /** Câbles de la roue : au repos, allumé, puis le fond et le bord de leurs pastilles. */
  wire: string;
  wireOn: string;
  ground: string;
};

/** Les couleurs que le canvas ne peut pas lire dans la feuille de style. */
const SKIES: Record<Theme, Sky> = {
  dark: {
    sea: {
      ground: "#132b46",
      border: "#4f86a0",
      trace: "#2f5f7c",
      node: "#132b46",
      chips: ["#2f5f7c", "#e08a2c", "#7fa9b4"],
      pill: "#1f4d66",
    },
    wire: "#3f6d8a",
    wireOn: "#eab04c",
    ground: "#14223a",
  },
  light: {
    sea: {
      ground: "#8cc5c1",
      border: "#1f6f73",
      trace: "#4c9a99",
      node: "#8cc5c1",
      chips: ["#4c9a99", "#c4621a", "#f6ead0"],
      pill: "#6bb0ab",
    },
    wire: "#7a9a94",
    wireOn: "#c4621a",
    ground: "#f0e1c3",
  },
};

export const sky = (): Sky => SKIES[currentTheme()];
