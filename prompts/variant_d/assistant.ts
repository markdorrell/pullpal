interface PromptParams {
  repo: {
    languages: Record<string, number>;
  };
  pullRequest: {
    id?: number;
    title?: string;
    description?: string;
    diff: string;
  };
}

export const getPrompt = ({ repo, pullRequest }: PromptParams): string => `
    Pull Request Title: ${pullRequest.title}
    Pull Request Description: ${pullRequest.description}

    Repository languages:
    This JSON object lists the programming languages used in the repository, showing the amount of code in bytes for each language.
    The languages are ordered by prevalence, providing insight into the primary and secondary languages that influence the coding standards and practices of the project.

    ${JSON.stringify(repo.languages)}

    PR Diff:
    -------------
    ${pullRequest.diff}
    -------------
`;
