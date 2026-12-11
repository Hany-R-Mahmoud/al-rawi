import assert from "node:assert/strict";
import test from "node:test";
import { readerLocationFromHash, readerLocationHash, type ReaderLocation } from "@/lib/reader-location";

test("reader views round-trip without putting item data into the URL", () => {
  const views: ReaderLocation[] = ["all", "saved", "reading", "unread", "read", "done", "archived"];
  for (const view of views) assert.equal(readerLocationFromHash(readerLocationHash(view)), view);
  assert.equal(readerLocationFromHash("#unknown"), "all");
});
