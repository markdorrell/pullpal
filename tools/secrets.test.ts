import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { getConfig, CONFIG_TYPES } from "./secrets.js";

describe("getConfig", () => {
    beforeEach(() => {
        jest.resetModules();
    });

    test("returns environment variable", async () => {
        process.env.MY_SECRET = "secretValue";
        
        const secret = await getConfig("MY_SECRET");
        expect(secret).toBe("secretValue");
    });

    test("returns undefined when environment variable is not set", async () => {
        delete process.env.MY_SECRET;
        
        const secret = await getConfig("MY_SECRET");
        expect(secret).toBeUndefined();
    });

    afterEach(() => {
        delete process.env.MY_SECRET;
    });
});
