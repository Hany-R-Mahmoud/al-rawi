import { pageMetadata } from "@/lib/public-site";
import LandingPage from "@/components/landing";
import { NativeEntryRedirect } from "@/components/native-entry-redirect";

export const metadata = pageMetadata("/", "Al-Rawi | Links, RSS & Android notifications", "Save links and read RSS on the web. Keep notifications from selected apps on your Android device with the native app.");

export default function Home() {
  return (
    <>
      <NativeEntryRedirect />
      <LandingPage />
    </>
  );
}
