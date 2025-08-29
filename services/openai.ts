import { getConfig } from "../tools/secrets.js";
import { OpenAIClient, AzureKeyCredential, GetChatCompletionsOptions, ChatRequestMessage } from "@azure/openai";

let deployment: string | undefined;
let openai: OpenAIClient | undefined;

// jest is a pain in the backside when using top level awaits so we have to do this
async function getDeployment(): Promise<string> {
    if (!deployment) {
        deployment = await getConfig("OPEN_AI_DEPLOYMENT");
    }

    if (!deployment) {
        throw new Error("OpenAI deployment not configured");
    }

    return deployment;
}

async function createOpenAIClient(): Promise<void> {
    const SERVICE_URL = await getConfig("OPEN_AI_SERVICE_URL");
    const API_KEY = await getConfig("OPEN_AI_SECRET");
  
    if (!SERVICE_URL || !API_KEY) {
        throw new Error("OpenAI service URL or API key not configured");
    }

    openai = new OpenAIClient(
        SERVICE_URL,
        new AzureKeyCredential(API_KEY),
    );
}

export const error_codes = {
    CONTEXT_LENGTH_EXCEEDED: "context_length_exceeded"
};

export async function generateChatResponse(messages: ChatRequestMessage[]): Promise<string> {
    if (!openai) {
        await createOpenAIClient();
    }

    if (!openai) {
        throw new Error("Failed to initialize OpenAI client");
    }

    const deploymentId = await getDeployment();

    const options: GetChatCompletionsOptions = {
        temperature: 0.3,
        // hold off on these for now, experiment incoming
        // frequencyPenalty: 0.5,
        // presencePenalty: 0.5,
        // keep topP at 1 for now
    };

    // use pure grade completions api over assistant api (rip off until proven otherwise)
    const completion = await openai.getChatCompletions(deploymentId, messages, options);

    const content = completion.choices[0]?.message?.content;
    if (!content) {
        throw new Error("OpenAI response did not contain message content");
    }
    return content;
}
