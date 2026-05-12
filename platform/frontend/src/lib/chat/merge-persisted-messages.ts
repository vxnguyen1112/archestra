import type { UIMessage } from "@ai-sdk/react";

export function mergePersistedMessageMetadata(params: {
  liveMessages: UIMessage[];
  persistedMessages: UIMessage[];
}): UIMessage[] {
  const matchedPersistedIndexes = new Set<number>();

  const mergedLiveMessages = params.liveMessages.map((liveMessage) => {
    if (hasCreatedAtMetadata(liveMessage)) {
      return liveMessage;
    }

    const persistedIndex = params.persistedMessages.findIndex(
      (persistedMessage, index) =>
        !matchedPersistedIndexes.has(index) &&
        messagesHaveSameRenderableContent({
          liveMessage,
          persistedMessage,
        }),
    );

    if (persistedIndex === -1) {
      return liveMessage;
    }

    matchedPersistedIndexes.add(persistedIndex);
    const persistedMessage = params.persistedMessages[persistedIndex];

    return {
      ...liveMessage,
      metadata: {
        ...getObjectMetadata(persistedMessage),
        ...getObjectMetadata(liveMessage),
      },
    };
  });

  if (!isAwaitingAssistantTurn(params.liveMessages)) {
    return mergedLiveMessages;
  }

  const lastMatchedPersistedIndex = Math.max(...matchedPersistedIndexes, -1);
  const trailingPersistedMessages = params.persistedMessages.filter(
    (_persistedMessage, index) =>
      index > lastMatchedPersistedIndex && !matchedPersistedIndexes.has(index),
  );

  return [...mergedLiveMessages, ...trailingPersistedMessages];
}

function isAwaitingAssistantTurn(messages: UIMessage[]) {
  if (messages.length === 0) {
    return true;
  }

  return messages.at(-1)?.role === "user";
}

function messagesHaveSameRenderableContent(params: {
  liveMessage: UIMessage;
  persistedMessage: UIMessage;
}) {
  return (
    params.liveMessage.role === params.persistedMessage.role &&
    getMessageText(params.liveMessage) ===
      getMessageText(params.persistedMessage)
  );
}

function getMessageText(message: UIMessage) {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n");
}

function hasCreatedAtMetadata(message: UIMessage) {
  const metadata = getObjectMetadata(message);
  return typeof metadata.createdAt === "string";
}

function getObjectMetadata(message: UIMessage): Record<string, unknown> {
  return typeof message.metadata === "object" && message.metadata !== null
    ? { ...message.metadata }
    : {};
}
