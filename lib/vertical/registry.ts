/**
 * Vertical registry — loads all vertical configs.
 *
 * The substrate reads verticals only through this module. Flagship verticals
 * are enabled; the rest ship as config-only (`enabled: false`) to make the
 * platform breadth real. Adding/promoting a vertical never touches /lib/memory.
 */
import { DEFAULT_TAU_DAYS, type Vertical } from "./interface";

// Flagship (enabled)
import { career } from "../../verticals/career";
import { codebase } from "../../verticals/codebase";
import { medical } from "../../verticals/medical";

// Scaffolded (config-only, enabled: false)
import { relationships } from "../../verticals/relationships";
import { founder } from "../../verticals/founder";
import { investing } from "../../verticals/investing";
import { caregiver } from "../../verticals/caregiver";
import { tutor } from "../../verticals/tutor";
import { travel } from "../../verticals/travel";
import { lawyer } from "../../verticals/lawyer";
import { journalist } from "../../verticals/journalist";
import { recruiter } from "../../verticals/recruiter";
import { consultant } from "../../verticals/consultant";
import { oss_maintainer } from "../../verticals/oss-maintainer";
import { podcast_host } from "../../verticals/podcast-host";
import { creator } from "../../verticals/creator";
import { author } from "../../verticals/author";
import { grief } from "../../verticals/grief";
import { aging_scaffold } from "../../verticals/aging-scaffold";
import { diaspora } from "../../verticals/diaspora";
import { home } from "../../verticals/home";
import { recovery } from "../../verticals/recovery";

const VERTICALS: Vertical[] = [
  career,
  codebase,
  medical,
  relationships,
  founder,
  investing,
  caregiver,
  tutor,
  travel,
  lawyer,
  journalist,
  recruiter,
  consultant,
  oss_maintainer,
  podcast_host,
  creator,
  author,
  grief,
  aging_scaffold,
  diaspora,
  home,
  recovery,
];

const byId = new Map<string, Vertical>(VERTICALS.map((v) => [v.id, v]));

export function listVerticals(): Vertical[] {
  return VERTICALS;
}

export function enabledVerticals(): Vertical[] {
  return VERTICALS.filter((v) => v.enabled);
}

export function scaffoldedVerticals(): Vertical[] {
  return VERTICALS.filter((v) => !v.enabled);
}

export function getVertical(id: string): Vertical {
  const v = byId.get(id);
  if (!v) throw new Error(`Unknown vertical: ${id}`);
  return v;
}

export function hasVertical(id: string): boolean {
  return byId.has(id);
}

/** τ (days) for a category in a vertical, falling back to the default. */
export function tauFor(verticalId: string, category: string): number {
  const v = byId.get(verticalId);
  const profile = v?.decayProfiles.find((p) => p.category === category);
  return profile?.tauDays ?? DEFAULT_TAU_DAYS;
}
