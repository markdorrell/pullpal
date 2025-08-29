import { describe, expect, test } from "@jest/globals";

import { getPrompt } from "./assistant.js";

describe("generatePromptsForReviewRequest", () => {
    test("should generate assistant prompts based on the provided repository and pull request data", () => {
        const repo = {
            languages: { JavaScript: 6000, Python: 300, Go: 999 },
        };

        const pullRequest = {
            title: "Test PR",
            description: "Test description",
            diff: "+ line added - line removed",
        };

        const result = getPrompt({ repo, pullRequest });

        expect(typeof result).toBe("string");
        expect(result).toContain(JSON.stringify(repo.languages));
        expect(result).toContain(pullRequest.title);
        expect(result).toContain(pullRequest.description);
        expect(result).toContain(pullRequest.diff);
    });

    test("should handle missing title and description", () => {
        const repo = {
            languages: { JavaScript: 6000 },
        };

        const pullRequest = {
            diff: "+ some code",
        };

        const result = getPrompt({ repo, pullRequest });

        expect(typeof result).toBe("string");
        expect(result).toContain(JSON.stringify(repo.languages));
        expect(result).toContain("Pull Request Title: undefined");
        expect(result).toContain("Pull Request Description: undefined");
        expect(result).toContain(pullRequest.diff);
    });
});
