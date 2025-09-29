import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { TwitterClientWrapper } from '../twitter-client.js';
import {
  ScheduleTweetInputSchema,
  ScheduleTweetInput
} from '../types/schemas.js';
import { z } from 'zod';

// Schema for listing scheduled tweets
const ListScheduledInputSchema = {
  status: z.enum(['pending', 'posted', 'failed', 'cancelled', 'all']).default('all')
    .describe("Filter scheduled tweets by status")
};

// Schema for canceling scheduled tweet
const CancelScheduledInputSchema = {
  id: z.string().describe("ID of the scheduled tweet to cancel")
};

type ListScheduledInput = {
  status?: 'pending' | 'posted' | 'failed' | 'cancelled' | 'all';
};

type CancelScheduledInput = {
  id: string;
};

export function registerSchedulingTools(server: McpServer, twitterClient: TwitterClientWrapper) {
  // Schedule a tweet
  server.registerTool(
    'schedule_tweet',
    {
      title: 'Schedule Tweet',
      description: 'Schedule a tweet to be posted at a future time',
      inputSchema: ScheduleTweetInputSchema
    },
    async (input: ScheduleTweetInput): Promise<CallToolResult> => {
      try {
        const scheduledTweet = await twitterClient.scheduleTweet(input);
        
        return {
          content: [
            {
              type: 'text',
              text: `⏰ Tweet scheduled successfully!

🆔 **Schedule ID:** ${scheduledTweet.id}
📝 **Text:** ${scheduledTweet.text}
📅 **Scheduled for:** ${new Date(scheduledTweet.scheduled_time).toLocaleString()}
✅ **Status:** ${scheduledTweet.status}

The tweet will be automatically posted at the scheduled time.`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error scheduling tweet: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // List scheduled tweets
  server.registerTool(
    'list_scheduled',
    {
      title: 'List Scheduled Tweets',
      description: 'List all scheduled tweets with optional status filter',
      inputSchema: ListScheduledInputSchema
    },
    async (input: ListScheduledInput): Promise<CallToolResult> => {
      try {
        const allScheduled = await twitterClient.listScheduledTweets();
        
        // Filter by status if not 'all'
        const filterStatus = input.status || 'all';
        const filteredTweets = filterStatus === 'all' ? 
          allScheduled : 
          allScheduled.filter(tweet => tweet.status === filterStatus);

        if (filteredTweets.length === 0) {
          const statusText = filterStatus === 'all' ? '' : ` with status '${filterStatus}'`;
          return {
            content: [
              {
                type: 'text',
                text: `📭 No scheduled tweets found${statusText}`
              }
            ]
          };
        }

        const scheduledList = filteredTweets.map((tweet, index) => {
          const statusEmoji = {
            pending: '⏳',
            posted: '✅',
            failed: '❌',
            cancelled: '🚫'
          }[tweet.status] || '❓';

          let tweetInfo = `**${index + 1}.** ${statusEmoji} **${tweet.status.toUpperCase()}**
🆔 ID: ${tweet.id}
📝 Text: ${tweet.text}
📅 Scheduled: ${new Date(tweet.scheduled_time).toLocaleString()}
🕒 Created: ${new Date(tweet.created_at).toLocaleString()}`;

          if (tweet.media_ids && tweet.media_ids.length > 0) {
            tweetInfo += `\n📎 Media: ${tweet.media_ids.length} file(s)`;
          }

          if (tweet.poll) {
            tweetInfo += `\n📊 Poll: ${tweet.poll.options.length} options, ${tweet.poll.duration_minutes}min`;
          }

          return tweetInfo;
        }).join('\n\n---\n\n');

        const statusText = (input.status || 'all') === 'all' ? 'All' : (input.status || 'all').charAt(0).toUpperCase() + (input.status || 'all').slice(1);
        
        return {
          content: [
            {
              type: 'text',
              text: `⏰ **${statusText} Scheduled Tweets (${filteredTweets.length})**\n\n${scheduledList}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error listing scheduled tweets: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // Cancel scheduled tweet
  server.registerTool(
    'cancel_scheduled',
    {
      title: 'Cancel Scheduled Tweet',
      description: 'Cancel a pending scheduled tweet',
      inputSchema: CancelScheduledInputSchema
    },
    async (input: CancelScheduledInput): Promise<CallToolResult> => {
      try {
        const success = await twitterClient.cancelScheduledTweet(input.id);
        
        return {
          content: [
            {
              type: 'text',
              text: success ? 
                `✅ Scheduled tweet ${input.id} cancelled successfully!` :
                `❌ Failed to cancel scheduled tweet ${input.id}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error cancelling scheduled tweet: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );
}