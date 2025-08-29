import { describe, expect, it } from "@jest/globals";
import { makeReviewPretty } from "./pretty.js";

interface PrettyReviewInput {
    pullRequest: { id: number };
    summary: string;
    changelog: {
        added: string[];
        fixed: string[];
        deprecated: string[];
        removed: string[];
        changed: string[];
        security: string[];
    };
    complexity: "low" | "medium" | "high";
    suggestions: {
        title: string;
        file: string;
        description: string;
        optional?: {
            code_example?: { language: string; code: string };
            resource?: { title: string; link: string };
        };
    }[];
    finalThoughts: string;
    securityAudit: any[];
    githubFileUrls: { [key: string]: string };
}

const baseInput: PrettyReviewInput = {
    pullRequest: { id: 123 },
    summary: "This is a summary of the PR.",
    changelog: {
        added: ["Added login feature"],
        fixed: ["Fixed header alignment issue"],
        deprecated: [],
        removed: [],
        changed: [],
        security: []
    },
    complexity: "medium",
    suggestions: [{
        title: "Refactor variable names",
        file: "index.js",
        description: "Variable names should be more descriptive.",
        optional: {
            code_example: { language: "JavaScript", code: "const a = 10;" },
            resource: { title: "Best Practices in Variable Naming", link: "http://example.com" }
        }
    }],
    finalThoughts: "Good effort overall, but needs some improvements.",
    securityAudit: [],
    githubFileUrls: { "index.js": "http://github.com/path/to/index.js" }
};

describe("makeReviewPretty", () => {
    it("should include all necessary sections", () => {
        const result = makeReviewPretty(baseInput);
        expect(result).toContain("Summary Report 📋");
        expect(result).toContain("Changelog 📚");
        expect(result).toContain("Change Complexity");
        expect(result).toContain("Suggestions 💡");
        expect(result).toContain("Security Vulnerabilities 🛡️");
        expect(result).toContain("Final Thoughts 🚀");
    });

    it("handles empty changelog correctly", () => {
        const input = { ...baseInput, changelog: {} as any };
        const result = makeReviewPretty(input);
        expect(result).toContain("Changelog 📚\nNo changes to log... 🤷‍");
    });

    it("displays multiple changelog entries correctly", () => {
        const result = makeReviewPretty(baseInput);
        expect(result).toContain("**Added**\n- Added login feature");
        expect(result).toContain("**Fixed**\n- Fixed header alignment issue");
    });

    it("formats different complexity levels with appropriate emoji", () => {
        const lowInput = { ...baseInput, complexity: "low" as const };
        const mediumInput = { ...baseInput, complexity: "medium" as const };
        const highInput = { ...baseInput, complexity: "high" as const };
        
        expect(makeReviewPretty(lowInput)).toContain("Low 🟢");
        expect(makeReviewPretty(mediumInput)).toContain("Medium 🟠");
        expect(makeReviewPretty(highInput)).toContain("High 🔴");
    });

    it("formats suggestions with links to GitHub files", () => {
        const result = makeReviewPretty(baseInput);
        expect(result).toContain("[`index.js`](http://github.com/path/to/index.js)");
        expect(result).toContain("Variable names should be more descriptive");
    });

    it("includes code examples in suggestions when provided", () => {
        const result = makeReviewPretty(baseInput);
        expect(result).toContain("```JavaScript");
        expect(result).toContain("const a = 10;");
        expect(result).toContain("```");
    });

    it("includes resource links in suggestions when provided", () => {
        const result = makeReviewPretty(baseInput);
        expect(result).toContain("[Best Practices in Variable Naming](http://example.com)");
    });
});
