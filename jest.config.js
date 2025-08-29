export default {
  transform: {
    "^.+\\.(js|ts)$": ["babel-jest", {
      presets: ["@babel/preset-env", "@babel/preset-typescript"],
      plugins: ["@babel/plugin-syntax-import-attributes"]
    }]
  },
  testEnvironment: "node",
  coverageProvider: "v8",
  extensionsToTreatAsEsm: [".ts"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1"
  },
  transformIgnorePatterns: [
    "/node_modules/(?!(universal-github-app-jwt|@octokit|universal-user-agent))"
  ]
};
