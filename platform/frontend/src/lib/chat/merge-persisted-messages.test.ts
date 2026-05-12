import type { UIMessage } from "@ai-sdk/react";
import { describe, expect, it } from "vitest";
import { mergePersistedMessageMetadata } from "./merge-persisted-messages";

describe("mergePersistedMessageMetadata", () => {
  it("hydrates live messages with persisted metadata", () => {
    const result = mergePersistedMessageMetadata({
      liveMessages: [
        createMessage({
          id: "live-user",
          role: "user",
          text: "Hello",
        }),
      ],
      persistedMessages: [
        createMessage({
          id: "db-user",
          role: "user",
          text: "Hello",
          metadata: { createdAt: "2026-05-12T08:00:00.000Z", order: 1 },
        }),
      ],
    });

    expect(result).toEqual([
      createMessage({
        id: "live-user",
        role: "user",
        text: "Hello",
        metadata: { createdAt: "2026-05-12T08:00:00.000Z", order: 1 },
      }),
    ]);
  });

  it("appends persisted assistant turns after a reload during streaming", () => {
    const result = mergePersistedMessageMetadata({
      liveMessages: [
        createMessage({
          id: "live-user",
          role: "user",
          text: "Write a haiku",
        }),
      ],
      persistedMessages: [
        createMessage({
          id: "db-user",
          role: "user",
          text: "Write a haiku",
          metadata: { createdAt: "2026-05-12T08:00:00.000Z" },
        }),
        createMessage({
          id: "db-assistant",
          role: "assistant",
          text: "Soft rain on the glass",
          metadata: { createdAt: "2026-05-12T08:00:02.000Z" },
        }),
      ],
    });

    expect(result).toEqual([
      createMessage({
        id: "live-user",
        role: "user",
        text: "Write a haiku",
        metadata: { createdAt: "2026-05-12T08:00:00.000Z" },
      }),
      createMessage({
        id: "db-assistant",
        role: "assistant",
        text: "Soft rain on the glass",
        metadata: { createdAt: "2026-05-12T08:00:02.000Z" },
      }),
    ]);
  });

  it("does not duplicate assistant turns already present in live state", () => {
    const result = mergePersistedMessageMetadata({
      liveMessages: [
        createMessage({
          id: "live-user",
          role: "user",
          text: "Write a haiku",
        }),
        createMessage({
          id: "live-assistant",
          role: "assistant",
          text: "Soft rain on the glass",
        }),
      ],
      persistedMessages: [
        createMessage({
          id: "db-user",
          role: "user",
          text: "Write a haiku",
          metadata: { createdAt: "2026-05-12T08:00:00.000Z" },
        }),
        createMessage({
          id: "db-assistant",
          role: "assistant",
          text: "Soft rain on the glass",
          metadata: { createdAt: "2026-05-12T08:00:02.000Z" },
        }),
      ],
    });

    expect(result).toEqual([
      createMessage({
        id: "live-user",
        role: "user",
        text: "Write a haiku",
        metadata: { createdAt: "2026-05-12T08:00:00.000Z" },
      }),
      createMessage({
        id: "live-assistant",
        role: "assistant",
        text: "Soft rain on the glass",
        metadata: { createdAt: "2026-05-12T08:00:02.000Z" },
      }),
    ]);
  });

  it("keeps the live message when content no longer matches persisted content", () => {
    const result = mergePersistedMessageMetadata({
      liveMessages: [
        createMessage({
          id: "live-assistant",
          role: "assistant",
          text: "Partial response",
        }),
      ],
      persistedMessages: [
        createMessage({
          id: "db-assistant",
          role: "assistant",
          text: "Completed response",
          metadata: { createdAt: "2026-05-12T08:00:02.000Z" },
        }),
      ],
    });

    expect(result).toEqual([
      createMessage({
        id: "live-assistant",
        role: "assistant",
        text: "Partial response",
      }),
    ]);
  });
});

function createMessage(params: {
  id: string;
  role: UIMessage["role"];
  text: string;
  metadata?: UIMessage["metadata"];
}): UIMessage {
  return {
    id: params.id,
    role: params.role,
    parts: [{ type: "text", text: params.text }],
    metadata: params.metadata,
  };
}
