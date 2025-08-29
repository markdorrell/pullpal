import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { processPullRequestCommentEvent, processPullRequestOpenedEvent } from "./index.js";
import { ReviewService } from "./services/review.js";

jest.mock("./settings/users.json", () => ({
  beta: {
    users: ["markdorrell"]
  }
}), { virtual: true });

const mockAnalyzePullRequest = jest.fn();
const mockAckowledgeReviewRequest = jest.fn();
const mockAckowledgeReviewRequestComment = jest.fn();
const mockDeliverReview = jest.fn();
const mockDeliverReviewAsAcknowledgementUpdate = jest.fn();
const mockDeliverErrorAsAcknowledgementUpdate = jest.fn();
const mockAddDeliveredLabelToPullRequest = jest.fn();
const mockDeliverError = jest.fn();

jest.mock("./services/review", () => {
    return {
        ReviewService: jest.fn().mockImplementation(() => ({
            analyzePullRequest: mockAnalyzePullRequest,
            ackowledgeReviewRequest: mockAckowledgeReviewRequest,
            ackowledgeReviewRequestComment: mockAckowledgeReviewRequestComment,
            deliverReview: mockDeliverReview,
            deliverReviewAsAcknowledgementUpdate: mockDeliverReviewAsAcknowledgementUpdate,
            deliverError: mockDeliverError,
            deliverErrorAsAcknowledgementUpdate: mockDeliverErrorAsAcknowledgementUpdate,
            addDeliveredLabelToPullRequest: mockAddDeliveredLabelToPullRequest,
        }))
    };
});

const mockOrgName = "test-org";
const mockRepoName = "test-repo";
const validAuthor = "markdorrell";

