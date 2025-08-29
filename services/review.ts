import { generateGitHubPullRequestFileUrls, prepareDiff } from "../processors/diff.js";
import { RepoService } from "./github.js";
import { generateChatResponse, errors as bedrockErrors } from "./claude.js";
import { getPrompt as getAssistantPrompt } from "../prompts/variant_d/assistant.js";
import { getPrompt as getSystemPrompt } from "../prompts/variant_d/system.js";
import messages from "../settings/messages.json" with { type: "json" };
import { makeReviewPretty } from "../tools/pretty.js";

// lambda doesn't support json exports so using destructuring instead
const {
    ACKOWLEDGE_REVIEW_REQUEST_MESSAGE,
    BRAND_NAME,
    GENERIC_ERROR_MESSAGE,
    DIFF_TOO_LARGE_MESSAGE,
    NO_FILES_ERROR,
} = messages;

// bedrock errors
const { ValidationException } = bedrockErrors;

// Define type for ValidationException for TypeScript
type ValidationExceptionType = Error | Function;

// Custom types
export type ReviewResult = {
    id: number;
    [key: string]: any;
};

export type PullRequestMeta = {
    title: string;
    body: string | null;
    html_url: string;
    [key: string]: any;
};

export type LanguagesMap = {
    [key: string]: number;
};

export type ReviewComponents = {
    summary: string;
    changelog: {
        added: string[];
        changed: string[];
        deprecated: string[];
        removed: string[];
        fixed: string[];
        security: string[];
        [key: string]: string[];
    };
    complexity: "low" | "medium" | "high";
    suggestions: {
        title: string;
        file: string;
        description: string;
        optional?: {
            code_example?: {
                language: string;
                code: string;
            };
            resource?: {
                title: string;
                link: string;
            };
        };
    }[];
    securityAudit: {
        title: string;
        file: string;
        description: string;
        optional?: {
            code_example?: {
                language: string;
                code: string;
            };
            resource?: {
                title: string;
                link: string;
            };
        };
    }[];
    finalThoughts: string;
};

// custom errors
export class NoFilesToReviewError extends Error {}
export class DiffTooLargeError extends Error {}

export class ReviewService {
    #repoService: RepoService;

