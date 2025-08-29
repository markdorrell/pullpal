import settings from "../settings/diff.json" with { type: "json" };
import { createHash } from "crypto";

interface FileUrls {
    [filePath: string]: string;
}

interface PullRequestUrlParams {
    pullRequestUrl: string;
    diff: string;
}

function cleanDiff(diff: string): string {
    // split diff into files
    const files = diff.split(/\n(?=diff --git a\/)/);

    // remove empty string at the beginning of diff array
    if (files[0] === "") files.shift();

    const filteredFiles = files.filter(file => {
        // use regex to capture the file path from the 'b/' part accurately
        // this is necessary because the file path can contain spaces, quotes etc.
        const regex = /b\/"?(.*?)"?(?:\s|$)/;
        const match = file.match(regex);
        const latestFilename = match ? match[1].toLowerCase() : '';

        const excludedExtensions = settings.exclusions.extensions;
        if (excludedExtensions.some(ext => latestFilename.endsWith(ext))) return false;

        const excludedFiles = settings.exclusions.files;
        if (excludedFiles.some(excludedFile => latestFilename.endsWith(excludedFile))) return false;

        return true;
    });

    // join files back together to form cleaned diff
    return filteredFiles.join('\n');
}

export function prepareDiff(diff: string): string {
    return cleanDiff(diff);
}

export function generateGitHubPullRequestFileUrls({ pullRequestUrl, diff }: PullRequestUrlParams): FileUrls {
    const filePathPattern = /diff --git a\/(.*?) b\/\1/g;
    const matches = diff.matchAll(filePathPattern);
    const filePaths = Array.from(matches, match => match[1]);

    const githubFileUrlsMap: FileUrls = {};

    for (const filePath of filePaths) {
        const gitHubFileUrl = `${pullRequestUrl}/files#diff-${createHash("sha256").update(filePath).digest("hex")}`;
        githubFileUrlsMap[filePath] = gitHubFileUrl;
    }

    return githubFileUrlsMap;
}
