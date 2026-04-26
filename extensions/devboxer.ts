/**
 * pi-devboxer
 *
 * A pi (https://pi.dev) extension that wraps the DevBoxer CLI
 * (https://devboxer.com) so the LLM can create, list, and pull
 * DevBoxer tasks from inside a pi session.
 *
 * Setup:
 *   1. npm install -g @devboxer/cli
 *   2. devboxer auth          (one-time, opens browser)
 *   3. pi install git:github.com/leonj1/pi-devboxer
 */

import { StringEnum } from "@mariozechner/pi-ai";
import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { Type } from "typebox";

const MODELS = [
	"opus",
	"claude-opus-4-6",
	"sonnet",
	"haiku",
	"amp",
	"gpt-5-low",
	"gpt-5-medium",
	"gpt-5",
	"gpt-5-high",
	"gpt-5.1-low",
	"gpt-5.1-medium",
	"gpt-5.1",
	"gpt-5.1-high",
	"gpt-5.2-low",
	"gpt-5.2-medium",
	"gpt-5.2",
	"gpt-5.2-high",
	"gpt-5.4-low",
	"gpt-5.4-medium",
	"gpt-5.4",
	"gpt-5.4-high",
	"gpt-5.4-xhigh",
	"gpt-5.1-codex-max-low",
	"gpt-5.1-codex-max-medium",
	"gpt-5.1-codex-max",
	"gpt-5.1-codex-max-high",
	"gpt-5.1-codex-max-xhigh",
	"gpt-5-codex-low",
	"gpt-5-codex-medium",
	"gpt-5-codex-high",
	"gpt-5.2-codex-low",
	"gpt-5.2-codex-medium",
	"gpt-5.2-codex-high",
	"gpt-5.2-codex-xhigh",
	"gpt-5.3-codex",
	"gpt-5.3-codex-low",
	"gpt-5.3-codex-medium",
	"gpt-5.3-codex-high",
	"gpt-5.3-codex-xhigh",
	"gemini-3.1-pro-preview",
	"gemini-3-pro",
	"gemini-2.5-pro",
	"grok-code",
	"qwen3-coder",
	"kimi-k2",
	"glm-4.6",
	"opencode/gemini-2.5-pro",
] as const;

const TIMEOUT_MS = 60_000;

export default function devboxerExtension(pi: ExtensionAPI) {
	async function run(args: string[], signal?: AbortSignal) {
		const res = await pi.exec("devboxer", args, { signal, timeout: TIMEOUT_MS });
		const stdout = res.stdout?.trim() ?? "";
		const stderr = res.stderr?.trim() ?? "";
		if (res.code !== 0) {
			throw new Error(`devboxer ${args.join(" ")} exited ${res.code}\n${stderr || stdout}`);
		}
		return { stdout, stderr };
	}

	pi.registerTool({
		name: "devboxer_create",
		label: "DevBoxer Create",
		description:
			"Create a new DevBoxer task. Defaults to the current repo and branch. " +
			"Use mode='plan' to start in plan mode (no writes until approval).",
		promptSnippet: "Create a DevBoxer task and dispatch it to a remote agent",
		promptGuidelines: [
			"Use devboxer_create when the user asks to dispatch work to DevBoxer or to spin off an autonomous task.",
		],
		parameters: Type.Object({
			message: Type.String({ description: "Task description / prompt for the remote agent" }),
			repo: Type.Optional(Type.String({ description: "owner/repo (defaults to current git repo)" })),
			branch: Type.Optional(Type.String({ description: "Base branch (defaults to current)" })),
			newBranch: Type.Optional(Type.Boolean({ description: "Create a new branch (default true)" })),
			mode: Type.Optional(StringEnum(["plan", "execute"] as const)),
			model: Type.Optional(StringEnum(MODELS)),
		}),
		async execute(_id, params, signal) {
			const args = ["create", params.message];
			if (params.repo) args.push("--repo", params.repo);
			if (params.branch) args.push("--branch", params.branch);
			if (params.newBranch === false) args.push("--no-new-branch");
			if (params.mode) args.push("--mode", params.mode);
			if (params.model) args.push("--model", params.model);

			const { stdout, stderr } = await run(args, signal);
			const text = stdout || stderr || "Task created.";
			return { content: [{ type: "text", text }], details: { stdout, stderr } };
		},
	});

	pi.registerTool({
		name: "devboxer_list",
		label: "DevBoxer List",
		description:
			"List DevBoxer tasks. When run inside a git repo, results are filtered to that repo automatically.",
		promptSnippet: "List existing DevBoxer tasks",
		promptGuidelines: [
			"Use devboxer_list when the user asks what DevBoxer tasks exist, are running, or have PRs open.",
		],
		parameters: Type.Object({}),
		async execute(_id, _params, signal) {
			const { stdout, stderr } = await run(["list"], signal);
			return {
				content: [{ type: "text", text: stdout || stderr || "(no tasks)" }],
				details: { stdout, stderr },
			};
		},
	});

	pi.registerTool({
		name: "devboxer_pull",
		label: "DevBoxer Pull",
		description:
			"Pull a DevBoxer task's session data to the local machine. Provide the task id from the task URL.",
		promptSnippet: "Pull a DevBoxer task locally by id",
		promptGuidelines: [
			"Use devboxer_pull when the user wants to bring a DevBoxer task's session data into the current working tree.",
		],
		parameters: Type.Object({
			taskId: Type.String({ description: "Task id (the segment after /tasks/ in the URL)" }),
		}),
		async execute(_id, params, signal) {
			const { stdout, stderr } = await run(["pull", params.taskId], signal);
			return {
				content: [{ type: "text", text: stdout || stderr || "Pulled." }],
				details: { stdout, stderr },
			};
		},
	});

	pi.registerCommand("devboxer", {
		description: "Create a DevBoxer task from the editor: /devboxer <message>",
		handler: async (args, ctx) => {
			const message = args.trim();
			if (!message) {
				ctx.ui.notify("Usage: /devboxer <task message>", "warning");
				return;
			}
			ctx.ui.setStatus("devboxer", "Creating task...");
			try {
				const res = await pi.exec("devboxer", ["create", message], { timeout: TIMEOUT_MS });
				if (res.code !== 0) {
					ctx.ui.notify(`devboxer failed: ${res.stderr || res.stdout}`, "error");
				} else {
					ctx.ui.notify(res.stdout?.trim() || "Task created", "success");
				}
			} finally {
				ctx.ui.setStatus("devboxer", "");
			}
		},
	});
}
