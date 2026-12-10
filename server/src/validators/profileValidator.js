import { z } from 'zod';

const githubUsernameRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export const profileSchema = z.object({
  bio: z.string().trim().max(2000, 'Bio must be at most 2000 characters').optional(),
  profilePicture: z.string().url('Invalid URL').optional().or(z.literal('')),
  location: z.string().trim().max(200, 'Location must be at most 200 characters').optional(),
  education: z.string().trim().max(200, 'Education must be at most 200 characters').optional(),
  experience: z.string().trim().max(500, 'Experience must be at most 500 characters').optional(),
  targetRole: z.string().trim().max(200, 'Target role must be at most 200 characters').optional(),
  githubUsername: z
    .string()
    .trim()
    .max(39, 'GitHub username must be at most 39 characters')
    .regex(githubUsernameRegex, 'Invalid GitHub username format')
    .optional()
    .or(z.literal('')),
  linkedinUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
  portfolioUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
  skills: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Skill name is required').max(100, 'Skill name must be at most 100 characters'),
        level: z.string().trim().max(50, 'Skill level must be at most 50 characters').optional(),
      })
    )
    .max(50, 'Maximum 50 skills allowed')
    .optional(),
});
