import { describe, expect, test } from "@jest/globals";

import { getPrompt } from "./system.js";

describe("getSystemPrompt", () => {
    test("should return a string prompt", () => {
        const result = getPrompt();
        
        expect(typeof result).toBe("string");
        expect(result).toContain("You are a code reviewer");
        expect(result).toContain("Provide a concise summary");
        expect(result).toContain("Order your suggestions by importance");
    });
});
