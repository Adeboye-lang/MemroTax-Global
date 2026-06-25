/**
 * Ebbinghaus-style forgetting.
 *
 *   confidence_now = confidence * exp(-Δt_days / τ)
 *
 * τ (tau) is configured per vertical+category. Pinned memories never decay.
 */
import { tauFor } from "../vertical/registry";

/** Live confidence given the stored confidence and how long since reinforcement. */
export function confidenceNow(
  confidence: number,
  lastReinforced: string | Date,
  tauDays: number,
  now: Date = new Date(),
): number {
  const last =
    typeof lastReinforced === "string" ? new Date(lastReinforced) : lastReinforced;
  const dtDays = (now.getTime() - last.getTime()) / 86_400_000;
  if (dtDays <= 0) return confidence;
  return confidence * Math.exp(-dtDays / tauDays);
}

/** Convenience: decay using the vertical/category τ from the registry. */
export function decayedConfidence(
  verticalId: string,
  category: string,
  confidence: number,
  lastReinforced: string | Date,
  pinned = false,
  now: Date = new Date(),
): number {
  if (pinned) return confidence; // pinned = never forget
  return confidenceNow(confidence, lastReinforced, tauFor(verticalId, category), now);
}

/**
 * Reinforce: a re-observed fact regains confidence and resets its decay clock.
 * Bounded at 1.0. The boost is added to the current decayed value so repeated
 * reinforcement climbs toward certainty.
 */
export function reinforcedConfidence(currentDecayed: number, boost = 0.25): number {
  return Math.min(1, currentDecayed + boost);
}

/** Default archive threshold for the forgetting daemon. */
export const ARCHIVE_THRESHOLD = 0.15;
