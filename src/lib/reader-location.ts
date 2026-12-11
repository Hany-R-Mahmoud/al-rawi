import type { InboxView } from "@/lib/inbox-types";

export type ReaderLocation = InboxView | "reading";

export function readerLocationFromHash(hash: string): ReaderLocation {
  switch (hash) {
    case "#saved": return "saved";
    case "#reading": return "reading";
    case "#unread": return "unread";
    case "#read": return "read";
    case "#done": return "done";
    case "#archived": return "archived";
    default: return "all";
  }
}

export function readerLocationHash(location: ReaderLocation): string {
  return location === "all" ? "" : `#${location}`;
}
