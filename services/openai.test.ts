import { afterAll, describe, expect, jest, test } from "@jest/globals";
import { getConfig, CONFIG_TYPES } from "../tools/secrets.js";
import { generateChatResponse, error_codes } from "./openai.js";

interface ChatMessage {
  role: string;
  content: string;
}

const mockConfigValues: Record<string, string> = {
    OPEN_AI_SERVICE_URL: "https://mock-openai-url.com",
    OPEN_AI_SECRET: "mock-secret-key",
    OPEN_AI_DEPLOYMENT: "mock-deployment",
};

jest.mock("../tools/secrets.js", () => {
    const actual = jest.requireActual("../tools/secrets.js") as Record<string, any>;
    return {
        CONFIG_TYPES: actual.CONFIG_TYPES,
        getConfig: jest.fn(async (name: string) => {
            if (mockConfigValues[name]) {
                return mockConfigValues[name];
            }

            throw new Error(`Unexpected config key: ${name}`);
        }),
    };
});

const mockGetChatCompletions = jest.fn(async () => ({
    choices: [
        {
            message: {
                content: "Mocked message content",
            },
        },
    ],
}));

jest.mock("@azure/openai", () => {
    return {
        OpenAIClient: jest.fn().mockImplementation(() => ({
            getChatCompletions: mockGetChatCompletions,
        })),
        AzureKeyCredential: jest.fn().mockImplementation((key: unknown) => ({ value: key })),
    };
});

describe("generateChatResponse", () => {
    test("should generate a chat response", async () => {
        const messages: ChatMessage[] = [{ role: "user", content: "Hello!" }];
        const response = await generateChatResponse(messages);

        expect(response).toBe("Mocked message content");
        expect(getConfig).toHaveBeenCalledTimes(3);
        expect(getConfig).toHaveBeenCalled();
        expect(mockGetChatCompletions).toHaveBeenCalledWith(
            mockConfigValues.OPEN_AI_DEPLOYMENT,
            messages,
            { temperature: 0.3 }
        );
    });

    test("should handle errors", async () => {
        const messages: ChatMessage[] = [{ role: "user", content: "Hello!" }];
        mockGetChatCompletions.mockRejectedValueOnce(new Error("API error"));

        await expect(generateChatResponse(messages)).rejects.toThrow("API error");
    });

    afterAll(() => {
        delete process.env.OPEN_AI_DEPLOYMENT;
    });
});

describe("error_codes", () => {
    test("should define error codes correctly", () => {
        expect(error_codes).toEqual({ CONTEXT_LENGTH_EXCEEDED: "context_length_exceeded" });
    });
});
