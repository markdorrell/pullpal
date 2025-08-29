import { describe, expect, test } from "@jest/globals";

import { getPrompt } from "./system.js";
import exampleReview from "./example_review.json" with { type: "json" };

describe("getSystemPrompt", () => {
    test("should return a string prompt", () => {
        const result = getPrompt();
        
        expect(typeof result).toBe("string");
        expect(result).toContain("You are a code reviewer");
        expect(result).toContain("Git diff");
        expect(result).toContain("JSON format");
        expect(result).toContain(JSON.stringify(exampleReview.suggestions[0].title));
    });
});
