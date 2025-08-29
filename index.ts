import userSettings from "./settings/users.json" with { type: "json" };
import { ReviewService } from "./services/review.js";

interface PullRequestEvent {
  action: string;
  pull_request: {
    draft: boolean;
    number: number;
    user: {
      login: string;
    };
    head: {
      repo: {
        name: string;
      };
    };
  };
  repository: {
    owner: {
      login: string;
    };
    name: string;
  };
}

interface CommentEvent {
  action: string;
  issue: {
    number: number;
    pull_request?: unknown;
  };
  comment: {
    id: number;
    body: string;
    user: {
      login: string;
    };
  };
  repository: {
    owner: {
      login: string;
    };
    name: string;
  };
}

interface EventRecord {
  body: string;
}

interface LambdaEvent {
  Records: EventRecord[];
}

type UserSettings = {
  [environment: string]: {
    users: string[];
  };
};

// check if the PR author is allowed to use the service
function isAuthorAuthorized(author: string): boolean {
    const nodeEnv = process.env.NODE_ENV || 'development';

    if (!userSettings[nodeEnv as keyof typeof userSettings]) {
        throw new Error(`User settings not found for ${nodeEnv} environment`);
    }

    const settings = userSettings[nodeEnv as keyof typeof userSettings] as { users: string[] };

    if (!settings.users) {
        throw new Error(`User list not found for ${nodeEnv} environment`);
    }

    // Wildcard "*" means everyone is authorized
    if (settings.users.includes("*")) {
        return true;
    }

    return settings.users.includes(author);
}

// event is triggered when a new pull request is opened, it's pretty much automatic analysis and review
export async function processPullRequestOpenedEvent({ event }: { event: PullRequestEvent }): Promise<void> {
    // we only serve newly opened pull requests
    if (!["opened", "ready_for_review"].includes(event.action)) return;

    // we don't serve draft pull requests
    if (event.pull_request.draft === true) return;

    const orgName = event.repository.owner.login;
    const repositoryName = event.pull_request.head.repo.name;
    const pullRequestId = event.pull_request.number;
    const author = event.pull_request.user.login;

    // check if author is authorized to use this service
    if (!isAuthorAuthorized(author)) return;

    const reviewService = new ReviewService({ orgName, repositoryName });
    const acknowledgement = await reviewService.ackowledgeReviewRequest({ pullRequestId });

    try {
        const review = await reviewService.analyzePullRequest({ pullRequestId });
        await reviewService.deliverReviewAsAcknowledgementUpdate({ ackowledgementId: acknowledgement.id, review });
        await reviewService.addDeliveredLabelToPullRequest({ pullRequestId });
    } catch (err) {
        await reviewService.deliverErrorAsAcknowledgementUpdate({ ackowledgementId: acknowledgement.id, error: err });
    }
}

// event is triggered when a comment is made on a pull request with the magic word `conjure`, we use this to trigger manual analysis and review
export async function processPullRequestCommentEvent({ event }: { event: CommentEvent }): Promise<void> {
    // only process new comments
    if (event.action !== "created") return;

    // we only serve issues of type pull request
    if (!event.issue.pull_request) return;

    const orgName = event.repository.owner.login;
    const repositoryName = event.repository.name;
    const pullRequestId = event.issue.number;
    const reviewRequestCommentId = event.comment.id;
    const pullRequestComment = event.comment.body;
    const author = event.comment.user.login;

    // check if author is authorized to use this service
    if (!isAuthorAuthorized(author)) return;

    // check if comment didn't include the magic word
    if (!pullRequestComment.includes("conjure")) return;

    const reviewService = new ReviewService({ orgName, repositoryName });
    await reviewService.ackowledgeReviewRequestComment({ reviewRequestCommentId });

    try {
        const review = await reviewService.analyzePullRequest({ pullRequestId });
        await reviewService.deliverReview({ pullRequestId, review });
        await reviewService.addDeliveredLabelToPullRequest({ pullRequestId });
    } catch (err) {
        await reviewService.deliverError({ pullRequestId, error: err });
    }
}

export const handler = async (event: LambdaEvent, context: unknown): Promise<void> => {
    console.log(event);

    for (const record of event.Records) {
        const eventData = JSON.parse(record.body);

        if (eventData.pull_request) {
            await processPullRequestOpenedEvent({ event: eventData as PullRequestEvent });
        } else if (eventData.issue) {
            await processPullRequestCommentEvent({ event: eventData as CommentEvent });
        }
    }
};
