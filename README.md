# X MCP Server

An MCP (Model Context Protocol) server that provides automated X (Twitter) posting and management capabilities.

## Features

- **Tweet Posting**: Send tweets with text, images, and polls
- **Tweet Management**: Delete, retweet, and like tweets
- **User Information**: Get user profiles and follower counts
- **Timeline Access**: Fetch tweets from timelines
- **Search**: Search for tweets and users
- **Scheduling**: Schedule tweets for future posting
- **Analytics**: Get tweet engagement metrics

## Setup

### 1. Get X API Credentials

1. Go to [X Developer Portal](https://developer.twitter.com/)
2. Create a new app or use an existing one
3. Generate API keys and tokens:
   - API Key & Secret
   - Access Token & Secret
   - Bearer Token (optional)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

Copy `.env.example` to `.env` and add your API credentials:

```bash
cp .env.example .env
```

Edit `.env` with your actual Twitter API credentials:

```env
TWITTER_API_KEY=your_actual_api_key
TWITTER_API_SECRET=your_actual_api_secret  
TWITTER_ACCESS_TOKEN=your_actual_access_token
TWITTER_ACCESS_SECRET=your_actual_access_secret
TWITTER_BEARER_TOKEN=your_actual_bearer_token  # Optional
```

**How to get Twitter API credentials:**

1. Go to [Twitter Developer Portal](https://developer.twitter.com/)
2. Apply for a developer account if you don't have one
3. Create a new app or use an existing one
4. Navigate to the "Keys and Tokens" tab
5. Generate/copy the following:
   - **API Key & Secret** (Consumer Keys)
   - **Access Token & Secret** (Authentication Tokens)
   - **Bearer Token** (Optional, for read-only operations)

### 4. Build the Project

```bash
npm run build
```

## Usage

### As MCP Server (Recommended)

1. Build the project: `npm run build`
2. The server will be available at `node dist/index.js`
3. Configure your MCP client to connect using the `mcp.json` configuration

### As Standalone Server (HTTP)

Run in development mode:
```bash
npm run dev
```

Or build and run:
```bash
npm run build
npm start
```

## MCP Tools

The server provides the following MCP tools:

### Tweet Management
- `post_tweet`: Post a new tweet
- `delete_tweet`: Delete a tweet
- `get_tweet`: Get tweet details
- `retweet`: Retweet a tweet
- `like_tweet`: Like/unlike a tweet

### Timeline & Search
- `get_timeline`: Get user timeline
- `search_tweets`: Search for tweets
- `get_mentions`: Get mentions

### User Management
- `get_user_info`: Get user profile information
- `follow_user`: Follow/unfollow users
- `get_followers`: Get follower list

### Scheduling
- `schedule_tweet`: Schedule a tweet for later
- `list_scheduled`: List scheduled tweets
- `cancel_scheduled`: Cancel scheduled tweet

## Configuration

### MCP Client Configuration

Add to your MCP client's `mcp.json`:

```json
{
  "servers": {
    "x-mcp-server": {
      "type": "stdio",
      "command": "node",
      "args": ["path/to/x-mcp/dist/index.js"]
    }
  }
}
```

## API Reference

### Authentication

The server supports multiple authentication methods:
- OAuth 1.0a (recommended for user actions)
- OAuth 2.0 (for app-only access)
- Bearer Token (for read-only access)

### Rate Limiting

The server includes built-in rate limiting to comply with X API limits:
- 300 tweets per 3-hour window
- 2,400 API requests per 15-minute window
- Automatic retry with exponential backoff

## Error Handling

The server provides detailed error messages and handles common X API errors:
- Rate limiting
- Authentication failures
- Invalid tweet content
- Network issues

## Development

### Project Structure

```
src/
├── index.ts          # Main server entry point
├── twitter-client.ts # X API client wrapper
├── tools/           # MCP tool implementations
├── types/           # TypeScript type definitions
└── utils/           # Utility functions
```

### Adding New Tools

1. Create a new tool file in `src/tools/`
2. Implement the tool using the MCP SDK
3. Register the tool in `src/index.ts`

## Example Usage

Once your MCP server is running and connected to a client, you can use it like this:

### Basic Tweet Operations

```javascript
// Post a simple tweet
await callTool("post_tweet", {
  text: "Hello from my MCP server! 🤖 #automation"
});

// Post a tweet with a poll
await callTool("post_tweet", {
  text: "What's your favorite programming language?",
  poll: {
    options: ["JavaScript", "Python", "TypeScript", "Go"],
    duration_minutes: 1440  // 24 hours
  }
});

// Get tweet details
await callTool("get_tweet", {
  tweet_id: "1234567890123456789",
  include_metrics: true
});
```

### User and Timeline Management

```javascript
// Get user information
await callTool("get_user_info", {
  username: "elonmusk"
});

// Get your timeline
await callTool("get_timeline", {
  count: 10,
  include_retweets: true
});

// Search for tweets
await callTool("search_tweets", {
  query: "MCP OR \"Model Context Protocol\"",
  count: 20,
  result_type: "recent"
});
```

### Scheduling

```javascript
// Schedule a tweet for later
await callTool("schedule_tweet", {
  text: "Good morning! Starting my day with some coding ☕️",
  scheduled_time: "2024-01-01T09:00:00Z"
});

// List scheduled tweets
await callTool("list_scheduled", {
  status: "pending"
});
```

## Troubleshooting

### Common Issues

1. **"Missing required Twitter API credentials"**
   - Make sure your `.env` file contains all required credentials
   - Verify credentials are correct by testing them directly with Twitter API

2. **Rate limiting errors**
   - The server includes automatic rate limiting protection
   - Wait for the rate limit window to reset (usually 15 minutes)

3. **Authentication failures**
   - Check that your app has the required permissions (Read, Write, Direct Messages)
   - Verify that your access tokens are not expired

4. **"Error posting tweet"**
   - Check tweet length (280 character limit)
   - Ensure no duplicate content (Twitter prevents identical tweets)
   - Verify media IDs are valid if attaching media

## License

MIT License