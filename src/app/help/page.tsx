import { PublicInfo } from "@/components/public-info";
import { pageMetadata } from "@/lib/public-site";

export const metadata = pageMetadata("/help", "Web and Android Help | Al-Rawi", "Learn what the Web Inbox can do, how RSS and OPML work, and how the Android test app handles notifications.");

export default function HelpPage() {
  return <PublicInfo kind="help" />;
}
