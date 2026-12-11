import { PublicInfo } from "@/components/public-info";
import { pageMetadata } from "@/lib/public-site";

export const metadata = pageMetadata("/privacy", "Privacy | Al-Rawi", "What stays on your device and what is used for optional RSS backup and web analytics.");

export default function PrivacyPage() {
  return <PublicInfo kind="privacy" />;
}
