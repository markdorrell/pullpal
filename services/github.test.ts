import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { Octokit } from "@octokit/core";
import { createAppAuth } from "@octokit/auth-app";
import { getConfig } from "../tools/secrets.js";
import { RepoService } from "./github.js";

const mockRequest = jest.fn() as jest.MockedFunction<(route: string, options?: any) => Promise<any>>;

jest.mock("@octokit/core", () => {
    return {
        Octokit: jest.fn().mockImplementation(() => ({
            request: mockRequest
        }))
    }
});

const mockConfigValues: Record<string, string> = {
    "github-app-private-key": "mocked-private-key",
    GITHUB_APP_ID: "mocked-app-id",
    GITHUB_APP_INSTALLATION_ID: "mocked-installation-id",    
};

jest.mock("../tools/secrets.js", () => {
    const actual = jest.requireActual("../tools/secrets.js") as Record<string, any>;
    return {
        CONFIG_TYPES: actual.CONFIG_TYPES,
        getConfig: jest.fn(async (name: string, configType?: any) => {
            if (mockConfigValues[name]) {
                return mockConfigValues[name];
            }

            throw new Error(`Unexpected config key: ${name}`);
        }),
    };
});

const mockOrg = "mock-org";
const mockRepo = "mock-repo";
const mockAppId = "mocked-app-id";
const mockInstallationId = "mocked-installation-id";
const mockedPrivateKey = "mocked-private-key";

const mockRepoInfo = { data: { name: mockRepo, owner: mockOrg } };
const mockLanguages = { data: { JavaScript: 1500, Python: 500 } };
const mockDiff = { data: "Diff content here" };
const mockComment = { data: { id: 12345, body: "Great work!" } };
const mockUpdatedComment = { data: { id: 12345, body: "Updated comment" } };
const mockReactionResponse = { status: 200 };

describe("RepoService", () => {
    let repoService: RepoService;

    beforeEach(() => {
        repoService = new RepoService({
            org: mockOrg,
            name: mockRepo,
        });
    });

    describe("getOctokit", () => {
        beforeEach(() => {
            process.env.GITHUB_APP_ID = mockAppId;
            process.env.GITHUB_APP_INSTALLATION_ID = mockInstallationId;
        });

        test("creates an Octokit instance with the correct authentication", async () => {
            const octokit = await repoService.getOctokit();

            expect(octokit).toBeDefined();
            expect(Octokit).toHaveBeenCalledTimes(1);
            expect(Octokit).toHaveBeenCalledWith({
                authStrategy: createAppAuth,
                auth: {
                    appId: mockAppId,
                    privateKey: mockedPrivateKey,
                    installationId: mockInstallationId,
                },
            });
        });

        afterEach(() => {
            delete process.env.GITHUB_APP_ID;
            delete process.env.GITHUB_APP_INSTALLATION_ID;
        });
    });

    describe("getInfo", () => {
        test("retrieves repository information", async () => {
            mockRequest.mockResolvedValueOnce(mockRepoInfo);

            const info = await repoService.getInfo();
            expect(info).toEqual({ name: mockRepo, owner: mockOrg });
            expect(mockRequest).toHaveBeenCalledWith("GET /repos/{owner}/{repo}", {
                owner: mockOrg,
                repo: mockRepo,
            });
        });
    });

    describe("getLanguages", () => {
        test("retrieves programming languages used in the repository", async () => {
            mockRequest.mockResolvedValueOnce(mockLanguages);

            const languages = await repoService.getLanguages();
            expect(languages).toEqual({ JavaScript: 1500, Python: 500 });
            expect(mockRequest).toHaveBeenCalledWith("GET /repos/{owner}/{repo}/languages", {
                owner: mockOrg,
                repo: mockRepo,
            });
        });
    });

    describe("getPullRequestDiff", () => {
        test("retrieves diff for a pull request", async () => {
            mockRequest.mockResolvedValueOnce(mockDiff);

            const diff = await repoService.getPullRequestDiff({ id: 101 });
            expect(diff).toBe("Diff content here");
            expect(mockRequest).toHaveBeenCalledWith("GET /repos/{owner}/{repo}/pulls/{pull_number}", {
                owner: mockOrg,
                repo: mockRepo,
                pull_number: 101,
                mediaType: {
                    format: "diff"
                }
            });
        });
    });

    describe("createPullRequestComment", () => {
        test("posts a comment and returns the comment info", async () => {
            mockRequest.mockResolvedValueOnce(mockComment);

            const comment = await repoService.createPullRequestComment({ id: 101, message: "Great work!" });
            expect(comment).toEqual({ id: 12345, body: "Great work!" });
            expect(mockRequest).toHaveBeenCalledWith("POST /repos/{owner}/{repo}/issues/{issue_number}/comments", {
                owner: mockOrg,
                repo: mockRepo,
                issue_number: 101,
                body: "Great work!"
            });
        });
    });

    describe("updateComment", () => {
        test("updates a comment and returns the updated info", async () => {
            mockRequest.mockResolvedValueOnce(mockUpdatedComment);

            const comment = await repoService.updateComment({ id: 12345, message: "Updated comment" });
            expect(comment).toEqual({ id: 12345, body: "Updated comment" });
            expect(mockRequest).toHaveBeenCalledWith("PATCH /repos/{owner}/{repo}/issues/comments/{comment_id}", {
                owner: mockOrg,
                repo: mockRepo,
                comment_id: 12345,
                body: "Updated comment"
            });
        });
    });

    describe("reactToComment", () => {
        test("sends a reaction to a comment", async () => {
            mockRequest.mockResolvedValueOnce(mockReactionResponse);

            await repoService.reactToComment({ id: 12345, reaction: "heart" });
            expect(mockRequest).toHaveBeenCalledWith("POST /repos/{owner}/{repo}/issues/comments/{comment_id}/reactions", {
                owner: mockOrg,
                repo: mockRepo,
                comment_id: 12345,
                content: "heart",
            });
        });
    });

    describe("addLabelToPullRequest", () => {
        test("adds a label to a pull request", async () => {
            await repoService.addLabelToPullRequest({ id: 101, label: "ai-review" });
            expect(mockRequest).toHaveBeenCalledWith("POST /repos/{owner}/{repo}/issues/{issue_number}/labels", {
                owner: mockOrg,
                repo: mockRepo,
                issue_number: 101,
                labels: ["ai-review"],
            });
        });
    });

    describe("getPullRequestMeta", () => {
        test("retrieves pull request metadata", async () => {
            mockRequest.mockResolvedValueOnce(mockRepoInfo);

            const meta = await repoService.getPullRequestMeta({ id: 101 });

            expect(meta).toEqual({ name: mockRepo, owner: mockOrg });
            expect(mockRequest).toHaveBeenCalledWith("GET /repos/{owner}/{repo}/pulls/{pull_number}", {
                owner: mockOrg,
                repo: mockRepo,
                pull_number: 101,
            });
        });
    });
});
