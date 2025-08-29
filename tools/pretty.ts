// TODO: Make this module cleaner and more readable, all the GitHub formatting is making it pretty wild

import messages from "../settings/messages.json" with { type: "json" };

interface FileUrls {
    [filePath: string]: string;
}

interface CodeExample {
    language: string;
    code: string;
}

interface Resource {
    title: string;
    link: string;
}

interface OptionalSuggestionFields {
    code_example?: CodeExample;
    resource?: Resource;
}

interface Suggestion {
    title: string;
    file: string;
    description: string;
    optional?: OptionalSuggestionFields;
}

interface Changelog {
    added: string[];
    changed: string[];
    deprecated: string[];
    removed: string[];
    fixed: string[];
    security: string[];
    [key: string]: string[];
}

interface PullRequest {
    id: number;
}

interface PrettyReviewParams {
    pullRequest: PullRequest;
    summary: string;
    changelog: Changelog;
    complexity: "low" | "medium" | "high";
    suggestions: Suggestion[];
    finalThoughts: string;
    securityAudit: Suggestion[];
    githubFileUrls: FileUrls;
}

const codeComplexityMap = {
    "low": "Low 🟢",
    "medium": "Medium 🟠",
    "high": "High 🔴",
};

const changelogCategoriesMap: {[key: string]: string} = {
    "added": "**Added**",
    "changed": "**Changed**",
    "deprecated": "**Deprecated**",
    "removed": "**Removed**",
    "fixed": "**Fixed**",
    "security": "**Security**",
};

export function makeReviewPretty({
    pullRequest,
    summary,
    changelog,
    complexity,
    suggestions,
    finalThoughts,
    securityAudit,
    githubFileUrls
}: PrettyReviewParams): string {
    function mapSuggestions(suggestions: Suggestion[]): string[] {
        return suggestions.map((suggestion, index) => {
            let suggestionText = `${index > 0 ? "\n\n" : ""}${index + 1}. **${suggestion.title}** In [\`${suggestion.file}\`](${githubFileUrls[suggestion.file]})\n   ${suggestion.description}`;
            
            if (suggestion?.optional?.code_example) {
                suggestionText += `\n\n   <details>\n   <summary>Code Example:</summary>\n\n   \`\`\`${suggestion.optional.code_example.language}\n   ${suggestion.optional.code_example.code.split("\n").join("\n   ")}\n   \`\`\`\n\n   </details>`;
            }
    
            if (suggestion?.optional?.resource) {
                suggestionText += `\n\n   Learn More: [${suggestion.optional.resource.title}](${suggestion.optional.resource.link})\n`;
            }
    
            return suggestionText;
        });
    }

    function mapChangeLog(changelog: Changelog): string[] {
        return Object.keys(changelog).reduce<string[]>((mappedChangelog, category) => {
            if (changelog[category].length === 0) return mappedChangelog;

            mappedChangelog.push(`${changelogCategoriesMap[category]}\n${changelog[category].map((change) => `- ${change}`).join("\n")}`);
            
            return mappedChangelog;
        }, []);
    }

    const mappedSuggestions = mapSuggestions(suggestions);
    const mappedSecuritySuggestions = mapSuggestions(securityAudit);
    const mappedChangelog = mapChangeLog(changelog);

    return `## ${messages.BRAND_NAME}: PR #${pullRequest.id}\n\n`
        + `### Summary Report 📋\n${summary}\n\n`
        + `### Changelog 📚\n${mappedChangelog.length === 0 ? "No changes to log... 🤷‍♂️" : mappedChangelog.join("\n\n")}\n\n`
        + `### Change Complexity = ${codeComplexityMap[complexity]}\n\n`
        + `### Suggestions 💡\n${mappedSuggestions.length === 0 ? "No suggestions, straightforward enough... 🤷‍♂️" : mappedSuggestions.join("\n")}\n\n`
        + `### OWASP & CWE Security Vulnerabilities 🛡️\n${mappedSecuritySuggestions.length === 0 ? "No vulnerbilities found ✅" : mappedSecuritySuggestions.join("\n")}\n\n`
        + `### Final Thoughts 🚀\n${finalThoughts}\n\n`
        + `> _**👋 Feedback**_\n> As this service is currently in its early phase, your feedback is incredibly valuable. Please share your thoughts and suggestions regarding my analysis through our [feedback form](https://github.com/markdorrell/pullpal/issues/new/choose).`;
}
