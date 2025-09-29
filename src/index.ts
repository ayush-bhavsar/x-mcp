import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { TwitterClientWrapper, TwitterClientConfig } from './twitter-client.js';
import { registerTweetTools } from './tools/tweet-tools.js';
import { registerTimelineTools } from './tools/timeline-tools.js';
import { registerUserTools } from './tools/user-tools.js';
import { registerSchedulingTools } from './tools/scheduling-tools.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * X MCP Server
 * 
 * A Model Context Protocol server for automated X (Twitter) posting and management.
 * Provides tools for tweeting, scheduling, user management, and timeline access.
 */
class XMcpServer {
  private server: McpServer;
  private twitterClient: TwitterClientWrapper;

  constructor() {
    // Initialize MCP server
    this.server = new McpServer({
      name: 'x-mcp-server',
      version: '1.0.0',
      description: 'MCP server for automated X (Twitter) posting and management',
    }, {
      capabilities: {
        tools: {}
      }
    });

    // Initialize Twitter client
    const config = this.getTwitterConfig();
    this.twitterClient = new TwitterClientWrapper(config);

    // Register all tool categories
    this.registerTools();
  }

  /**
   * Get Twitter API configuration from environment variables
   */
  private getTwitterConfig(): TwitterClientConfig {
    const config: TwitterClientConfig = {
      apiKey: process.env.TWITTER_API_KEY || '',
      apiSecret: process.env.TWITTER_API_SECRET || '',
      accessToken: process.env.TWITTER_ACCESS_TOKEN || '',
      accessSecret: process.env.TWITTER_ACCESS_SECRET || '',
      bearerToken: process.env.TWITTER_BEARER_TOKEN
    };

    // Validate required credentials
    if (!config.apiKey || !config.apiSecret || !config.accessToken || !config.accessSecret) {
      throw new Error(
        'Missing required Twitter API credentials. Please set TWITTER_API_KEY, TWITTER_API_SECRET, ' +
        'TWITTER_ACCESS_TOKEN, and TWITTER_ACCESS_SECRET in your environment variables.'
      );
    }

    return config;
  }

  /**
   * Register all MCP tools
   */
  private registerTools(): void {
    // Register tweet management tools
    registerTweetTools(this.server, this.twitterClient);
    
    // Register timeline and search tools
    registerTimelineTools(this.server, this.twitterClient);
    
    // Register user management tools
    registerUserTools(this.server, this.twitterClient);
    
    // Register scheduling tools
    registerSchedulingTools(this.server, this.twitterClient);

    // Add a server info tool
    this.server.registerTool(
      'server_info',
      {
        title: 'Server Info',
        description: 'Get information about the X MCP server and available tools'
      },
      async (): Promise<any> => {
        return {
          content: [
            {
              type: 'text',
              text: `🚀 **X MCP Server v1.0.0**

📝 **Description:** MCP server for automated X (Twitter) posting and management

🛠️ **Available Tool Categories:**

**Tweet Management:**
• post_tweet - Post new tweets with text, media, and polls
• delete_tweet - Delete tweets by ID
• get_tweet - Get detailed tweet information
• retweet - Retweet or quote tweet posts
• like_tweet - Like or unlike tweets

**Timeline & Search:**
• get_timeline - Get user timeline tweets
• search_tweets - Search for tweets using query terms
• get_mentions - Get tweets that mention you

**User Management:**
• get_user_info - Get detailed user profile information
• follow_user - Follow or unfollow users

**Scheduling:**
• schedule_tweet - Schedule tweets for future posting
• list_scheduled - List all scheduled tweets
• cancel_scheduled - Cancel pending scheduled tweets

**Server:**
• server_info - This tool (server information)

💡 **Tips:**
- Use proper Twitter API credentials in your .env file
- Respect rate limits (built-in protection included)
- Scheduled tweets are stored in memory (restart clears them)
- All times are in ISO format (e.g., "2024-01-01T12:00:00Z")`
            }
          ]
        };
      }
    );
  }

  /**
   * Start the MCP server
   */
  async start(): Promise<void> {
    try {
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      console.error('X MCP Server is running on stdio...');
    } catch (error) {
      console.error('Failed to start X MCP Server:', error);
      process.exit(1);
    }
  }
}

/**
 * Main function - start the server
 */
async function main(): Promise<void> {
  try {
    const server = new XMcpServer();
    await server.start();
  } catch (error) {
    console.error('Error initializing X MCP Server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.error('Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.error('Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

// Start the server if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}