    constructor({ orgName, repositoryName }: { orgName: string, repositoryName: string }) {
        this.#repoService = new RepoService({
            org: orgName,
            name: repositoryName,
        });
    }

    async ackowledgeReviewRequestComment({ reviewRequestCommentId }: { reviewRequestCommentId: number }): Promise<void> {
        await this.#repoService.reactToComment({
            id: reviewRequestCommentId,
            reaction: "rocket",
        });
    }

    async ackowledgeReviewRequest({ pullRequestId }: { pullRequestId: number }): Promise<ReviewResult> {
        const result = await this.#repoService.createPullRequestComment({
            id: pullRequestId,
            message: `## ${BRAND_NAME}: ${ACKOWLEDGE_REVIEW_REQUEST_MESSAGE}`,
        });

        return result;
    }

    async analyzePullRequest({ pullRequestId }: { pullRequestId: number }): Promise<string> {
        const [meta, diff, languages] = await Promise.allSettled([
            this.#repoService.getPullRequestMeta({ id: pullRequestId }),
            this.#repoService.getPullRequestDiff({ id: pullRequestId }),
            this.#repoService.getLanguages(),
        ]);

        // check if diff is too large for github api
        if (diff.status === 'rejected' && (diff.reason as any)?.status === 406) {
            throw new DiffTooLargeError();
        }

        if (meta.status !== 'fulfilled' || diff.status !== 'fulfilled' || languages.status !== 'fulfilled') {
            throw new Error("Failed to fetch necessary data for PR analysis");
        }

        const diffString = typeof diff.value === 'string' ? diff.value : JSON.stringify(diff.value);
        const cleanedDiff = prepareDiff(diffString);
        if (!cleanedDiff) throw new NoFilesToReviewError();
        
        const diffFileUrls = generateGitHubPullRequestFileUrls({ 
            pullRequestUrl: meta.value.html_url, 
            diff: cleanedDiff 
        });

        const user = {
            role: "user",
            content: [{
                type: "text",
                text: getAssistantPrompt({
                    repo: {
                        languages: languages.value,
                    },
                    pullRequest: {
                        id: pullRequestId,
                        title: meta.value.title,
                        description: meta.value.body || "No description",
                        diff: cleanedDiff,
                    }
                })
            }],
        };

        const output = await generateChatResponse({ system: getSystemPrompt(), user });

        // regular expression pattern to match JSON content starting from the first '{' to the last '}'
        const pattern = /\{[\s\S]*\}/;

        // search for the pattern in the output
        const match = output.match(pattern);
        
        if (!match) {
            throw new Error("Could not extract JSON response from AI output");
        }

        // when we get our json match replace all carriage returns
        const outputJson = match[0].replace(/\r?\n|\r/g, "");

        console.log("Output JSON", outputJson);

        const { 
            summary, 
            changelog, 
            complexity, 
            suggestions, 
            securityAudit, 
            finalThoughts 
        } = JSON.parse(outputJson) as ReviewComponents;

        const prettyReview = makeReviewPretty({
            pullRequest: { id: pullRequestId },
            summary,
            changelog,
            complexity,
            suggestions,
            securityAudit,
            finalThoughts,
            githubFileUrls: diffFileUrls,
        });

        console.log("Pretty Review", prettyReview);

        return prettyReview;
    }

    async deliverReview({ pullRequestId, review }: { pullRequestId: number, review: string }): Promise<void> {
        await this.#repoService.createPullRequestComment({
            id: pullRequestId,
            message: review
        });
    }

    async deliverReviewAsAcknowledgementUpdate({ 
        ackowledgementId, 
        review 
    }: { 
        ackowledgementId: number, 
        review: string 
    }): Promise<void> {
        await this.#repoService.updateComment({
            id: ackowledgementId,
            message: review
        });
    }

    async deliverError({ pullRequestId, error }: { pullRequestId: number, error: unknown }): Promise<void> {
        // log it first!
        console.error(error);

        let errorMessage = GENERIC_ERROR_MESSAGE;

        if (error instanceof NoFilesToReviewError) errorMessage = NO_FILES_ERROR;
        // Check error type using more TypeScript-friendly approach
        if (
            (ValidationException && error instanceof Error && error.constructor.name === 'ValidationException') || 
            error instanceof DiffTooLargeError
        ) {
            errorMessage = DIFF_TOO_LARGE_MESSAGE;
        }

        await this.#repoService.createPullRequestComment({
            id: pullRequestId,
            message: `## ${BRAND_NAME} Error 🚫 \n${errorMessage}`,
        });
    }

    async deliverErrorAsAcknowledgementUpdate({ 
        ackowledgementId, 
        error 
    }: { 
        ackowledgementId: number, 
        error: unknown 
    }): Promise<void> {
        // log it first!
        console.error(error);

        let errorMessage = GENERIC_ERROR_MESSAGE;

        if (error instanceof NoFilesToReviewError) errorMessage = NO_FILES_ERROR;
        // Check error type using more TypeScript-friendly approach
        if (
            (ValidationException && error instanceof Error && error.constructor.name === 'ValidationException') || 
            error instanceof DiffTooLargeError
        ) {
            errorMessage = DIFF_TOO_LARGE_MESSAGE;
        }
    
        await this.#repoService.updateComment({
            id: ackowledgementId,
            message: `## ${BRAND_NAME} Error 🚫 \n${errorMessage}`,
        });
    }

    async addDeliveredLabelToPullRequest({ pullRequestId }: { pullRequestId: number }): Promise<void> {
        await this.#repoService.addLabelToPullRequest({
            id: pullRequestId,
            label: "ai-review-delivered",
        });
    }
}
