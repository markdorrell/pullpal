# Contributing to PullPal

Thank you for considering contributing to PullPal! This document outlines the process for contributing to the project.

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## How to Contribute

### Reporting Bugs

Bug reports help us improve! If you find a bug:

1. Check if the bug has already been reported in the [Issues](https://github.com/markdorrell/pullpal/issues).
2. If not, create a new issue. Include a clear title, description, steps to reproduce, expected behavior, and actual behavior.
3. If possible, add code examples, screenshots, or other relevant information.

### Suggesting Features

We welcome feature suggestions:

1. Check if the feature has already been suggested in the [Issues](https://github.com/markdorrell/pullpal/issues).
2. If not, create a new issue. Include a clear title and detailed description of the proposed feature and why it would be beneficial.

### Pull Requests

1. Fork the repository
2. Create a new branch from `main`
3. Make your changes
4. Add or update tests as needed
5. Ensure all tests pass with `npm test`
6. Submit a pull request

## Development Setup

1. Clone the repository
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` and fill in the required values
4. Run tests: `npm test`
5. Start the service: `npm start`

## Environment Variables

See `.env.example` for required environment variables.

## Testing

Run tests with: `npm test`

All new features and bug fixes should include tests.

## Code Style

This project uses ESLint for code formatting. Please ensure your code meets the style guidelines by running:

```
npm run lint
```

## License

By contributing, you agree that your contributions will be licensed under the project's [MIT License](LICENSE).
