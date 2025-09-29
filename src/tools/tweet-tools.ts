import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { TwitterClientWrapper } from '../twitter-client.js';
import {
  PostTweetInputSchema,
  DeleteTweetInputSchema,
  GetTweetInputSchema,
  RetweetInputSchema,
  LikeTweetInputSchema,
  PostTweetInput,
  DeleteTweetInput,
  GetTweetInput,
  RetweetInput,
  LikeTweetInput
} from '../types/schemas.js';

export function registerTweetTools(server: McpServer, twitterClient: TwitterClientWrapper) {
  // Post a new tweet
  server.registerTool(
    'post_tweet',
    {
      title: 'Post Tweet',
      description: 'Post a new tweet to X (Twitter)',
      inputSchema: PostTweetInputSchema
    },
    async (input: PostTweetInput): Promise<CallToolResult> => {
      try {
        const tweet = await twitterClient.postTweet(input);
        
        return {
          content: [
            {
              type: 'text',
              text: `✅ Tweet posted successfully!
              
📝 **Text:** ${tweet.text}
🆔 **ID:** ${tweet.id}
📅 **Posted:** ${new Date(tweet.created_at || '').toLocaleString()}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error posting tweet: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // Delete a tweet
  server.registerTool(
    'delete_tweet',
    {
      title: 'Delete Tweet',
      description: 'Delete a tweet by ID',
      inputSchema: DeleteTweetInputSchema
    },
    async (input: DeleteTweetInput): Promise<CallToolResult> => {
      try {
        const success = await twitterClient.deleteTweet(input.tweet_id);
        
        return {
          content: [
            {
              type: 'text',
              text: success ? 
                `✅ Tweet ${input.tweet_id} deleted successfully!` :
                `❌ Failed to delete tweet ${input.tweet_id}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error deleting tweet: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // Get tweet details
  server.registerTool(
    'get_tweet',
    {
      title: 'Get Tweet',
      description: 'Get details of a specific tweet',
      inputSchema: GetTweetInputSchema
    },
    async (input: GetTweetInput): Promise<CallToolResult> => {
      try {
        const tweet = await twitterClient.getTweet(input.tweet_id, input.include_metrics);
        
        let content = `📝 **Tweet Details**

🆔 **ID:** ${tweet.id}
📝 **Text:** ${tweet.text}
👤 **Author ID:** ${tweet.author_id || 'Unknown'}
📅 **Created:** ${new Date(tweet.created_at || '').toLocaleString()}`;

        if (tweet.public_metrics) {
          content += `

📊 **Engagement Metrics:**
❤️ **Likes:** ${tweet.public_metrics.like_count}
🔄 **Retweets:** ${tweet.public_metrics.retweet_count}
💬 **Replies:** ${tweet.public_metrics.reply_count}
📊 **Quotes:** ${tweet.public_metrics.quote_count}`;
        }

        if (tweet.entities?.hashtags?.length) {
          content += `

🏷️ **Hashtags:** ${tweet.entities.hashtags.map(h => `#${h.tag}`).join(', ')}`;
        }

        if (tweet.entities?.mentions?.length) {
          content += `

👥 **Mentions:** ${tweet.entities.mentions.map(m => `@${m.username}`).join(', ')}`;
        }

        return {
          content: [
            {
              type: 'text',
              text: content
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error getting tweet: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // Retweet
  server.registerTool(
    'retweet',
    {
      title: 'Retweet',
      description: 'Retweet or quote tweet a post',
      inputSchema: RetweetInputSchema
    },
    async (input: RetweetInput): Promise<CallToolResult> => {
      try {
        const tweet = await twitterClient.retweet(input.tweet_id, input.quote_text);
        
        const action = input.quote_text ? 'Quote tweet' : 'Retweet';
        
        return {
          content: [
            {
              type: 'text',
              text: `✅ ${action} successful!
              
🆔 **Tweet ID:** ${tweet.id}
${input.quote_text ? `📝 **Quote Text:** ${input.quote_text}` : ''}
📅 **Posted:** ${new Date(tweet.created_at || '').toLocaleString()}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error retweeting: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // Like/Unlike tweet
  server.registerTool(
    'like_tweet',
    {
      title: 'Like Tweet',
      description: 'Like or unlike a tweet',
      inputSchema: LikeTweetInputSchema
    },
    async (input: LikeTweetInput): Promise<CallToolResult> => {
      try {
        const success = await twitterClient.likeTweet(input.tweet_id, input.action);
        
        const actionText = input.action === 'like' ? 'liked' : 'unliked';
        
        return {
          content: [
            {
              type: 'text',
              text: success ? 
                `✅ Tweet ${actionText} successfully!` :
                `❌ Failed to ${input.action} tweet`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error ${input.action}ing tweet: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );
}