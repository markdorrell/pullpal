import { getConfig } from "../tools/secrets.js";

// Define types for AWS SDK components
type BedrockRuntimeClientType = any;
type InvokeModelCommandType = any;
type ValidationExceptionType = any;

// Conditionally import AWS SDK
let BedrockRuntimeClient: BedrockRuntimeClientType | null = null;
let InvokeModelCommand: InvokeModelCommandType | null = null; 
let ValidationException: ValidationExceptionType | null = null;

interface AwsImportResult {
  BedrockRuntimeClient: BedrockRuntimeClientType | null;
  InvokeModelCommand: InvokeModelCommandType | null;
  ValidationException: ValidationExceptionType | null;
}

// Avoid using top-level await which causes issues with Jest
const loadAwsSDK = async (): Promise<AwsImportResult> => {
  try {
    const module = await import("@aws-sdk/client-bedrock-runtime");
    return {
      BedrockRuntimeClient: module.BedrockRuntimeClient,
      InvokeModelCommand: module.InvokeModelCommand,
      ValidationException: module.ValidationException
    };
  } catch (error) {
    console.warn("AWS Bedrock SDK not available. To use Claude with AWS Bedrock, install @aws-sdk/client-bedrock-runtime");
    return { 
      BedrockRuntimeClient: null,
      InvokeModelCommand: null,
      ValidationException: null
    };
  }
};

const DEFAULT_MODEL_ID = "us.anthropic.claude-3-7-sonnet-20250219-v1:0";

const errors = {
    ValidationException,
};

// Types for the Claude API
interface Message {
  role: string;
  content: any;
}

interface ChatResponse {
  system: any;
  user: Message;
}

interface DirectClaudeParams {
  system: any;
  user: Message;
  apiKey: string;
}

interface BedrockClaudeParams {
  system: any;
  user: Message;
}

interface AnthropicResponse {
  content: Array<{text: string}>;
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
}

async function generateChatResponse({ system, user }: ChatResponse): Promise<string> {
    // Check for direct Anthropic API key first
    const claudeApiKey = await getConfig("CLAUDE_API_KEY");
    
    if (claudeApiKey) {
        return generateDirectClaudeResponse({ system, user, apiKey: claudeApiKey });
    } 
    
    // Load AWS SDK if needed and try Bedrock
    const awsSdk = await loadAwsSDK();
    if (awsSdk.BedrockRuntimeClient) {
        // Update global variables for compatibility with existing code
        BedrockRuntimeClient = awsSdk.BedrockRuntimeClient;
        InvokeModelCommand = awsSdk.InvokeModelCommand;
        ValidationException = awsSdk.ValidationException;
        
        return generateBedrockClaudeResponse({ system, user });
    }
    
    throw new Error("No Claude API configuration available. Please set CLAUDE_API_KEY or install AWS Bedrock SDK.");
}

async function generateDirectClaudeResponse({ system, user, apiKey }: DirectClaudeParams): Promise<string> {
    // Direct API call to Anthropic's Claude API
    const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
            model: process.env.CLAUDE_MODEL_ID || "claude-3-sonnet-20240229",
            max_tokens: 4000,
            temperature: 0.3,
            system,
            messages: [user]
        })
    });
    
    if (!response.ok) {
        throw new Error(`Claude API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json() as AnthropicResponse;
    console.log(`Number of input tokens: ${data.usage?.input_tokens || 'unknown'}`);
    console.log(`Number of output tokens: ${data.usage?.output_tokens || 'unknown'}`);
    
    return data.content[0].text;
}

async function generateBedrockClaudeResponse({ system, user }: BedrockClaudeParams): Promise<string> {
    if (!BedrockRuntimeClient || !InvokeModelCommand) {
        throw new Error("AWS Bedrock SDK not available");
    }
    
    const region = process.env.AWS_REGION || "us-east-1";
    const modelId = process.env.CLAUDE_MODEL_ID || DEFAULT_MODEL_ID;
    const client = new BedrockRuntimeClient({ region });

    // prepare the payload for the model.
    const payload = {
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 4000,
        temperature: 0.3,
        system,
        messages: [user],
    };

    // invoke Claude with the payload and wait for the response.
    const apiResponse = await client.send(
        new InvokeModelCommand({
            contentType: "application/json",
            body: JSON.stringify(payload),
            modelId,
        }),
    );

    // decode and return the response
    const decodedResponseBody = new TextDecoder().decode(apiResponse.body);
    const responseBody = JSON.parse(decodedResponseBody);
    const responses = responseBody.content;

    console.log(`\nNumber of input tokens: ${responseBody.usage.input_tokens}`);
    console.log(`Number of output tokens: ${responseBody.usage.output_tokens}`);
    
    return responses[0].text;
}

export {
    generateChatResponse,
    errors,
};
