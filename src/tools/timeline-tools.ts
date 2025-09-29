import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { TwitterClientWrapper } from '../twitter-client.js';
import {
  GetTimelineInputSchema,
  SearchTweetsInputSchema,
  GetTimelineInput,
  SearchTweetsInput
} from '../types/schemas.js';
import { z } from 'zod';

// Schema for get mentions
const GetMentionsInputSchema = {
  count: z.number().min(1).max(200).default(20).describe("Number of mentions to retrieve")
};

type GetMentionsInput = {
  count?: number;
};

export function registerTimelineTools(server: McpServer, twitterClient: TwitterClientWrapper) {
  // Get user timeline
  server.registerTool(
    'get_timeline',
    {
      title: 'Get Timeline',
      description: 'Get tweets from a user timeline',
      inputSchema: GetTimelineInputSchema
    },
    async (input: GetTimelineInput): Promise<CallToolResult> => {
      try {
        const tweets = await twitterClient.getTimeline(input);
        
        if (tweets.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: '📭 No tweets found in timeline'
              }
            ]
          };
        }

        const timelineText = tweets.map((tweet, index) => {
          let tweetText = `**${index + 1}.** 🆔 ${tweet.id}
📝 ${tweet.text}
📅 ${new Date(tweet.created_at || '').toLocaleString()}`;

          if (tweet.public_metrics) {
            tweetText += `
📊 ❤️ ${tweet.public_metrics.like_count} | 🔄 ${tweet.public_metrics.retweet_count} | 💬 ${tweet.public_metrics.reply_count}`;
          }

          return tweetText;
        }).join('\n\n---\n\n');

        return {
          content: [
            {
              type: 'text',
              text: `📱 **Timeline (${tweets.length} tweets)**\n\n${timelineText}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error getting timeline: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // Search tweets
  server.registerTool(
    'search_tweets',
    {
      title: 'Search Tweets',
      description: 'Search for tweets using query terms',
      inputSchema: SearchTweetsInputSchema
    },
    async (input: SearchTweetsInput): Promise<CallToolResult> => {
      try {
        const tweets = await twitterClient.searchTweets(input);
        
        if (tweets.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: `🔍 No tweets found for query: "${input.query}"`
              }
            ]
          };
        }

        const searchResults = tweets.map((tweet, index) => {
          let tweetText = `**${index + 1}.** 🆔 ${tweet.id}
👤 Author: ${tweet.author_id}
📝 ${tweet.text}
📅 ${new Date(tweet.created_at || '').toLocaleString()}`;

          if (tweet.public_metrics) {
            tweetText += `
📊 ❤️ ${tweet.public_metrics.like_count} | 🔄 ${tweet.public_metrics.retweet_count} | 💬 ${tweet.public_metrics.reply_count}`;
          }

          return tweetText;
        }).join('\n\n---\n\n');

        return {
          content: [
            {
              type: 'text',
              text: `🔍 **Search Results for "${input.query}" (${tweets.length} tweets)**\n\n${searchResults}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error searching tweets: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // Get mentions
  server.registerTool(
    'get_mentions',
    {
      title: 'Get Mentions',
      description: 'Get tweets that mention the authenticated user',
      inputSchema: GetMentionsInputSchema
    },
    async (input: GetMentionsInput): Promise<CallToolResult> => {
      try {
        const mentions = await twitterClient.getMentions(input.count);
        
        if (mentions.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: '📭 No mentions found'
              }
            ]
          };
        }

        const mentionsText = mentions.map((tweet, index) => {
          let tweetText = `**${index + 1}.** 🆔 ${tweet.id}
👤 From: ${tweet.author_id}
📝 ${tweet.text}
📅 ${new Date(tweet.created_at || '').toLocaleString()}`;

          if (tweet.public_metrics) {
            tweetText += `
📊 ❤️ ${tweet.public_metrics.like_count} | 🔄 ${tweet.public_metrics.retweet_count} | 💬 ${tweet.public_metrics.reply_count}`;
          }

          return tweetText;
        }).join('\n\n---\n\n');

        return {
          content: [
            {
              type: 'text',
              text: `🔔 **Mentions (${mentions.length} tweets)**\n\n${mentionsText}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error getting mentions: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );
}