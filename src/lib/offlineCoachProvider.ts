import {
  offlineCoachProvider,
  onDeviceCoachProvider,
  replyWithSelectedCoach,
} from "@/lib/onDeviceCoach";

export { offlineCoachProvider, onDeviceCoachProvider, replyWithSelectedCoach };

/** Shared chat entry point; model selection and safety fallbacks live in one place. */
export const coachProviders = {
  offline: offlineCoachProvider,
  onDevice: onDeviceCoachProvider,
  reply: replyWithSelectedCoach,
} as const;
