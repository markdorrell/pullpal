/**
 * Simple configuration and secrets management for PullPal
 * 
 * This module provides access to configuration values from environment variables.
 * For local development, create a .env file in the root directory.
 * For production, set environment variables in your hosting environment.
 */

// Legacy constants kept for backward compatibility
export const CONFIG_TYPES = {
    ENV: "ENV"
};

/**
 * Get a configuration value from environment variables
 * 
 * @param {string} name - The name of the environment variable
 * @returns {string|undefined} The value of the environment variable or undefined if not set
 */
export async function getConfig(name: string): Promise<string | undefined> {
    return process.env[name];
}
