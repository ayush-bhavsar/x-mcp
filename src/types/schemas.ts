import { z } from 'zod';

// Tweet-related schemas
export const TweetSchema = z.object({
  id: z.string(),
  text: z.string(),
  author_id: z.string().optional(),
  created_at: z.string().optional(),
  public_metrics: z.object({
    retweet_count: z.number(),
    like_count: z.number(),
    reply_count: z.number(),
    quote_count: z.number()
  }).optional(),
  entities: z.object({
    urls: z.array(z.object({
      start: z.number(),
      end: z.number(),
      url: z.string(),
      expanded_url: z.string(),
      display_url: z.string()
    })).optional(),
    hashtags: z.array(z.object({
      start: z.number(),
      end: z.number(),
      tag: z.string()
    })).optional(),
    mentions: z.array(z.object({
      start: z.number(),
      end: z.number(),
      username: z.string(),
      id: z.string()
    })).optional()
  }).optional()
});

// User-related schemas
export const UserSchema = z.object({
  id: z.string(),
  username: z.string(),
  name: z.string(),
  description: z.string().optional(),
  public_metrics: z.object({
    followers_count: z.number(),
    following_count: z.number(),
    tweet_count: z.number(),
    listed_count: z.number()
  }).optional(),
  verified: z.boolean().optional(),
  created_at: z.string().optional(),
  profile_image_url: z.string().optional(),
  url: z.string().optional()
});

// Input schemas for tools
export const PostTweetInputSchema = {
  text: z.string().max(280, "Tweet must be 280 characters or less"),
  reply_to: z.string().optional().describe("ID of tweet to reply to"),
  media_ids: z.array(z.string()).optional().describe("Array of media IDs to attach"),
  poll: z.object({
    options: z.array(z.string()).min(2).max(4),
    duration_minutes: z.number().min(5).max(10080).default(1440)
  }).optional().describe("Poll options and duration")
};

export const DeleteTweetInputSchema = {
  tweet_id: z.string().describe("ID of the tweet to delete")
};

export const GetTweetInputSchema = {
  tweet_id: z.string().describe("ID of the tweet to retrieve"),
  include_metrics: z.boolean().default(true).describe("Include engagement metrics")
};

export const RetweetInputSchema = {
  tweet_id: z.string().describe("ID of the tweet to retweet"),
  quote_text: z.string().optional().describe("Text for quote tweet")
};

export const LikeTweetInputSchema = {
  tweet_id: z.string().describe("ID of the tweet to like/unlike"),
  action: z.enum(['like', 'unlike']).default('like')
};

export const GetTimelineInputSchema = {
  user_id: z.string().optional().describe("User ID (defaults to authenticated user)"),
  count: z.number().min(1).max(200).default(20).describe("Number of tweets to retrieve"),
  include_retweets: z.boolean().default(true),
  include_replies: z.boolean().default(false)
};

export const SearchTweetsInputSchema = {
  query: z.string().describe("Search query (supports Twitter search operators)"),
  count: z.number().min(1).max(100).default(20),
  result_type: z.enum(['recent', 'popular', 'mixed']).default('recent')
};

export const GetUserInfoInputSchema = {
  username: z.string().optional().describe("Username to look up"),
  user_id: z.string().optional().describe("User ID to look up")
};

export const FollowUserInputSchema = {
  username: z.string().optional().describe("Username to follow/unfollow"),
  user_id: z.string().optional().describe("User ID to follow/unfollow"),
  action: z.enum(['follow', 'unfollow']).default('follow')
};

export const ScheduleTweetInputSchema = {
  text: z.string().max(280, "Tweet must be 280 characters or less"),
  scheduled_time: z.string().describe("ISO timestamp for when to post the tweet"),
  media_ids: z.array(z.string()).optional(),
  poll: z.object({
    options: z.array(z.string()).min(2).max(4),
    duration_minutes: z.number().min(5).max(10080).default(1440)
  }).optional()
};

// Scheduled tweet schema
export const ScheduledTweetSchema = z.object({
  id: z.string(),
  text: z.string(),
  scheduled_time: z.string(),
  created_at: z.string(),
  status: z.enum(['pending', 'posted', 'failed', 'cancelled']),
  media_ids: z.array(z.string()).optional(),
  poll: z.object({
    options: z.array(z.string()),
    duration_minutes: z.number()
  }).optional()
});

// Type exports
export type Tweet = z.infer<typeof TweetSchema>;
export type User = z.infer<typeof UserSchema>;
export type ScheduledTweet = z.infer<typeof ScheduledTweetSchema>;

// Manual type definitions for input schemas
export type PostTweetInput = {
  text: string;
  reply_to?: string;
  media_ids?: string[];
  poll?: {
    options: string[];
    duration_minutes?: number;
  };
};

export type DeleteTweetInput = {
  tweet_id: string;
};

export type GetTweetInput = {
  tweet_id: string;
  include_metrics?: boolean;
};

export type RetweetInput = {
  tweet_id: string;
  quote_text?: string;
};

export type LikeTweetInput = {
  tweet_id: string;
  action?: 'like' | 'unlike';
};

export type GetTimelineInput = {
  user_id?: string;
  count?: number;
  include_retweets?: boolean;
  include_replies?: boolean;
};

export type SearchTweetsInput = {
  query: string;
  count?: number;
  result_type?: 'recent' | 'popular' | 'mixed';
};

export type GetUserInfoInput = {
  username?: string;
  user_id?: string;
};

export type FollowUserInput = {
  username?: string;
  user_id?: string;
  action?: 'follow' | 'unfollow';
};

export type ScheduleTweetInput = {
  text: string;
  scheduled_time: string;
  media_ids?: string[];
  poll?: {
    options: string[];
    duration_minutes?: number;
  };
};