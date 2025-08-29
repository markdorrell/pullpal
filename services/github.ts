import { getConfig } from "../tools/secrets.js";
import { Octokit } from "@octokit/core";
import { createAppAuth } from "@octokit/auth-app";

let octokit: Octokit | undefined;

async function getAppPrivateKey(): Promise<string | undefined> {
    if (process.env.NODE_ENV === "local") {
        return getConfig("AI_CODE_REVIEWER_GITHUB_APP_PRIVATE_KEY");
    }

    return getConfig("github-app-private-key");
}

interface RepoServiceProps {
    org: string;
    name: string;
}

interface PullRequestParams {
    id: number;
}

interface PullRequestCommentParams {
    id: number;
    message: string;
}

interface CommentUpdateParams {
    id: number;
    message: string;
}

interface CommentReactionParams {
    id: number;
    reaction: "+1" | "-1" | "laugh" | "confused" | "heart" | "hooray" | "rocket" | "eyes";
}

interface PullRequestLabelParams {
    id: number;
    label: string;
}

class RepoService {
    private org: string;
    private name: string;

    constructor({ org, name }: RepoServiceProps) {
        this.org = org;
        this.name = name;
    }

    // jest is a pain in the backside when using top level awaits so we have to do this
    async getOctokit(): Promise<Octokit> {
        if (!octokit) {
            const privateKey = await getAppPrivateKey();
            const appId = await getConfig("GITHUB_APP_ID");
            const installationId = await getConfig("GITHUB_APP_INSTALLATION_ID");

            if (!privateKey || !appId || !installationId) {
                throw new Error("Missing required GitHub App configuration");
            }

            octokit = new Octokit({
                authStrategy: createAppAuth,
                auth: {
                    appId,
                    installationId,
                    privateKey,
                },
            });
        }

        return octokit;
    }

    async getInfo() {
        const octokit = await this.getOctokit();

        const { data } = await octokit.request(`GET /repos/{owner}/{repo}`, {
            owner: this.org,
            repo: this.name
        });

        return data;
    }

    async getLanguages() {
        const octokit = await this.getOctokit();

        const { data } = await octokit.request(`GET /repos/{owner}/{repo}/languages`, {
            owner: this.org,
            repo: this.name
        });

        return data;
    }

    async getPullRequestMeta({ id }: PullRequestParams) {
        const octokit = await this.getOctokit();

        const { data } = await octokit.request(`GET /repos/{owner}/{repo}/pulls/{pull_number}`, {
            owner: this.org,
            repo: this.name,
            pull_number: id
        });

        return data;
    }

    async getPullRequestDiff({ id }: PullRequestParams) {
        const octokit = await this.getOctokit();

        const { data } = await octokit.request(`GET /repos/{owner}/{repo}/pulls/{pull_number}`, {
            owner: this.org,
            repo: this.name,
            pull_number: id,
            mediaType: {
                format: "diff"
            }
        });

        return data;
    }

    async createPullRequestComment({ id, message }: PullRequestCommentParams) {
        const octokit = await this.getOctokit();

        const result = await octokit.request(`POST /repos/{owner}/{repo}/issues/{issue_number}/comments`, {
            owner: this.org,
            repo: this.name,
            issue_number: id,
            body: message
        });

        return result.data;
    }

    async updateComment({ id, message }: CommentUpdateParams) {
        const octokit = await this.getOctokit();

        const result = await octokit.request(`PATCH /repos/{owner}/{repo}/issues/comments/{comment_id}`, {
            owner: this.org,
            repo: this.name,
            comment_id: id,
            body: message
        });

        return result.data;
    }

    async reactToComment({ id, reaction }: CommentReactionParams) {
        const octokit = await this.getOctokit();

        await octokit.request(`POST /repos/{owner}/{repo}/issues/comments/{comment_id}/reactions`, {
            owner: this.org,
            repo: this.name,
            comment_id: id,
            content: reaction,
        });
    }

    async addLabelToPullRequest({ id, label }: PullRequestLabelParams) {
        const octokit = await this.getOctokit();

        await octokit.request(`POST /repos/{owner}/{repo}/issues/{issue_number}/labels`, {
            owner: this.org,
            repo: this.name,
            issue_number: id,
            labels: [label],
        });
    }
}

export {
    RepoService,
};
