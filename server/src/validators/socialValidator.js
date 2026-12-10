import { z } from 'zod';

export const postSchema = z.object({
  content: z.string().trim().min(1, 'Content is required').max(5000, 'Post content must be at most 5000 characters'),
  imageUrl: z.string().url('Invalid URL').optional().or(z.literal(''))
});

export const commentSchema = z.object({
  content: z.string().trim().min(1, 'Content is required').max(2000, 'Comment must be at most 2000 characters'),
  parentCommentId: z.string().nullable().optional()
});
