import { describe, expect, it, vi } from "vitest";
import { copyAllTranscript, type CopyAllContext } from "../src/copyAll.js";

describe("copyAllTranscript", () => {
	it("does not call clipboard and warns when transcript is empty", async () => {
		const ctx = createContext([
			{ type: "message", message: { role: "toolResult", content: "nope" } },
		]);
		const writeClipboard = vi
			.fn<() => Promise<void>>()
			.mockResolvedValue(undefined);

		const result = await copyAllTranscript(ctx, writeClipboard);

		expect(result).toEqual({ copied: false, messageCount: 0, text: "" });
		expect(writeClipboard).not.toHaveBeenCalled();
		expect(ctx.ui.notify).toHaveBeenCalledWith(
			"No user or assistant messages to copy.",
			"warning",
		);
	});

	it("copies transcript once and notifies count", async () => {
		const ctx = createContext([
			{ type: "message", message: { role: "user", content: "Hi" } },
			{
				type: "message",
				message: {
					role: "assistant",
					content: [{ type: "text", text: "Hello" }],
				},
			},
		]);
		const writeClipboard = vi
			.fn<() => Promise<void>>()
			.mockResolvedValue(undefined);

		const result = await copyAllTranscript(ctx, writeClipboard);

		expect(result).toEqual({
			copied: true,
			messageCount: 2,
			text: "User:\nHi\n\nAssistant:\nHello",
		});
		expect(writeClipboard).toHaveBeenCalledOnce();
		expect(writeClipboard).toHaveBeenCalledWith(
			"User:\nHi\n\nAssistant:\nHello",
		);
		expect(ctx.ui.notify).toHaveBeenCalledWith(
			"Copied 2 messages to clipboard.",
			"info",
		);
	});

	it("notifies clipboard failure", async () => {
		const ctx = createContext([
			{ type: "message", message: { role: "user", content: "Hi" } },
		]);
		const writeClipboard = vi
			.fn<() => Promise<void>>()
			.mockRejectedValue(new Error("Clipboard denied"));

		const result = await copyAllTranscript(ctx, writeClipboard);

		expect(result).toEqual({
			copied: false,
			messageCount: 1,
			text: "User:\nHi",
			error: "Clipboard denied",
		});
		expect(writeClipboard).toHaveBeenCalledOnce();
		expect(ctx.ui.notify).toHaveBeenCalledWith("Clipboard denied", "error");
	});
});

function createContext(branch: readonly unknown[]): CopyAllContext {
	return {
		sessionManager: {
			getBranch: () => branch,
		},
		ui: {
			notify: vi.fn(),
		},
	};
}
