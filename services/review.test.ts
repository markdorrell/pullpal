import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { ReviewService, NoFilesToReviewError, DiffTooLargeError } from "./review.js";
import { generateGitHubPullRequestFileUrls, prepareDiff } from "../processors/diff.js";
import { generateChatResponse, errors } from "./claude.js";
import { getPrompt as getSystemPrompt } from "../prompts/variant_d/system.js";
import { getPrompt as getAssistantPrompt } from "../prompts/variant_d/assistant.js";
import messages from "../settings/messages.json" with { type: "json" };

const { ACKOWLEDGE_REVIEW_REQUEST_MESSAGE, BRAND_NAME, GENERIC_ERROR_MESSAGE, NO_FILES_ERROR, DIFF_TOO_LARGE_MESSAGE } = messages;

jest.mock("../tools/secrets", () => ({
    getSSMParameter: jest.fn((name: string) => {
        if (process.env.NODE_ENV === "local") {
            return Promise.resolve(process.env[name]);
        }
        return Promise.resolve("mocked-secret-value");
    })
}));

const mockReactToComment = jest.fn() as jest.MockedFunction<(params: any) => Promise<any>>;
const mockCreatePullRequestComment = jest.fn() as jest.MockedFunction<(params: any) => Promise<any>>;
const mockGetLanguages = jest.fn() as jest.MockedFunction<(params: any) => Promise<any>>;
mockGetLanguages.mockResolvedValue({ Java: 50, JavaScript: 50 });
const mockGetPullRequestDiff = jest.fn() as jest.MockedFunction<(params: any) => Promise<any>>;
mockGetPullRequestDiff.mockResolvedValue("diff --git a/file1 b/file1");
const mockAddLabelToPullRequest = jest.fn() as jest.MockedFunction<(params: any) => Promise<any>>;
const mockUpdateComment = jest.fn() as jest.MockedFunction<(params: any) => Promise<any>>;
const mockGetPullRequestMeta = jest.fn() as jest.MockedFunction<(params: any) => Promise<any>>;
mockGetPullRequestMeta.mockResolvedValue({ 
    id: 1, 
    title: "PR title", 
    body: "PR body", 
    html_url: "https://github.com/org/repo/pull/1" 
});

jest.mock("./github", () => {
    return {
        RepoService: jest.fn().mockImplementation(() => ({
            reactToComment: mockReactToComment,
            createPullRequestComment: mockCreatePullRequestComment,
            getLanguages: mockGetLanguages,
            getPullRequestDiff: mockGetPullRequestDiff,
            addLabelToPullRequest: mockAddLabelToPullRequest,
            updateComment: mockUpdateComment,
            getPullRequestMeta: mockGetPullRequestMeta,
        }))
    };
});

jest.mock("../processors/diff", () => ({
    prepareDiff: jest.fn(() => "cleaned diff"),
    generateGitHubPullRequestFileUrls: jest.fn(() => ({ "file1": "link1" })),
}));

jest.mock("./claude", () => ({
    generateChatResponse: jest.fn(() => `
        {
            "summary": "Summary!",
            "changelog": {},
            "complexity": "medium",
            "suggestions": [],
            "securityAudit": [],
            "finalThoughts": "Conclusion!"
        }
    `),
    errors: {
        ValidationException: class ValidationException extends Error {
            constructor() {
                super("Validation Exception");
                this.name = "ValidationException";
            }
        }
    },
}));

jest.mock("../prompts/variant_d/assistant", () => ({
    getPrompt: jest.fn(() => "assistant prompt"),
}));

jest.mock("../prompts/variant_d/system", () => ({
    getPrompt: jest.fn(() => "system prompt"),
}));

jest.mock("../tools/pretty", () => ({
    makeReviewPretty: jest.fn(() => "prettified review"),
}));

