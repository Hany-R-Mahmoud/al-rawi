import LandingPage from "@/components/landing";
import { pageMetadata } from "@/lib/public-site";

// Preserve the historical route and the native export's explicit landing HTML.
export const metadata = pageMetadata("/", "Al-Rawi | Links, RSS & Android notifications", "Save links and read RSS on the web. Notification capture is available in the native Android app.", false);

export default LandingPage;