describe("processPullRequestOpenedEvent", () => {
    beforeEach(() => {
        process.env.NODE_ENV = "beta";
    });

    test("should not process request event action is not 'opened' or 'ready_for_review'", async () => {
        await processPullRequestOpenedEvent({
            event: {
                action: "closed",
                pull_request: {
                    draft: false,
                    number: 1,
                    user: {
                        login: validAuthor
                    },
                    head: {
                        repo: {
                            name: mockRepoName
                        }
                    }
                },
                repository: {
                    owner: {
                        login: mockOrgName
                    },
                    name: mockRepoName
                }
            }
        });

        expect(mockAckowledgeReviewRequestComment).not.toHaveBeenCalled();
    });

    test("should not process request if pull request is a draft", async () => {
        await processPullRequestOpenedEvent({
            event: {
                action: "opened",
                pull_request: {
                    draft: true,
                    number: 1,
                    user: {
                        login: validAuthor
                    },
                    head: {
                        repo: {
                            name: mockRepoName
                        }
                    }
                },
                repository: {
                    owner: {
                        login: mockOrgName
                    },
                    name: mockRepoName
                }
            }
        });

        expect(mockAckowledgeReviewRequestComment).not.toHaveBeenCalled();
    });

    test("should not process request if author is not authorized", async () => {
        await processPullRequestOpenedEvent({
            event: {
                action: "opened",
                pull_request: {
                    draft: false,
                    number: 1,
                    user: {
                        login: "imposter"
                    },
                    head: {
                        repo: {
                            name: mockRepoName
                        }
                    }
                },
                repository: {
                    name: mockRepoName,
                    owner: {
                        login: mockOrgName
                    }
                }
            }
        });

        expect(mockAckowledgeReviewRequestComment).not.toHaveBeenCalled();
    });

    test("should process request successfully", async () => {
        const mockEvent = {
            action: "opened",
            pull_request: {
                number: 1,
                draft: false,
                user: {
                    login: validAuthor
                },
                head: {
                    repo: {
                        name: mockRepoName
                    }
                }
            },
            repository: {
                name: mockRepoName,
                owner: {
                    login: mockOrgName
                }
            }
        };

        const mockReview = "Super sick review!";
        // @ts-ignore - Ignoring "never" type error for tests
        mockAnalyzePullRequest.mockResolvedValue(mockReview);

        const mockAckowledgement = { id: 1 };
        // @ts-ignore - Ignoring "never" type error for tests
        mockAckowledgeReviewRequest.mockResolvedValue(mockAckowledgement);

        await processPullRequestOpenedEvent({
            event: mockEvent,
        });

        expect(ReviewService).toBeCalledTimes(1);
        expect(ReviewService).toBeCalledWith({ orgName: mockOrgName, repositoryName: mockRepoName });

        expect(mockAckowledgeReviewRequest).toHaveBeenCalledWith({ pullRequestId: mockEvent.pull_request.number });
        expect(mockAckowledgeReviewRequest).toHaveBeenCalledTimes(1);

        expect(mockAnalyzePullRequest).toHaveBeenCalledWith({ pullRequestId: mockEvent.pull_request.number });
        expect(mockAnalyzePullRequest).toHaveBeenCalledTimes(1);

        expect(mockDeliverReviewAsAcknowledgementUpdate).toHaveBeenCalledWith({ ackowledgementId: mockAckowledgement.id, review: mockReview });
        expect(mockDeliverReviewAsAcknowledgementUpdate).toHaveBeenCalledTimes(1);

        expect(mockAddDeliveredLabelToPullRequest).toHaveBeenCalledWith({ pullRequestId: mockEvent.pull_request.number });
        expect(mockAddDeliveredLabelToPullRequest).toHaveBeenCalledTimes(1);

        expect(mockDeliverErrorAsAcknowledgementUpdate).not.toHaveBeenCalled();
    });
    
    test("should handle request failure", async () => {
        const mockEvent = {
            action: "opened",
            pull_request: {
                number: 1,
                draft: false,
                user: {
                    login: validAuthor
                },
                head: {
                    repo: {
                        name: mockRepoName
                    }
                }
            },
            repository: {
                name: mockRepoName,
                owner: {
                    login: mockOrgName
                }
            }
        };

        const mockAckowledgement = { id: 1 };
        // @ts-ignore - Ignoring "never" type error for tests
        mockAckowledgeReviewRequest.mockResolvedValue(mockAckowledgement);

        const mockError = new Error("Something went wrong!");

        mockAnalyzePullRequest.mockImplementation(() => {
            throw mockError;
        });

        await processPullRequestOpenedEvent({
            event: mockEvent,
        });

        expect(mockDeliverReviewAsAcknowledgementUpdate).not.toHaveBeenCalled();
        expect(mockAddDeliveredLabelToPullRequest).not.toHaveBeenCalled();
        expect(mockDeliverErrorAsAcknowledgementUpdate).toHaveBeenCalledWith({ ackowledgementId: mockAckowledgement.id, error: mockError });
    });

    
    afterEach(() => {
        delete process.env.NODE_ENV;
        jest.clearAllMocks();
    });
});

