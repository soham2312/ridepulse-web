export interface ParsedSseEvent {
  id?: string;
  event: string;
  data: string;
}

/**
 * Incremental Server-Sent Events (SSE) frame parser supporting chunked HTTP streams,
 * CRLF and LF line endings, multi-line data blocks, and `:keepalive` comments.
 */
export function extractSseEventsFromBuffer(buffer: string): {
  events: ParsedSseEvent[];
  remainder: string;
} {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const blocks = normalized.split("\n\n");
  const remainder = blocks.pop() ?? "";
  const events: ParsedSseEvent[] = [];

  for (const block of blocks) {
    if (!block.trim()) continue;

    let eventName = "message";
    let eventId: string | undefined;
    const dataLines: string[] = [];

    for (const line of block.split("\n")) {
      if (!line || line.startsWith(":")) {
        continue; // SSE comment / keepalive ping
      }
      const colonIdx = line.indexOf(":");
      const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
      let value = colonIdx === -1 ? "" : line.slice(colonIdx + 1);
      if (value.startsWith(" ")) {
        value = value.slice(1);
      }

      if (field === "event") {
        eventName = value;
      } else if (field === "id") {
        eventId = value;
      } else if (field === "data") {
        dataLines.push(value);
      }
    }

    if (dataLines.length > 0) {
      events.push({
        id: eventId,
        event: eventName,
        data: dataLines.join("\n"),
      });
    }
  }

  return { events, remainder };
}
