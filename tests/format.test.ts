import { describe, expect, it } from "vitest";
import { formatTranscript } from "../src/format.js";

describe("formatTranscript", () => {
	it("formats user and assistant messages in branch order", () => {
		const result = formatTranscript([
			message("user", "Build thing"),
			message("assistant", [{ type: "text", text: "Done" }]),
		]);

		expect(result).toEqual({
			messageCount: 2,
			text: "User:\nBuild thing\n\nAssistant:\nDone",
		});
	});

	it("skips tool, custom, and non-message entries", () => {
		const result = formatTranscript([
			{ type: "custom", customType: "state", data: { ok: true } },
			message("toolResult", [{ type: "text", text: "tool output" }]),
			{ type: "message", message: { role: "custom", content: "hidden" } },
			{ type: "model_change", provider: "x", modelId: "y" },
			message("user", "Only this"),
		]);

		expect(result).toEqual({
			messageCount: 1,
			text: "User:\nOnly this",
		});
	});

	it("handles text arrays and image placeholders", () => {
		const result = formatTranscript([
			message("user", [
				{ type: "text", text: "Look" },
				{ type: "image", mimeType: "image/png", data: "base64" },
				{ type: "image", source: { mediaType: "image/jpeg" }, data: "base64" },
			]),
			message("assistant", [
				{ type: "thinking", thinking: "hidden" },
				{ type: "text", text: "I see it." },
				{ type: "toolCall", name: "read", arguments: {} },
			]),
		]);

		expect(result).toEqual({
			messageCount: 2,
			text: "User:\nLook\n[image: image/png]\n[image: image/jpeg]\n\nAssistant:\nI see it.",
		});
	});
});

function message(role: string, content: unknown) {
	return {
		type: "message",
		message: {
			role,
			content,
		},
	};
}
