import { z } from 'zod';

const boundedStringArray = (fieldName, maxItems = 50, maxLength = 100) =>
  z
    .array(
      z
        .string()
        .trim()
        .max(maxLength, `${fieldName} items must be at most ${maxLength} characters`)
    )
    .max(maxItems, `${fieldName} cannot exceed ${maxItems} items`)
    .transform((items) => [...new Set(items.filter(Boolean))])
    .optional();

export const collaborationPreferenceSchema = z.object({
  lookingForSkills: boundedStringArray('lookingForSkills'),
  preferredTechs: boundedStringArray('preferredTechs'),
  projectInterests: boundedStringArray('projectInterests'),
  collaborationGoals: boundedStringArray('collaborationGoals'),
  preferredTeamRoles: boundedStringArray('preferredTeamRoles'),
  topics: boundedStringArray('topics'),
  domains: boundedStringArray('domains'),
});
