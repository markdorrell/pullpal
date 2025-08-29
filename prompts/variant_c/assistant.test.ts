import { describe, expect, test } from "@jest/globals";

import { getPrompt } from "./assistant.js";
import messages from "../../settings/messages.json" with { type: "json" };

describe("generatePromptsForReviewRequest", () => {
    test("should generate assistant prompts based on the provided repository and pull request data", () => {
        const repo = {
            languages: JSON.stringify({ JavaScript: 6000, Python: 300, Go: 999 }),
        };

        const pullRequest = {
            id: 123,
            title: "Test PR",
            description: "Test description",
            diff: "+ line added - line removed",
        };

        const result = getPrompt({ repo, pullRequest });

        expect(typeof result).toBe("string");
        expect(result).toContain(repo.languages);
        expect(result).toContain(`Pull Request #${pullRequest.id}`);
        expect(result).toContain(messages.BRAND_NAME);
        expect(result).toContain(pullRequest.title);
        expect(result).toContain(pullRequest.description);
        expect(result).toContain("Change Complexity =");
    });
});
