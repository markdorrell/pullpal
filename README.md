# :brain: PullPal: Your AI Pull Request Assistant

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🔍 What Does It Do?

PullPal is an open source AI-powered service that revolutionizes code reviews on GitHub. Here's what it delivers for each Pull Request:

- **Concise Summary**
  - Quickly grasps all changes in your PR and provides a concise overview of your work.
- **Actionable Suggestions**
  - You'll receive AI powered code suggestions on your PR!
  - Targets bug fixes, performance enhancements, and security improvements.
- **Security Scan**
  - Checks your Pull Request for OWASP & CWE vulnerabilities.
- **Complexity Badge**
  - Displays the complexity level of the changes in your PR.
- **CHANGELOG**
  - Auto-generates a detailed log of code changes, fully compliant with CHANGELOG specs.

## 🚀 Benefits at a Glance

- **Saves Time**
  - Eliminates the need for manual summaries, let the AI do the heavy lifting.
- **Enhanced Code Quality Suggestions**
  - Sharpens focus on resolving bugs, optimizing performance, and sealing security gaps. Empowered by best practices to elevate code integrity.
- **Robust Security Scans**
  - Proactively scans for OWASP & CWE vulnerabilities, significantly boosting the security posture of your code.
- **Extra Layer Of Protection**
  - Adds a critical review layer, with urgent issues flagged by :warning: for immediate attention. This is especially relevant in helping prevent production security vulnerabilities and performance bottlenecks!
- **Learning & Development**
  - Embeds educational links within suggestions to foster skill enhancement and best practice adherence.
- **Documentation Excellence**
  - Automatically crafts comprehensive CHANGELOGs detailing additions, updates, and fixes, improving project tracking.

## ⚙️ Core Features

- **Adaptable**
  - Seamlessly adapts to different technologies and languages, delivering immediate value across all projects.
- **Data Privacy First**
  - Ensures no public training on your Pull Request data, keeping your code secure.
- **Universal Compatibility**
  - Functions across all GitHub repositories and technologies.
- **Open Source**
  - Fully open source, allowing you to customize and extend as needed.

## 🤖 Core Model

- **AI Flexibility**
  - Supports multiple AI providers including Claude and OpenAI models.
  - Default configuration uses `claude-3.5-sonnet` for analysis capabilities.

## 📖 Compatible With
- Various technologies and programming languages. Automatically adapts to your repo's settings to provide tailored insights.

## 🔗 Examples
- See the examples folder for sample outputs and use cases.

## �️ Installation & Setup

### Prerequisites
- Node.js 22.x
- A GitHub account with permission to create GitHub Apps
- An API key for one of the supported AI services (Claude or OpenAI)

### Quick Start
1. Clone this repository
2. Copy `example.env` to `.env` and fill in your credentials
3. Install dependencies with `npm install`
4. Start the service with `npm start`

For detailed setup instructions, see our [Setup Guide](docs/setup.md).

## 🙋 Contributing
Contributions are welcome! Please see our [Contributing Guidelines](CONTRIBUTING.md) for more information.

## 🤙 Support
Got some feedback? Maybe a feature request or bug report? Open an issue in this repository.

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
