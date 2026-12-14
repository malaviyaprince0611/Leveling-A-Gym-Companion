import type { CoachRequest } from "@/lib/growthTypes";

type TrainingKnowledgeEntry = {
  id: string;
  topics: string[];
  guidance: string;
  source: string;
};

/** Small, curated retrieval set. This is reference material for the coach, not model fine-tuning. */
const adultTrainingKnowledge: TrainingKnowledgeEntry[] = [
  {
    id: "adult-baseline",
    topics: ["beginner", "start", "routine", "week", "schedule", "fitness", "workout", "training", "split", "muscle"],
    guidance: "For generally healthy adults, public-health guidance recommends muscle-strengthening activity involving major muscle groups on at least 2 days each week. Inactive people should start with small, manageable amounts and build gradually. A split is a scheduling choice: fit recovery around the person's real available days; do not assume a six- or seven-day plan.",
    source: "U.S. HHS Physical Activity Guidelines Q&A (2026 access): https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/about-physical-activity-guidelines/questions-answers",
  },
  {
    id: "adult-progression",
    topics: ["progress", "weight", "load", "reps", "sets", "stronger", "strength", "beginner", "form", "plateau"],
    guidance: "Progress training gradually and individualize it. For a novice, prioritize repeatable technique, a manageable effort, and recovery; do not invent a one-rep maximum or ask them to test a max. Add load or repetitions only when the current work is controlled and comfortable. Training to momentary failure is not required for average healthy adults to benefit.",
    source: "ACSM 2026 resistance-training guideline update: https://acsm.org/resistance-training-guidelines-update-2026/",
  },
  {
    id: "adult-muscle-growth",
    topics: ["muscle", "hypertrophy", "grow", "gain", "bulk", "volume", "sets", "size"],
    guidance: "For healthy adults pursuing muscle growth, ACSM's 2026 summary points to higher weekly volume (about 10 sets per muscle group as a general evidence-based target), adjusted to experience and recovery. This is not a mandatory starting dose: build toward an appropriate volume over time and distribute it across the person's scheduled sessions.",
    source: "ACSM 2026 resistance-training guideline update: https://acsm.org/resistance-training-guidelines-update-2026/",
  },
  {
    id: "adult-cardio",
    topics: ["cardio", "conditioning", "walking", "aerobic", "heart", "steps", "endurance", "mobility"],
    guidance: "For generally healthy adults, U.S. guidelines recommend 150–300 minutes of moderate-intensity aerobic activity each week, alongside muscle-strengthening activity on at least 2 days. People starting from inactivity can begin with short, easy bouts and increase gradually; a gym cardio machine is not required.",
    source: "U.S. HHS Physical Activity Guidelines Q&A: https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/about-physical-activity-guidelines/questions-answers",
  },
  {
    id: "adult-home-training",
    topics: ["home", "bodyweight", "equipment", "bands", "no equipment", "pushup", "push-up"],
    guidance: "Effective resistance exercise does not require a traditional gym. Bodyweight movements and resistance bands can be useful options; match the exercise to available equipment and ability, and use a stable setup with controlled movement.",
    source: "ACSM 2026 resistance-training guideline update: https://acsm.org/resistance-training-guidelines-update-2026/",
  },
];

const followUpPattern = /^(more|more options|another|another one|why|how|how so|what about that|tell me more|explain|give me another)[?!.,\s]*$/i;

/** Return only topic-matched, adult-scoped evidence snippets for the current question. */
export const getRelevantTrainingKnowledge = (request: CoachRequest) => {
  if (request.ageBand !== "adult") return [];
  const followUp = followUpPattern.test(request.message.trim());
  const priorUser = followUp ? [...request.conversation].reverse().find(turn => turn.role === "user")?.content || "" : "";
  const query = `${request.message} ${priorUser} ${request.preferences || ""}`.toLowerCase();
  const scored = adultTrainingKnowledge.map(entry => ({
    entry,
    score: entry.topics.reduce((score, topic) => score + (query.includes(topic) ? 1 : 0), 0),
  })).filter(item => item.score > 0).sort((a, b) => b.score - a.score);
  const selected = scored.slice(0, 2).map(({ entry }) => `${entry.guidance} [Source: ${entry.source}]`);
  return selected.length ? selected : [adultTrainingKnowledge[0].guidance + ` [Source: ${adultTrainingKnowledge[0].source}]`];
};