describe("processPullRequestCommentEvent", () => {
    const magicWord = "conjure";

    beforeEach(() => {
        process.env.NODE_ENV = "beta";
    });

    test("should not process request if event.action !== 'action'", async () => {
        await processPullRequestCommentEvent({
            event: {
                action: "edited",
                issue: {
                    number: 1,
                    pull_request: true
                },
                comment: {
                    id: 1,
                    body: "test",
                    user: {
                        login: validAuthor
                    }
                },
                repository: {
                    name: mockRepoName,
                    owner: {
                        login: mockOrgName
                    }
                }
            }
        });

        expect(mockAckowledgeReviewRequestComment).not.toHaveBeenCalled();
    });

    test("should not process request if issue event is not of type pull request", async () => {
        await processPullRequestCommentEvent({
            event: {
                action: "created",
                issue: {
                    number: 1,
                    pull_request: false
                },
                comment: {
                    id: 1,
                    body: "test",
                    user: {
                        login: validAuthor
                    }
                },
                repository: {
                    name: mockRepoName,
                    owner: {
                        login: mockOrgName
                    }
                }
            }
        });

        expect(mockAckowledgeReviewRequestComment).not.toHaveBeenCalled();
    });

    test("should not process request if author is not authorized", async () => {
        await processPullRequestCommentEvent({
            event: {
                action: "created",
                issue: {
                    number: 1,
                    pull_request: true
                },
                repository: {
                    name: mockRepoName,
                    owner: {
                        login: mockOrgName
                    }
                },
                comment: {
                    id: 1,
                    body: "test",
                    user: {
                        login: "imposter"
                    }
                }
            }
        });

        expect(mockAckowledgeReviewRequestComment).not.toHaveBeenCalled();
    });

    test("should not process request if comment doesn't include magic word", async () => {
        await processPullRequestCommentEvent({
            event: {
                action: "created",
                issue: {
                    number: 1,
                    pull_request: true
                },
                repository: {
                    name: mockRepoName,
                    owner: {
                        login: mockOrgName
                    }
                },
                comment: {
                    id: 1,
                    body: "urgh",
                    user: {
                        login: validAuthor
                    }
                }
            }
        });

        expect(mockAckowledgeReviewRequestComment).not.toHaveBeenCalled();
    });

    test("should process request successfully", async () => {
        const mockEvent = {
            action: "created",
            issue: {
                number: 1,
                pull_request: true
            },
            repository: {
                name: mockRepoName,
                owner: {
                    login: mockOrgName
                }
            },
            comment: {
                id: 1,
                body: magicWord,
                user: {
                    login: validAuthor
                }
            }
        };

        const mockReview = "Super sick review!";
        // @ts-ignore - Ignoring "never" type error for tests
        mockAnalyzePullRequest.mockResolvedValue(mockReview);

        await processPullRequestCommentEvent({
            event: mockEvent,
        });

        expect(ReviewService).toBeCalledTimes(1);
        expect(ReviewService).toBeCalledWith({ orgName: mockOrgName, repositoryName: mockRepoName });

        expect(mockAckowledgeReviewRequestComment).toHaveBeenCalledWith({ 
            reviewRequestCommentId: mockEvent.comment.id 
        });
        expect(mockAckowledgeReviewRequestComment).toHaveBeenCalledTimes(1);

        expect(mockAnalyzePullRequest).toHaveBeenCalledWith({ 
            pullRequestId: mockEvent.issue.number
        });
        expect(mockAnalyzePullRequest).toHaveBeenCalledTimes(1);

        expect(mockDeliverReview).toHaveBeenCalledWith({ 
            pullRequestId: mockEvent.issue.number, 
            review: mockReview 
        });
        expect(mockDeliverReview).toHaveBeenCalledTimes(1);

        expect(mockAddDeliveredLabelToPullRequest).toHaveBeenCalledWith({ pullRequestId: mockEvent.issue.number });
        expect(mockAddDeliveredLabelToPullRequest).toHaveBeenCalledTimes(1);

        expect(mockDeliverError).not.toHaveBeenCalled();
    });
    
    test("should handle analysis error", async () => {
        const mockEvent = {
            action: "created",
            issue: {
                number: 1,
                pull_request: true
            },
            repository: {
                name: mockRepoName,
                owner: {
                    login: mockOrgName
                }
            },
            comment: {
                id: 1,
                body: magicWord,
                user: {
                    login: validAuthor
                }
            }
        };
        
        const mockError = new Error("Analysis failed");
        mockAnalyzePullRequest.mockImplementation(() => {
            throw mockError;
        });

        await processPullRequestCommentEvent({
            event: mockEvent,
        });

        expect(mockAckowledgeReviewRequestComment).toHaveBeenCalled();
        expect(mockAnalyzePullRequest).toHaveBeenCalled();
        expect(mockDeliverError).toHaveBeenCalledWith({
            pullRequestId: mockEvent.issue.number,
            error: mockError
        });
    });
    
    afterEach(() => {
        delete process.env.NODE_ENV;
        jest.clearAllMocks();
    });
});
