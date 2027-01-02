import type { Dispatch } from "@reduxjs/toolkit";
import { baseApi } from "@/api/client";

const CHANNEL_NAME = "ridepulse-rtk-sync";

export type SyncTag =
  | "Rider"
  | "Preferences"
  | "Rides"
  | "Notifications"
  | "Friends"
  | "FriendSuggestions"
  | "Health";

const DEFAULT_SYNC_TAGS: SyncTag[] = [
  "Rides",
  "Notifications",
  "Friends",
  "FriendSuggestions",
  "Rider",
];

interface SyncMessage {
  type: "INVALIDATE_TAGS";
  tags: SyncTag[];
}

export function broadcastTagInvalidation(tags: SyncTag[] = DEFAULT_SYNC_TAGS) {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return;
  }
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    const payload: SyncMessage = { type: "INVALIDATE_TAGS", tags };
    channel.postMessage(payload);
    channel.close();
  } catch {
    // Ignore environments where BroadcastChannel is restricted
  }
}

export function subscribeCrossTabSync(dispatch: Dispatch): () => void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return () => {};
  }
  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<SyncMessage>) => {
      if (
        event.data?.type === "INVALIDATE_TAGS" &&
        Array.isArray(event.data.tags) &&
        event.data.tags.length > 0
      ) {
        dispatch(baseApi.util.invalidateTags(event.data.tags));
      }
    };
  } catch {
    return () => {};
  }

  return () => {
    try {
      channel?.close();
    } catch {
      // Ignore cleanup errors
    }
  };
}
