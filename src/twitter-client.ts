import { TwitterApi } from 'twitter-api-v2';
import { 
  Tweet, 
  User, 
  PostTweetInput, 
  GetTimelineInput, 
  SearchTweetsInput, 
  GetUserInfoInput, 
  ScheduleTweetInput, 
  ScheduledTweet 
} from './types/schemas.js';

export interface TwitterClientConfig {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  accessSecret: string;
  bearerToken?: string;
}

export class TwitterClientWrapper {
  private client: TwitterApi;
  private v2Client: TwitterApi;
  private scheduledTweets: Map<string, ScheduledTweet> = new Map();
  private timers: Map<string, NodeJS.Timeout> = new Map();

  constructor(config: TwitterClientConfig) {
    // OAuth 1.0a client for user actions
    this.client = new TwitterApi({
      appKey: config.apiKey,
      appSecret: config.apiSecret,
      accessToken: config.accessToken,
      accessSecret: config.accessSecret,
    });

    // Bearer token client for read operations (if available)
    if (config.bearerToken) {
      this.v2Client = new TwitterApi(config.bearerToken);
    } else {
      this.v2Client = this.client;
    }
  }

  /**
   * Post a new tweet
   */
  async postTweet(input: PostTweetInput): Promise<Tweet> {
    try {
      const tweetData: any = {
        text: input.text
      };

      if (input.reply_to) {
        tweetData.reply = { in_reply_to_tweet_id: input.reply_to };
      }

      if (input.media_ids && input.media_ids.length > 0) {
        tweetData.media = { media_ids: input.media_ids };
      }

      if (input.poll) {
        tweetData.poll = {
          options: input.poll.options,
          duration_minutes: input.poll.duration_minutes
        };
      }

      const tweet = await this.client.v2.tweet(tweetData);
      
      return {
        id: tweet.data.id,
        text: tweet.data.text,
        author_id: undefined, // Will be filled by a separate call if needed
        created_at: new Date().toISOString()
      };
    } catch (error) {
      throw new Error(`Failed to post tweet: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete a tweet
   */
  async deleteTweet(tweetId: string): Promise<boolean> {
    try {
      await this.client.v2.deleteTweet(tweetId);
      return true;
    } catch (error) {
      throw new Error(`Failed to delete tweet: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get tweet details
   */
  async getTweet(tweetId: string, includeMetrics = true): Promise<Tweet> {
    try {
      const tweetFields: any[] = ['created_at', 'author_id', 'entities'];
      if (includeMetrics) {
        tweetFields.push('public_metrics');
      }

      const tweet = await this.v2Client.v2.singleTweet(tweetId, {
        'tweet.fields': tweetFields as any
      });

      return {
        id: tweet.data.id,
        text: tweet.data.text,
        author_id: tweet.data.author_id,
        created_at: tweet.data.created_at,
        public_metrics: tweet.data.public_metrics,
        entities: tweet.data.entities
      };
    } catch (error) {
      throw new Error(`Failed to get tweet: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Retweet a tweet
   */
  async retweet(tweetId: string, quoteText?: string): Promise<Tweet> {
    try {
      if (quoteText) {
        // Quote tweet
        const tweet = await this.client.v2.tweet({
          text: quoteText,
          quote_tweet_id: tweetId
        });
        
        return {
          id: tweet.data.id,
          text: tweet.data.text,
          created_at: new Date().toISOString()
        };
      } else {
        // Simple retweet
        await this.client.v2.retweet(await this.getCurrentUserId(), tweetId);
        return await this.getTweet(tweetId);
      }
    } catch (error) {
      throw new Error(`Failed to retweet: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Like or unlike a tweet
   */
  async likeTweet(tweetId: string, action: 'like' | 'unlike' = 'like'): Promise<boolean> {
    try {
      const userId = await this.getCurrentUserId();
      
      if (action === 'like') {
        await this.client.v2.like(userId, tweetId);
      } else {
        await this.client.v2.unlike(userId, tweetId);
      }
      
      return true;
    } catch (error) {
      throw new Error(`Failed to ${action} tweet: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get user timeline
   */
  async getTimeline(input: GetTimelineInput): Promise<Tweet[]> {
    try {
      const userId = input.user_id || await this.getCurrentUserId();
      
      const timeline = await this.v2Client.v2.userTimeline(userId, {
        max_results: input.count,
        exclude: input.include_retweets ? undefined : ['retweets'],
        'tweet.fields': ['created_at', 'author_id', 'public_metrics', 'entities']
      });

      return timeline.data.data?.map(tweet => ({
        id: tweet.id,
        text: tweet.text,
        author_id: tweet.author_id,
        created_at: tweet.created_at,
        public_metrics: tweet.public_metrics,
        entities: tweet.entities
      })) || [];
    } catch (error) {
      throw new Error(`Failed to get timeline: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Search for tweets
   */
  async searchTweets(input: SearchTweetsInput): Promise<Tweet[]> {
    try {
      const results = await this.v2Client.v2.search(input.query, {
        max_results: input.count,
        'tweet.fields': ['created_at', 'author_id', 'public_metrics', 'entities']
      });

      return results.data.data?.map(tweet => ({
        id: tweet.id,
        text: tweet.text,
        author_id: tweet.author_id,
        created_at: tweet.created_at,
        public_metrics: tweet.public_metrics,
        entities: tweet.entities
      })) || [];
    } catch (error) {
      throw new Error(`Failed to search tweets: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(input: GetUserInfoInput): Promise<User> {
    try {
      let user;
      
      if (input.username) {
        user = await this.v2Client.v2.userByUsername(input.username, {
          'user.fields': ['created_at', 'description', 'public_metrics', 'verified', 'profile_image_url', 'url']
        });
      } else if (input.user_id) {
        user = await this.v2Client.v2.user(input.user_id, {
          'user.fields': ['created_at', 'description', 'public_metrics', 'verified', 'profile_image_url', 'url']
        });
      } else {
        throw new Error('Either username or user_id must be provided');
      }

      return {
        id: user.data.id,
        username: user.data.username,
        name: user.data.name,
        description: user.data.description,
        public_metrics: user.data.public_metrics ? {
          followers_count: user.data.public_metrics.followers_count || 0,
          following_count: user.data.public_metrics.following_count || 0,
          tweet_count: user.data.public_metrics.tweet_count || 0,
          listed_count: user.data.public_metrics.listed_count || 0
        } : undefined,
        verified: user.data.verified,
        created_at: user.data.created_at,
        profile_image_url: user.data.profile_image_url,
        url: user.data.url
      };
    } catch (error) {
      throw new Error(`Failed to get user info: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Follow or unfollow a user
   */
  async followUser(input: { username?: string; user_id?: string; action: 'follow' | 'unfollow' }): Promise<boolean> {
    try {
      let targetUserId: string;
      
      if (input.user_id) {
        targetUserId = input.user_id;
      } else if (input.username) {
        const user = await this.getUserInfo({ username: input.username });
        targetUserId = user.id;
      } else {
        throw new Error('Either username or user_id must be provided');
      }

      const currentUserId = await this.getCurrentUserId();
      
      if (input.action === 'follow') {
        await this.client.v2.follow(currentUserId, targetUserId);
      } else {
        await this.client.v2.unfollow(currentUserId, targetUserId);
      }
      
      return true;
    } catch (error) {
      throw new Error(`Failed to ${input.action} user: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Schedule a tweet for later posting
   */
  async scheduleTweet(input: ScheduleTweetInput): Promise<ScheduledTweet> {
    const id = `scheduled_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const scheduledTime = new Date(input.scheduled_time);
    const now = new Date();

    if (scheduledTime <= now) {
      throw new Error('Scheduled time must be in the future');
    }

    const scheduledTweet: ScheduledTweet = {
      id,
      text: input.text,
      scheduled_time: input.scheduled_time,
      created_at: now.toISOString(),
      status: 'pending',
      media_ids: input.media_ids,
      poll: input.poll ? {
        ...input.poll,
        duration_minutes: input.poll.duration_minutes || 1440
      } : undefined
    };

    // Store the scheduled tweet
    this.scheduledTweets.set(id, scheduledTweet);

    // Set up timer to post the tweet
    const delay = scheduledTime.getTime() - now.getTime();
    const timer = setTimeout(async () => {
      await this.executeScheduledTweet(id);
    }, delay);

    this.timers.set(id, timer);

    return scheduledTweet;
  }

  /**
   * List all scheduled tweets
   */
  async listScheduledTweets(): Promise<ScheduledTweet[]> {
    return Array.from(this.scheduledTweets.values());
  }

  /**
   * Cancel a scheduled tweet
   */
  async cancelScheduledTweet(id: string): Promise<boolean> {
    const scheduledTweet = this.scheduledTweets.get(id);
    if (!scheduledTweet) {
      throw new Error('Scheduled tweet not found');
    }

    if (scheduledTweet.status !== 'pending') {
      throw new Error('Can only cancel pending tweets');
    }

    // Clear the timer
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }

    // Update status
    scheduledTweet.status = 'cancelled';
    this.scheduledTweets.set(id, scheduledTweet);

    return true;
  }

  /**
   * Execute a scheduled tweet
   */
  private async executeScheduledTweet(id: string): Promise<void> {
    const scheduledTweet = this.scheduledTweets.get(id);
    if (!scheduledTweet) {
      return;
    }

    try {
      await this.postTweet({
        text: scheduledTweet.text,
        media_ids: scheduledTweet.media_ids,
        poll: scheduledTweet.poll
      });

      scheduledTweet.status = 'posted';
      this.scheduledTweets.set(id, scheduledTweet);
    } catch (error) {
      scheduledTweet.status = 'failed';
      this.scheduledTweets.set(id, scheduledTweet);
      console.error(`Failed to post scheduled tweet ${id}:`, error);
    } finally {
      this.timers.delete(id);
    }
  }

  /**
   * Get current user ID
   */
  private async getCurrentUserId(): Promise<string> {
    try {
      const me = await this.client.v2.me();
      return me.data.id;
    } catch (error) {
      throw new Error(`Failed to get current user ID: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get mentions for the authenticated user
   */
  async getMentions(count = 20): Promise<Tweet[]> {
    try {
      const userId = await this.getCurrentUserId();
      const mentions = await this.v2Client.v2.userMentionTimeline(userId, {
        max_results: count,
        'tweet.fields': ['created_at', 'author_id', 'public_metrics', 'entities']
      });

      return mentions.data.data?.map(tweet => ({
        id: tweet.id,
        text: tweet.text,
        author_id: tweet.author_id,
        created_at: tweet.created_at,
        public_metrics: tweet.public_metrics,
        entities: tweet.entities
      })) || [];
    } catch (error) {
      throw new Error(`Failed to get mentions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}