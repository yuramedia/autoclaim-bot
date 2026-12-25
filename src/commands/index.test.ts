import { describe, test, expect } from "bun:test";
import { commands, commandsData } from "./index";

describe("commands auto-discovery (import.meta.glob)", () => {
    test("discovers every command file and excludes index/test files", () => {
        const commandFiles = Array.from(new Bun.Glob("./*.ts").scanSync({ cwd: import.meta.dir }))
            .map(file => file.replaceAll("\\", "/").replace(/^\.\//, ""))
            .filter(file => file !== "index.ts" && !file.endsWith(".test.ts"));

        expect(commandFiles.length).toBeGreaterThan(0);
        expect(commands.length).toBe(commandFiles.length);
        expect(commandsData.length).toBe(commands.length);
        expect(commandsData.every(data => typeof data.name === "string" && data.name.length > 0)).toBe(true);
        expect(commands.every(cmd => typeof cmd.execute === "function")).toBe(true);

        const names = commandsData.map(data => data.name);
        expect(new Set(names).size).toBe(names.length);
        expect(names).toContain("help");
        expect(names).toContain("embed-settings");
        expect(names).toContain("setup-silverpalace");
        expect(names).not.toContain("index");
        expect(names).not.toContain("subcr.test");
    });
});
