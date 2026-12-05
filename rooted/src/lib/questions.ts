// The 15 advisor questions: one per screen, each option with a picture, and a short guide for
// anyone who is not sure what to choose. Client-safe: no catalogue data in here.

export type AdvisorAnswers = {
  texture: string; thickness: string; length: string; afterWash: string;
  scalp: string; oilTiming: string; concerns: string[];
  treatments: string[]; heat: string; routine: string; lifestyle: string[];
  avoid: string[]; sensitivity: string; fragrance: string; budget: string;
};
export type Key = keyof AdvisorAnswers;

export const ADVISOR_VERSION = "rules-4";

export const EMPTY_ANSWERS: AdvisorAnswers = {
  texture: "", thickness: "", length: "", afterWash: "", scalp: "", oilTiming: "", concerns: [],
  treatments: [], heat: "", routine: "", lifestyle: [], avoid: [], sensitivity: "", fragrance: "", budget: "",
};

export type Option = { value: string; label: string; hint?: string };
export type Question = {
  key: Key;
  section: string;
  title: string;
  multi?: boolean;
  options: Option[];
  /** Shown under "Not sure?": how to work out the answer, step by step. */
  help: string[];
};

export const QUESTIONS: Question[] = [
  {
    key: "texture", section: "Your hair", title: "Which shape looks most like your natural hair?",
    options: [
      { value: "straight", label: "Straight", hint: "Falls flat from root to tip" },
      { value: "wavy", label: "Wavy", hint: "Loose S-shaped bends" },
      { value: "curly", label: "Curly", hint: "Springy loops or ringlets" },
      { value: "coily", label: "Coily", hint: "Tight zig-zags or coils" },
      { value: "unsure", label: "Not sure" },
    ],
    help: ["Wash your hair and let one section dry without brushing, products or heat.", "Look at it from the side: a straight line, an S-bend, a loop, or a tight zig-zag.", "Pick the shape you see most. Mixed hair is normal; choose the main one."],
  },
  {
    key: "thickness", section: "Your hair", title: "How thick is a single strand?",
    options: [
      { value: "fine", label: "Fine", hint: "Hard to feel between fingers" },
      { value: "medium", label: "Medium", hint: "You can feel it, but it's smooth" },
      { value: "thick", label: "Thick", hint: "Feels like cotton thread" },
      { value: "unsure", label: "Not sure" },
    ],
    help: ["Pull out one strand that has fallen naturally.", "Roll it between your thumb and finger.", "Barely there is fine. Clearly felt but smooth is medium. Wiry, like sewing thread, is thick."],
  },
  {
    key: "length", section: "Your hair", title: "How long is your hair?",
    options: [
      { value: "short", label: "Short", hint: "Above the ears or jaw" },
      { value: "shoulder", label: "Shoulder length", hint: "Touches the shoulders" },
      { value: "long", label: "Long", hint: "Below the shoulders" },
      { value: "very_long", label: "Very long", hint: "Mid-back or longer" },
    ],
    help: ["Stand straight and let your hair hang down your back.", "Find where the longest part ends: ears, shoulders, shoulder blades or mid-back."],
  },
  {
    key: "afterWash", section: "Your hair", title: "After washing, before conditioner, your hair feels…",
    options: [
      { value: "tangly", label: "Dry and tangly", hint: "Knots easily" },
      { value: "rough", label: "Rough", hint: "Straw-like at the ends" },
      { value: "soft", label: "Soft", hint: "Easy to comb" },
      { value: "limp", label: "Flat or limp", hint: "Sticks to the head" },
      { value: "unsure", label: "Not sure" },
    ],
    help: ["Next time you shampoo, skip conditioner for one rinse.", "Run your fingers from root to tip while it is still damp.", "Notice whether they catch on knots, feel rough at the ends, glide easily, or the hair clings flat to your scalp."],
  },
  {
    key: "scalp", section: "Your scalp", title: "How does your scalp usually feel?",
    options: [
      { value: "oily", label: "Oily", hint: "Shiny or greasy at the roots" },
      { value: "dry", label: "Dry or tight", hint: "Tight, sometimes small dry flakes" },
      { value: "balanced", label: "Balanced", hint: "Comfortable most days" },
      { value: "sensitive", label: "Sensitive", hint: "Itches or stings easily" },
      { value: "unsure", label: "Not sure" },
    ],
    help: ["Check on the second day after washing, not wash day.", "Press a clean tissue on your scalp at the crown for a few seconds.", "An oily mark means oily. No mark with tightness means dry. Itching or redness after products means sensitive. No mark and comfortable means balanced."],
  },
  {
    key: "oilTiming", section: "Your scalp", title: "After washing, when do your roots start to look oily?",
    options: [
      { value: "same_day", label: "The same day" },
      { value: "next_day", label: "The next day" },
      { value: "few_days", label: "After 2–3 days" },
      { value: "rarely", label: "Rarely" },
      { value: "unsure", label: "Not sure" },
    ],
    help: ["Wash in the morning and look at your parting each evening.", "Count the days until the roots look shiny, flat or stuck together."],
  },
  {
    key: "concerns", section: "Your priorities", title: "What would you most like help with?", multi: true,
    options: [
      { value: "hairfall", label: "Hair fall", hint: "More strands than usual" },
      { value: "flakes", label: "Dandruff", hint: "White or yellow flakes" },
      { value: "oil", label: "Oily roots" },
      { value: "moisture", label: "Dryness" },
      { value: "frizz", label: "Frizz", hint: "Puffy in humidity" },
      { value: "damage", label: "Damage", hint: "Split ends, breakage" },
      { value: "volume", label: "Flat hair", hint: "Wants more lift" },
      { value: "comfort", label: "Itchy scalp" },
      { value: "none", label: "Nothing in particular" },
    ],
    help: ["Pick everything that bothers you more than once a week.", "Hair fall: more than a small clump in the shower or brush. Dandruff: flakes on dark clothes. Frizz: hair puffs up in Malaysian humidity.", "“Nothing in particular” clears the others."],
  },
  {
    key: "treatments", section: "Hair history", title: "Has your hair been treated in the last six months?", multi: true,
    options: [
      { value: "colour", label: "Coloured", hint: "Dye or henna" },
      { value: "bleach", label: "Bleached", hint: "Lightened or highlights" },
      { value: "chemical", label: "Rebonded or permed", hint: "Straightened or curled chemically" },
      { value: "none", label: "None" },
      { value: "unsure", label: "Not sure" },
    ],
    help: ["Think of salon visits and home kits in the last six months.", "Rebonding, keratin straightening and perms all count as chemical treatments.", "If the ends are a different colour from the roots, it was probably coloured or bleached."],
  },
  {
    key: "heat", section: "Hair history", title: "How often do you use heat tools?",
    options: [
      { value: "daily", label: "Most days" },
      { value: "weekly", label: "A few times a week" },
      { value: "rarely", label: "Now and then" },
      { value: "never", label: "Never" },
    ],
    help: ["Count hair dryers on hot, straighteners and curling irons.", "Think about a normal week, not a special occasion."],
  },
  {
    key: "routine", section: "Your routine", title: "How often do you wash your hair?",
    options: [
      { value: "daily", label: "Every day" },
      { value: "several", label: "A few times a week" },
      { value: "weekly", label: "Once a week or less" },
      { value: "unsure", label: "It varies" },
    ],
    help: ["Count how many times you shampooed in the last seven days.", "Rinsing with water only does not count."],
  },
  {
    key: "lifestyle", section: "Your routine", title: "What is part of your usual day?", multi: true,
    options: [
      { value: "sweat", label: "I sweat a lot", hint: "Sport, heat, outdoor work" },
      { value: "outdoors", label: "Out in the sun", hint: "More than an hour a day" },
      { value: "headwear", label: "Hijab or helmet", hint: "Covered for hours" },
      { value: "none", label: "None of these" },
    ],
    help: ["Choose what happens on most days, not now and then.", "A hijab, cap or motorcycle helmet worn for several hours counts as head covering."],
  },
  {
    key: "avoid", section: "Ingredients", title: "Any ingredients you prefer to avoid?", multi: true,
    options: [
      { value: "sulfates", label: "Sulfates", hint: "SLS, SLES: strong foaming cleansers" },
      { value: "silicones", label: "Silicones", hint: "Dimethicone: coats for shine" },
      { value: "none", label: "No preference" },
    ],
    help: ["Not sure? Choose “No preference”: neither is harmful for most people.", "Some people with dry, curly or coloured hair prefer gentler sulfate-free cleansers.", "Some people with fine or oily hair find silicones weigh hair down.", "We check every product’s full ingredient list, not just the front label."],
  },
  {
    key: "sensitivity", section: "Ingredients", title: "Do you react to fragrance?",
    options: [
      { value: "fragrance", label: "Yes, fragrance bothers me", hint: "Itch, redness or rash" },
      { value: "none", label: "No known reaction" },
      { value: "unsure", label: "Not sure" },
    ],
    help: ["Think of perfumed shampoos, soaps or lotions you have used.", "If your scalp or skin itched, stung or reddened soon after, and stopped when you changed product, choose “Yes”.", "For ongoing rashes, see a pharmacist or doctor."],
  },
  {
    key: "fragrance", section: "Ingredients", title: "Do you like your shampoo scented?",
    options: [
      { value: "prefer_free", label: "Unscented", hint: "No added fragrance" },
      { value: "either", label: "Either is fine" },
      { value: "prefer_scented", label: "I like a scent" },
    ],
    help: ["This is a preference only: it changes the order of results, not which ones appear.", "If fragrance irritates you, the previous question already filters it out."],
  },
  {
    key: "budget", section: "Budget", title: "What would you spend on one bottle?",
    options: [
      { value: "under_25", label: "Under RM25" },
      { value: "under_40", label: "Under RM40" },
      { value: "under_60", label: "Under RM60" },
      { value: "any", label: "Flexible" },
    ],
    help: ["Use the regular price, not a sale price.", "A typical 300–400 ml supermarket shampoo is RM15–35; salon and scalp-care brands are often RM40–90."],
  },
];

