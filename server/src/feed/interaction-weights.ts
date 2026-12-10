import { InteractionType } from "./dto/track-interaction.dto";

// How strongly each interaction moves the user's interest vector toward the post.
export const INTERACTION_WEIGHTS: Record<InteractionType, number> = {
  [InteractionType.LIKE]: 1.0,
  [InteractionType.COMMENT]: 1.5,
  [InteractionType.DWELL]: 0.3,
};
