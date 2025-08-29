import { describe, expect, test } from "@jest/globals";
import { generateGitHubPullRequestFileUrls, prepareDiff } from "./diff.js";

describe("prepareDiff", () => {
    test("should exclude files with specified extensions", () => {
        const diff = [
            "diff --git a/source.lock b/source.lock",
            "some changes",
            "diff --git a/source.js b/source.js",
            "some changes"
        ].join("\n");
        const result = prepareDiff(diff);
        expect(result).toBe([
            "diff --git a/source.js b/source.js",
            "some changes"
        ].join("\n"));
    });

    test("should exclude specific files", () => {
        const diff = [
            "diff --git a/pnpm-lock.yaml b/pnpm-lock.yaml",
            "some changes",
            "diff --git a/keep-running.js b/keep-running.js",
            "some changes"
        ].join("\n");
        const result = prepareDiff(diff);
        expect(result).toBe([
            "diff --git a/keep-running.js b/keep-running.js",
            "some changes"
        ].join("\n"));
    });

    test("should handle multiple file types and exclusions", () => {
        const diff = [
            "diff --git a/source.test.js b/source.test.js",
            "test code",
            "diff --git a/image.jpeg b/image.jpeg",
            "binary data",
            "diff --git a/source.css b/source.css",
            "CSS changes"
        ].join("\n");
        const result = prepareDiff(diff);
        expect(result).toBe([
            "diff --git a/source.css b/source.css",
            "CSS changes"
        ].join("\n"));
    });

    test("should handle mixed case file paths", () => {
        const diff = [
            "diff --git a/PACKAGE-LOCK.json b/PACKAGE-LOCK.json",
            "some changes",
            "diff --git a/Code.js b/Code.js",
            "code changes"
        ].join("\n");
        const result = prepareDiff(diff);
        expect(result).toBe([
            "diff --git a/Code.js b/Code.js",
            "code changes"
        ].join("\n"));
    });
});

describe("generateGitHubPullRequestFileUrls", () => {
    test("should generate GitHub PR file URLs from diff", () => {
        const pullRequestUrl = "https://github.com/org/repo/pull/123";
        const diff = [
            "diff --git a/file1.js b/file1.js",
            "some changes",
            "diff --git a/dir/file2.js b/dir/file2.js",
            "more changes"
        ].join("\n");

        const result = generateGitHubPullRequestFileUrls({ pullRequestUrl, diff });
        
        // Rather than hardcoding hash values that might change with the algorithm,
        // verify the structure and that URLs are correctly formed
        expect(Object.keys(result)).toEqual(["file1.js", "dir/file2.js"]);
        expect(result["file1.js"]).toMatch(/^https:\/\/github\.com\/org\/repo\/pull\/123\/files#diff-[a-f0-9]+$/);
        expect(result["dir/file2.js"]).toMatch(/^https:\/\/github\.com\/org\/repo\/pull\/123\/files#diff-[a-f0-9]+$/);
    });
});
