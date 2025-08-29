import messages from "../../settings/messages.json" with { type: "json" };

interface PromptParams {
  repo: {
    languages: string;
  };
  pullRequest: {
    id: number;
    title?: string;
    description?: string;
    diff?: string;
  };
}

export const getPrompt = ({ repo, pullRequest }: PromptParams): string => `
    Pull Request Title: ${pullRequest.title || "No title provided"}
    Pull Request Description: ${pullRequest.description || "No description provided"}

    Repository languages:
    This JSON object lists the programming languages used in the repository, showing the amount of code in bytes for each language.
    The languages are ordered by prevalence, providing insight into the primary and secondary languages that influence the coding standards and practices of the project.

    ${repo.languages}

    Format your response as follows:

    ## ${messages.BRAND_NAME} (_${process.env.NODE_ENV}_version_c_): Pull Request #${pullRequest.id}

    ### Summary Report 📋
    [Insert summary overview]

    ### Changelog 📚
    - [Entry 1]
    - [Entry 2]
    - [Entry 3]

    ### Change Complexity = [Insert code complexity]

    ### Suggestions 💡
    [Numbered list of suggestions, ordered by importance]

    Remember to highlight critical issues with ⚠️ and provide CWE references for security vulnerabilities.
`;