const MULTI = new Set(QUESTIONS.filter((q) => q.multi).map((q) => q.key));
const VALID = Object.fromEntries(QUESTIONS.map((q) => [q.key, q.options.map((o) => o.value)])) as Record<Key, string[]>;

export function isAnswered(q: Question, a: AdvisorAnswers) {
  const v = a[q.key];
  return Array.isArray(v) ? v.length > 0 : Boolean(v);
}

export function parseAdvisorAnswers(value: unknown, partial = false): AdvisorAnswers | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const clean: Record<string, unknown> = {};
  for (const key of Object.keys(VALID) as Key[]) {
    const v = input[key];
    if (MULTI.has(key)) {
      if (!Array.isArray(v) || (!partial && !v.length) || v.length > VALID[key].length || new Set(v).size !== v.length || !v.every((x) => typeof x === "string" && VALID[key].includes(x))) return null;
      if ((v.includes("none") || v.includes("unsure")) && v.length > 1) return null;
      clean[key] = [...v];
    } else {
      if (typeof v !== "string" || !(VALID[key].includes(v) || (partial && v === ""))) return null;
      clean[key] = v;
    }
  }
  return clean as AdvisorAnswers;
}

export function displayAnswer(key: Key, a: AdvisorAnswers) {
  const q = QUESTIONS.find((x) => x.key === key)!;
  const v = a[key];
  return (Array.isArray(v) ? v : [v]).map((x) => q.options.find((o) => o.value === x)?.label ?? x).join(", ");
}
