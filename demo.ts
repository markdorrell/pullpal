import { ReviewService } from "./services/review.js";
    
const orgName = "demo-org";
const repositoryName = "demo-repo";
const pullRequestId = 6431; // Changed to number type

const reviewService = new ReviewService({
    orgName,
    repositoryName,
});

const review = await reviewService.analyzePullRequest({
    pullRequestId,
});

await reviewService.deliverReview({
    pullRequestId,
    review,
});

await reviewService.addDeliveredLabelToPullRequest({
    pullRequestId,
});
