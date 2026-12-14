export type GrowthDomain = "fitness" | "nutrition" | "study-career" | "money" | "relationships" | "mindset";
export type AgeBand = "child" | "teen" | "adult";
export type QuestCadence = "daily" | "weekly";

export interface GrowthGoal {
  id: string;
  title: string;
  domain: GrowthDomain;
  description: string;
  cadence: QuestCadence;
  createdAt: string;
  completedAt?: string;
  ageBand: AgeBand;
}

export type GrowthGoalProposal = Pick<GrowthGoal, "title" | "domain" | "description" | "cadence" | "ageBand">;

export interface QuestTemplate {
  id: string;
  domain: GrowthDomain;
  title: string;
  description: string;
  cadence: QuestCadence;
  xp: number;
  ageBands: AgeBand[];
}

export interface QuestCompletion {
  id: string;
  templateId: string;
  domain: GrowthDomain;
  period: string;
  completedAt: string;
}

export interface CoachRequest {
  message: string;
  conversation: { role: "user" | "assistant"; content: string }[];
  domain?: GrowthDomain;
  ageBand: AgeBand;
  locale: "en";
  personaId: string;
  workoutMode?: "home" | "gym";
  profileContext: import("@/contexts/AuthContext").UserProfile | null;
  activityContext?: string;
  recentWorkouts?: string;
  nutritionSummary?: string;
  bodyStats?: string;
  preferences?: string;
  growthContext?: string;
  recentConversation?: string;
}

/** Provider boundary shared by the offline and optional on-device implementations. */
export interface CoachProvider {
  readonly id: "offline" | "remote" | "on-device";
  reply(request: CoachRequest): Promise<string>;
}

export const getAgeBand = (age: number): AgeBand => age < 13 ? "child" : age < 18 ? "teen" : "adult";

