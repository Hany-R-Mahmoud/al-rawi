import ReaderWorkspace from "@/components/reader-workspace";
import { pageMetadata } from "@/lib/public-site";

export const metadata = pageMetadata("/reader", "Web Inbox | Al-Rawi", "Save links and notes on this device and read public RSS feeds. Notification capture is Android-only.", false);

export default function ReaderPage() {
  return <ReaderWorkspace />;
}