describe("ReviewService", () => {
    let reviewService: ReviewService;
    const orgName = "roquethomes";
    const repositoryName = "test-repo";

    beforeEach(() => {
        reviewService = new ReviewService({ orgName, repositoryName });
    });

    test("should acknowledge review request comment", async () => {
        await reviewService.ackowledgeReviewRequestComment({ reviewRequestCommentId: 1 });

        expect(mockReactToComment).toHaveBeenCalledWith({
            id: 1,
            reaction: "rocket",
        });
    });

    test("should acknowledge review request", async () => {
        mockCreatePullRequestComment.mockResolvedValue({ id: 1 });

        const result = await reviewService.ackowledgeReviewRequest({ pullRequestId: 1 });

        expect(mockCreatePullRequestComment).toHaveBeenCalledWith({
            id: 1,
            message: `## ${BRAND_NAME}: ${ACKOWLEDGE_REVIEW_REQUEST_MESSAGE}`,
        });
        expect(result).toEqual({ id: 1 });
    });

    test("should analyze pull request", async () => {
        const mockedLanguages = { JavaScript: 100 };
        const mockedDiff = "diff";

        mockGetLanguages.mockResolvedValue(mockedLanguages);
        mockGetPullRequestDiff.mockResolvedValue(mockedDiff);

        (prepareDiff as jest.Mock).mockReturnValue(mockedDiff);

        const jsonParseSpy = jest.spyOn(JSON, "parse");
        const stringMatchSpy = jest.spyOn(String.prototype, "match");
        const carriageReturnSpy = jest.spyOn(String.prototype, "replace");
        
        const result = await reviewService.analyzePullRequest({ pullRequestId: 1 });

        expect(mockGetPullRequestMeta).toHaveBeenCalledTimes(1);
        expect(mockGetPullRequestMeta).toHaveBeenCalledWith({ id: 1 });
        expect(mockGetPullRequestDiff).toHaveBeenCalledTimes(1);
        expect(mockGetPullRequestDiff).toHaveBeenCalledWith({ id: 1 });
        expect(mockGetLanguages).toHaveBeenCalledTimes(1);
        expect(prepareDiff).toHaveBeenCalledWith(mockedDiff);
        expect(generateGitHubPullRequestFileUrls).toHaveBeenCalledWith({
            diff: mockedDiff,
            pullRequestUrl: "https://github.com/org/repo/pull/1",
        });
        expect(generateChatResponse).toHaveBeenCalledWith(
            {
                system: getSystemPrompt(),
                user: {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: getAssistantPrompt({
                                repo: {
                                    languages: mockedLanguages,
                                },
                                pullRequest: {
                                    id: 1,
                                    title: "PR title",
                                    description: "PR body",
                                    diff: mockedDiff,
                                },
                            }),
                        }
                    ]
                },
            },
        );
        expect(stringMatchSpy).toBeCalledTimes(1);
    });

    test("should deliver review", async () => {
        const pullRequestId = 1;
        const review = "prettified review";

        await reviewService.deliverReview({ pullRequestId, review });

        expect(mockCreatePullRequestComment).toHaveBeenCalledWith({
            id: pullRequestId,
            message: "prettified review",
        });
    });

    test("should deliver error", async () => {
        const pullRequestId = 1;
        const error = { message: "Some LLM service error" };

        await reviewService.deliverError({ pullRequestId, error });

        expect(mockCreatePullRequestComment).toHaveBeenCalledWith({
            id: pullRequestId,
            message: `## ${BRAND_NAME} Error 🚫 \n${GENERIC_ERROR_MESSAGE}`,
        });
    });

    test("should deliver NoFilesToReviewError", async () => {
        const pullRequestId = 1;
        const error = new NoFilesToReviewError();

        await reviewService.deliverError({ pullRequestId, error });

        expect(mockCreatePullRequestComment).toHaveBeenCalledWith({
            id: pullRequestId,
            message: `## ${BRAND_NAME} Error 🚫 \n${NO_FILES_ERROR}`,
        });
    });

    test("should deliver ValidationException", async () => {
        const pullRequestId = 1;
        const error = new errors.ValidationException();

        await reviewService.deliverError({ pullRequestId, error });

        expect(mockCreatePullRequestComment).toHaveBeenCalledWith({
            id: pullRequestId,
            message: `## ${BRAND_NAME} Error 🚫 \n${GENERIC_ERROR_MESSAGE}`,
        });
    });

    test("should deliver DiffTooLargeError", async () => {
        const pullRequestId = 1;
        const error = new DiffTooLargeError();

        await reviewService.deliverError({ pullRequestId, error });

        expect(mockCreatePullRequestComment).toHaveBeenCalledWith({
            id: pullRequestId,
            message: `## ${BRAND_NAME} Error 🚫 \n${DIFF_TOO_LARGE_MESSAGE}`,
        });
    });

    test("should deliver error as acknowledgement update", async () => {
        const acknowledgeCommentId = 2;
        const error = { message: "Some LLM service error" };

        await reviewService.deliverErrorAsAcknowledgementUpdate({ ackowledgementId: acknowledgeCommentId, error });

        expect(mockUpdateComment).toHaveBeenCalledWith({
            id: acknowledgeCommentId,
            message: `## ${BRAND_NAME} Error 🚫 \n${GENERIC_ERROR_MESSAGE}`,
        });
    });

    test("should deliver NoFilesToReviewError as acknowledgement update", async () => {
        const acknowledgeCommentId = 2;
        const error = new NoFilesToReviewError();

        await reviewService.deliverErrorAsAcknowledgementUpdate({ ackowledgementId: acknowledgeCommentId, error });

        expect(mockUpdateComment).toHaveBeenCalledWith({
            id: acknowledgeCommentId,
            message: `## ${BRAND_NAME} Error 🚫 \n${NO_FILES_ERROR}`,
        });
    });

    test("should deliver ValidationException as acknowledgement update", async () => {
        const acknowledgeCommentId = 2;
        const error = new errors.ValidationException();

        await reviewService.deliverErrorAsAcknowledgementUpdate({ ackowledgementId: acknowledgeCommentId, error });

        expect(mockUpdateComment).toHaveBeenCalledWith({
            id: acknowledgeCommentId,
            message: `## ${BRAND_NAME} Error 🚫 \n${GENERIC_ERROR_MESSAGE}`,
        });
    });

    test("should deliver DiffTooLargeError as acknowledgement update", async () => {
        const acknowledgeCommentId = 2;
        const error = new DiffTooLargeError();

        await reviewService.deliverErrorAsAcknowledgementUpdate({ ackowledgementId: acknowledgeCommentId, error });

        expect(mockUpdateComment).toHaveBeenCalledWith({
            id: acknowledgeCommentId,
            message: `## ${BRAND_NAME} Error 🚫 \n${DIFF_TOO_LARGE_MESSAGE}`,
        });
    });
});
