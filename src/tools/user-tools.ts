import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { TwitterClientWrapper } from '../twitter-client.js';
import {
  GetUserInfoInputSchema,
  FollowUserInputSchema,
  GetUserInfoInput,
  FollowUserInput
} from '../types/schemas.js';
import { z } from 'zod';

// Schema for getting followers
const GetFollowersInputSchema = {
  user_id: z.string().optional().describe("User ID to get followers for (defaults to authenticated user)"),
  count: z.number().min(1).max(1000).default(100).describe("Number of followers to retrieve")
};

type GetFollowersInput = {
  user_id?: string;
  count?: number;
};

export function registerUserTools(server: McpServer, twitterClient: TwitterClientWrapper) {
  // Get user information
  server.registerTool(
    'get_user_info',
    {
      title: 'Get User Info',
      description: 'Get detailed information about a user',
      inputSchema: GetUserInfoInputSchema
    },
    async (input: GetUserInfoInput): Promise<CallToolResult> => {
      try {
        const user = await twitterClient.getUserInfo(input);
        
        let userInfo = `👤 **User Profile**

🆔 **ID:** ${user.id}
👤 **Username:** @${user.username}
📝 **Display Name:** ${user.name}`;

        if (user.description) {
          userInfo += `\n📋 **Bio:** ${user.description}`;
        }

        if (user.public_metrics) {
          userInfo += `

📊 **Statistics:**
👥 **Followers:** ${user.public_metrics.followers_count.toLocaleString()}
👤 **Following:** ${user.public_metrics.following_count.toLocaleString()}
📝 **Tweets:** ${user.public_metrics.tweet_count.toLocaleString()}
📋 **Listed:** ${user.public_metrics.listed_count.toLocaleString()}`;
        }

        if (user.verified) {
          userInfo += `\n✅ **Verified Account**`;
        }

        if (user.created_at) {
          userInfo += `\n📅 **Joined:** ${new Date(user.created_at).toLocaleDateString()}`;
        }

        if (user.url) {
          userInfo += `\n🔗 **Website:** ${user.url}`;
        }

        return {
          content: [
            {
              type: 'text',
              text: userInfo
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error getting user info: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );

  // Follow/Unfollow user
  server.registerTool(
    'follow_user',
    {
      title: 'Follow User',
      description: 'Follow or unfollow a user',
      inputSchema: FollowUserInputSchema
    },
    async (input: FollowUserInput): Promise<CallToolResult> => {
      try {
        const success = await twitterClient.followUser({
          ...input,
          action: input.action || 'follow'
        });
        
        const identifier = input.username ? `@${input.username}` : input.user_id || 'user';
        const action = input.action === 'follow' ? 'Following' : 'Unfollowed';
        
        return {
          content: [
            {
              type: 'text',
              text: success ? 
                `✅ ${action} ${identifier} successfully!` :
                `❌ Failed to ${input.action} ${identifier}`
            }
          ]
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error ${input.action}ing user: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ],
          isError: true
        };
      }
    }
  );
}