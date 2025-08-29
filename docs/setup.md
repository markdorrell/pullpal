# Setup Guide for PullPal

This guide will walk you through setting up PullPal for your GitHub repositories.

## Creating a GitHub App

1. Go to your GitHub account settings and navigate to "Developer settings" > "GitHub Apps" > "New GitHub App"

2. Fill in the following details:
   - **GitHub App name**: PullPal (or your preferred name)
   - **Homepage URL**: Your repository URL or website
   - **Webhook URL**: The URL where GitHub will send webhook events (this will be the URL of your deployed service)
   - **Webhook secret**: Generate a random string and save it safely

3. Set the following permissions:
   - **Repository permissions**:
     - **Contents**: Read
     - **Metadata**: Read
     - **Pull requests**: Read & write
     - **Issues**: Read & write
     - **Commit statuses**: Read & write

4. Subscribe to the following events:
   - **Pull request**
   - **Pull request review**
   - **Issue comment**

5. Create the GitHub App, then:
   - Generate a private key and download it
   - Note your GitHub App ID
   - Install the app on your repositories

## Environment Configuration

Create a `.env` file in the root directory with the following variables (see example.env for a template):

```
NODE_ENV=production
GITHUB_APP_ID=your_github_app_id
GITHUB_APP_INSTALLATION_ID=your_github_app_installation_id
OPEN_AI_SECRET=your_openai_api_key (if using OpenAI)
CLAUDE_API_KEY=your_claude_api_key (if using Claude)
```

## Deployment Options

### Local Development
1. Clone the repository
2. Install dependencies: `npm install`
3. Configure your `.env` file
4. Run the service: `npm start`

### Docker Deployment
A Dockerfile is provided for containerized deployment:

```bash
docker build -t pullpal .
docker run -p 3000:3000 --env-file .env pullpal
```

### Cloud Deployment
PullPal can be deployed to various cloud providers or platforms:

1. Deploy as a containerized application using the provided Dockerfile
2. Set up the required environment variables in your hosting environment
3. Ensure your GitHub App webhooks are configured correctly

## Custom Configurations

### User Authorization
The default setup uses a user authorization list. To modify who can use the service, edit `settings/users.json`.

### Language Support
The service supports all languages recognized by the AI models. No specific configuration is needed.

## Troubleshooting

### Common Issues
- **Missing Permissions**: Ensure your GitHub App has the correct permissions
- **Webhook Delivery Failures**: Check your webhook URL and server logs
- **API Rate Limits**: Monitor your usage of GitHub and AI provider APIs

For more help, open an issue on the GitHub repository.
