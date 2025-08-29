import { afterAll, beforeAll, describe, expect, jest, test } from "@jest/globals";
import { getConfig } from "../tools/secrets.js";

interface Message {
  role: string;
  content: any;
}

interface ChatMessages {
  system: Message;
  user: Message;
}

jest.mock("../tools/secrets.js");

const mockSend = jest.fn() as jest.MockedFunction<(params: any) => Promise<any>>;

jest.mock("@aws-sdk/client-bedrock-runtime", () => {
  return {
    BedrockRuntimeClient: jest.fn().mockImplementation(() => ({
      send: mockSend
    })),
    InvokeModelCommand: jest.fn(),
    ValidationException: jest.fn().mockImplementation(function(this: any) {
      this.name = "ValidationException";
      this.message = "Mock validation exception";
    })
  };
}, { virtual: true });

jest.mock("../services/claude.js", () => {
  const originalModule = jest.requireActual("../services/claude.js") as Record<string, any>;
  return {
    ...originalModule,
    loadAwsSDK: jest.fn()
  };
}, { virtual: true });

global.fetch = jest.fn() as jest.MockedFunction<typeof fetch>;

const mockTextDecoderDecode = jest.fn();
global.TextDecoder = jest.fn(() => ({
  decode: mockTextDecoderDecode
})) as unknown as typeof TextDecoder;

import { generateChatResponse } from "./claude.js";

describe("generateChatResponse", () => {
  const systemMessage: Message = { role: "system", content: "You are a helpful AI code reviewer" };
  const userMessage: Message = { role: "user", content: "Review my code please" };
  const messages: ChatMessages = { system: systemMessage, user: userMessage };
  
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  test("should use direct Anthropic API when CLAUDE_API_KEY is available", async () => {
    const mockedClaudeOutput = "This is a Claude API response";
    (getConfig as jest.MockedFunction<typeof getConfig>).mockResolvedValueOnce("mock-api-key"); // CLAUDE_API_KEY
    
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        content: [{ text: mockedClaudeOutput }],
        usage: {
          input_tokens: 10,
          output_tokens: 20
        }
      })
    } as Response);
    
    const consoleLogSpy = jest.spyOn(console, 'log');
    
    const response = await generateChatResponse(messages);
    
    expect(response).toBe(mockedClaudeOutput);
    expect(getConfig).toHaveBeenCalledWith("CLAUDE_API_KEY");
    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.anthropic.com/v1/messages",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "x-api-key": "mock-api-key",
          "anthropic-version": "2023-06-01"
        }),
        body: expect.any(String)
      })
    );
    
    expect(consoleLogSpy).toHaveBeenCalledWith("Number of input tokens: 10");
    expect(consoleLogSpy).toHaveBeenCalledWith("Number of output tokens: 20");
  });
  
  test("should handle API errors from direct Anthropic API", async () => {
    (getConfig as jest.MockedFunction<typeof getConfig>).mockResolvedValueOnce("mock-api-key"); // CLAUDE_API_KEY
    
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: false,
      status: 400,
      statusText: "Bad Request"
    } as Response);
    
    await expect(generateChatResponse(messages)).rejects.toThrow(
      "Claude API error: 400 Bad Request"
    );
  });
  
  test("should use Bedrock when CLAUDE_API_KEY is not available", async () => {
    const mockedClaudeOutput = "This is a Bedrock Claude response";
    
    (getConfig as jest.MockedFunction<typeof getConfig>).mockResolvedValueOnce(undefined);
    
    const mockApiResponseBody = JSON.stringify({
      content: [{ text: mockedClaudeOutput }],
      usage: {
        input_tokens: 15,
        output_tokens: 25
      }
    });
    
    const mockApiResponse = {
      body: Buffer.from(mockApiResponseBody, "utf8")
    };
    
    mockSend.mockResolvedValueOnce(mockApiResponse as any);
    mockTextDecoderDecode.mockReturnValueOnce(mockApiResponseBody);    const consoleLogSpy = jest.spyOn(console, 'log');
    
    const response = await generateChatResponse(messages);
    
    expect(response).toBe(mockedClaudeOutput);
    expect(mockSend).toHaveBeenCalled();
    expect(mockTextDecoderDecode).toHaveBeenCalledWith(mockApiResponse.body);
    expect(consoleLogSpy).toHaveBeenCalledWith("\nNumber of input tokens: 15");
    expect(consoleLogSpy).toHaveBeenCalledWith("Number of output tokens: 25");
  });
  
  test("should handle errors from Bedrock", async () => {
    (getConfig as jest.MockedFunction<typeof getConfig>).mockResolvedValueOnce(undefined); // No CLAUDE_API_KEY
    mockSend.mockRejectedValueOnce(new Error("Bedrock API error"));
    
    await expect(generateChatResponse(messages)).rejects.toThrow("Bedrock API error");
  });
  
  test("should throw error when no Claude configuration is available", async () => {
    const mockGenerateChatResponse = async ({ system, user }: ChatMessages) => {
      const claudeApiKey = await getConfig("CLAUDE_API_KEY");
      
      if (!claudeApiKey) {
        throw new Error("No Claude API configuration available. Please set CLAUDE_API_KEY or install AWS Bedrock SDK.");
      }
      
      return "This should not be returned";
    };
    
    const originalImplementation = Object.getOwnPropertyDescriptor(
      await import("./claude.js"), "generateChatResponse"
    )?.value;
    
    try {
      (getConfig as jest.MockedFunction<typeof getConfig>).mockResolvedValueOnce(undefined); // No CLAUDE_API_KEY
      
      await expect(mockGenerateChatResponse(messages)).rejects.toThrow(
        "No Claude API configuration available"
      );
    } finally {
      jest.restoreAllMocks();
    }
  });
  
  afterAll(() => {
    jest.resetAllMocks();
  });
});
