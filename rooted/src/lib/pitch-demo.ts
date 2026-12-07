// The fast demo used inside /pitch only (?demo=pitch): one question, then straight to the result.
// Aisha's other answers are filled in; the scanned bottle is a real Watsons Malaysia listing.
import type { AdvisorAnswers } from "./questions";

export const PITCH_DEMO = "pitch";
export const isPitchDemo = () => typeof location !== "undefined" && new URLSearchParams(location.search).get("demo") === PITCH_DEMO;

/** The one question the demo asks. */
export const DEMO_QUESTION = "concerns" as const;

/** Aisha (persona for illustration), with the demo question left for the presenter to answer. */
export const DEMO_ANSWERS: AdvisorAnswers = {
  texture: "straight", thickness: "medium", length: "shoulder", afterWash: "soft", scalp: "sensitive", oilTiming: "next_day",
  concerns: [], treatments: ["none"], heat: "rarely", routine: "several", lifestyle: ["headwear", "sweat"], avoid: ["none"],
  sensitivity: "fragrance", fragrance: "prefer_free", budget: "under_60",
};

/** The bottle in the sample photo: Head & Shoulders Anti Hair Fall, ingredients as listed by Watsons Malaysia. */
export const DEMO_SCAN = {
  name: "Anti Hair Fall Shampoo 650ml",
  brand: "Head & Shoulders",
  ingredients: "Water, Sodium Laureth Sulfate, Sodium Lauryl Sulfate, Cocamidopropyl Betaine, Sodium Xylenesulfonate, Glycol Distearate, Fragrance, Dimethiconol, Sodium Citrate, Sodium Chloride, Dimethicone, Piroctone Olamine, Citric Acid, Tea-Dodecylbenzenesulfonate, Sodium Benzoate, Guar Hydroxypropyltrimonium Chloride, Trideceth-10, Tetrasodium Edta, Propylene Glycol, Methylchloroisothiazolinone, Methylisothiazolinone",
  notes: "",
};

export const DEMO_PHOTO = "/pitch/demo/sample-label.svg";
