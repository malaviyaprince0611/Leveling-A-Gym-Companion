import type { AgeBand, GrowthDomain, GrowthGoal, GrowthGoalProposal } from "@/lib/growthTypes";

export interface GoalProposalContext {
  personaId: string;
  ageBand: AgeBand;
  trainingDayCount: number;
  trainingDayNames: string[];
  loggedMealDaysThisWeek: number;
  activeGoals: GrowthGoal[];
}

const inferDomain = (text: string, personaId: string): GrowthDomain => {
  const value = `${text} ${personaId}`.toLowerCase();
  if (/study|career|student|job|skill|exam/.test(value)) return "study-career";
  if (/money|finance|budget|saving/.test(value)) return "money";
  if (/relationship|friend|connection/.test(value)) return "relationships";
  if (/mindset|reflection|stress/.test(value)) return "mindset";
  if (/nutrition|food|diet|fuel|protein/.test(value)) return "nutrition";
  return "fitness";
};

/** Create a reviewable, small goal only after an explicit goal-setting request. */
export const proposeGoalFromRequest = (
  message: string,
  context: GoalProposalContext,
): { proposal: GrowthGoalProposal; rationale: string } | null => {
  const text = message.trim();
  const explicitGoalRequest = /\b(goal|goals|target)\b/i.test(text)
    && /\b(set|create|make|give|suggest|recommend|choose|help me|for me)\b/i.test(text);
  if (!explicitGoalRequest) return null;

  const domain = inferDomain(text, context.personaId);
  const existing = context.activeGoals.filter(goal => goal.domain === domain);
  let proposal: GrowthGoalProposal;
  let rationale: string;

  switch (domain) {
    case "fitness": {
      const sessions = Math.max(1, Math.min(3, context.trainingDayCount || 2));
      const schedule = context.trainingDayNames.length ? context.trainingDayNames.join(", ") : "your current schedule";
      proposal = {
        title: `Complete ${sessions} planned training session${sessions === 1 ? "" : "s"} this week`,
        description: `Use your saved training days (${schedule}), keep the scheduled rest days, and mark the sessions you actually complete. Choose comfortable effort and stop if you feel pain or unwell.`,
        domain,
        cadence: "weekly",
        ageBand: context.ageBand,
      };
      rationale = context.trainingDayNames.length
        ? `I used the ${context.trainingDayNames.length}-day schedule saved in your app and capped this starter goal at ${sessions} sessions so it leaves room for recovery.`
        : `I don't see a saved training schedule yet, so this is a modest ${sessions}-session starter. Set your preferred days in Train first if you want the goal tied to specific days.`;
      break;
    }
    case "nutrition": {
      const days = context.loggedMealDaysThisWeek >= 3 ? 4 : 3;
      proposal = {
        title: `Log a meal on ${days} days this week`,
        description: "Record meals you actually eat in Fuel. This is a consistency goal, not a calorie restriction or a requirement to hit a number.",
        domain,
        cadence: "weekly",
        ageBand: context.ageBand,
      };
      rationale = context.loggedMealDaysThisWeek
        ? `Your saved food log has entries on ${context.loggedMealDaysThisWeek} day${context.loggedMealDaysThisWeek === 1 ? "" : "s"} this week, so I set a small tracking goal without changing your nutrition targets.`
        : "There are no meal entries saved for this week yet, so I chose a simple tracking goal rather than guessing your calorie or protein needs.";
      break;
    }
    case "study-career":
      proposal = { title: "Complete three focused work blocks this week", description: "Choose one study or career task each time, work for about 20 minutes, then take a break. Adjust the duration to your age, workload, and attention needs.", domain, cadence: "weekly", ageBand: context.ageBand };
      rationale = "I kept this measurable and time-based; tell me your subject or project and I can help shape the next action around it.";
      break;
    case "money":
      proposal = { title: "Do one money check-in this week", description: "Review your spending or saving notes once. If you are under 18, do this with a trusted adult; no bank details or account access are needed.", domain, cadence: "weekly", ageBand: context.ageBand };
      rationale = "This builds awareness without assuming your income, expenses, or a savings amount.";
      break;
    case "relationships":
      proposal = { title: "Make one thoughtful check-in this week", description: "Reach out to someone you trust, listen, and respect both people's boundaries. Choose a safe, comfortable way to connect.", domain, cadence: "weekly", ageBand: context.ageBand };
      rationale = "I chose one small action that does not assume what is happening in your relationships.";
      break;
    case "mindset":
      proposal = { title: "Write a short reflection on three days this week", description: "Note one thing that felt difficult, one thing you tried, and one small next step. Skipping a day has no penalty.", domain, cadence: "weekly", ageBand: context.ageBand };
      rationale = "This is a light reflection routine, not a mental-health assessment or treatment plan.";
      break;
  }

  if (existing.length) rationale += ` You already have ${existing.length} active ${domain.replace("-", " ")} goal${existing.length === 1 ? "" : "s"}; review them in Growth after saving this one to avoid taking on too much.`;
  return { proposal, rationale };
};
