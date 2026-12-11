"use client";

import { AppRouteLink } from "@/components/app-route-link";
import { useLanguage } from "@/components/language-provider";

const copy = {
  help: {
    en: {
      title: "Al-Rawi on web and Android",
      entries: [
        ["Web Inbox", "Use Add item to keep a link or note. The web, including the installed web app, cannot read notifications from other apps. It does not need an account for local use."],
        ["Follow RSS feeds", "Open Sources from the Inbox to add the URL of a public RSS or Atom feed. Find new articles in Reading. In Settings, use Import OPML or Export OPML to move your subscriptions between readers."],
        ["Android test app", "There is no public Android download here. A tester who already has an approved Android test build can grant Notification Access in Android settings, then choose sources under Captured apps. No Gmail or YouTube connection is required. Turn off app capture in Al-Rawi or revoke Notification Access in Android settings at any time."],
      ],
    },
    ar: {
      title: "الراوي على الويب وأندرويد",
      entries: [
        ["وارد الويب", "من «أضف عنصر» تقدر تحفظ رابط أو ملاحظة. الويب، حتى لو ثبّتّه كتطبيق، ما يقدرش يقرأ إشعارات التطبيقات التانية. مش محتاج حساب عشان تستخدمه محليًا."],
        ["متابعة خلاصات RSS", "افتح «المصادر» من الوارد وضيف رابط خلاصة RSS أو Atom عامة. هتلاقي المقالات الجديدة في «القراءة». من الإعدادات تقدر تستورد أو تصدّر ملف OPML عشان تنقل اشتراكاتك بين تطبيقات القراءة."],
        ["نسخة أندرويد التجريبية", "مفيش تحميل عام لأندرويد من هنا. لو عندك نسخة اختبار معتمدة، تقدر تسمح بالوصول للإشعارات في إعدادات أندرويد وتختار المصادر من «تطبيقات الالتقاط». مش محتاج تربط Gmail أو YouTube. تقدر توقف التقاط أي تطبيق من الراوي أو تلغي الإذن من إعدادات أندرويد في أي وقت."],
      ],
    },
  },
  privacy: {
    en: {
      title: "Al-Rawi privacy",
      entries: [
        ["What stays on your device", "Your local Inbox, manually saved notes and links, and Android notification text and pictures are stored on this device. Android grants Notification Access at system level; Al-Rawi filters for selected apps before extracting eligible content. Captured notifications are not included in RSS backup."],
        ["What the web sends", "The web sends the URL of a public feed or article to the Al-Rawi server when it fetches or prepares it for you. Opening an external link sends you to that site. Local Inbox notes are not part of this request."],
        ["Optional account and RSS backup", "If you choose Google sign-in on the web, the app uses your Google identity for that account. It does not read Gmail or YouTube. Manual RSS backup stores subscriptions and RSS state for your account in Neon. It does not back up captured notifications, their pictures, or manually saved Inbox items."],
        ["Site measurement", "The hosted site uses Vercel Web Analytics. The landing page sends a randomly generated browser identifier and the project name to the Dev to Stage visitor counter. Neither feature needs the contents of your Inbox."],
        ["Your controls", "Delete individual saved items in the Inbox or clear this site's data in your browser to remove that browser's local copy. You can disable specific Android sources or revoke Notification Access in system settings. Clearing local data does not erase an optional cloud backup."],
      ],
    },
    ar: {
      title: "خصوصية الراوي",
      entries: [
        ["إيه اللي بيفضل على جهازك؟", "الوارد المحلي والملاحظات والروابط المحفوظة يدويًا ونصوص وصور إشعارات أندرويد بتتخزّن على جهازك. أندرويد بيدي إذن الوصول على مستوى النظام، والراوي بيفلتر حسب التطبيقات المختارة قبل استخراج المحتوى المؤهل. الإشعارات الملتقطة مش ضمن النسخة الاحتياطية لـRSS."],
        ["إيه اللي الويب بيبعته؟", "لما تطلب تحميل خلاصة عامة أو تجهيز مقال للقراءة، الويب بيبعت عنوان الرابط لخادم الراوي. فتح رابط خارجي بينقلك للموقع بتاعه. ملاحظات الوارد المحلية مش جزء من الطلب ده."],
        ["الحساب الاختياري ونسخ RSS", "لو اخترت الدخول بجوجل على الويب، الراوي بيستخدم هويتك من جوجل للحساب ده من غير ما يقرأ Gmail أو YouTube. النسخ اليدوي بيحفظ اشتراكات وحالة RSS الخاصة بحسابك في Neon. مش بيحفظ الإشعارات الملتقطة ولا صورها ولا العناصر اللي ضفتها يدويًا في الوارد."],
        ["قياس الزيارات", "الموقع بيستخدم Vercel Web Analytics. صفحة البداية بتبعت معرّف عشوائي للمتصفح واسم المشروع لعدّاد زوّار Dev to Stage. العدّاد والتحليلات مش محتاجين محتوى الوارد."],
        ["إيه اللي تقدر تتحكم فيه؟", "تقدر تمسح عنصر من الوارد أو تمسح بيانات الموقع من المتصفح لإزالة النسخة المحلية فيه. على أندرويد تقدر توقف مصادر معينة أو تلغي إذن الإشعارات من إعدادات النظام. مسح البيانات المحلية مش بيمسح نسخة احتياطية سحابية اختيارية."],
      ],
    },
  },
} as const;

export function PublicInfo({ kind }: { kind: keyof typeof copy }) {
  const { language, setLanguage } = useLanguage();
  const ar = language === "ar";
  const { title, entries } = copy[kind][language];

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8 text-ink sm:px-10 sm:py-14">
      <nav className="mb-10 flex flex-wrap items-center gap-5 text-sm" aria-label={ar ? "التنقل" : "Navigation"}>
        <AppRouteLink page="home" className="underline underline-offset-4">{ar ? "الراوي" : "Al-Rawi"}</AppRouteLink>
        <AppRouteLink page="reader" className="underline underline-offset-4">{ar ? "الوارد" : "Inbox"}</AppRouteLink>
        <AppRouteLink page={kind === "help" ? "privacy" : "help"} className="underline underline-offset-4">
          {kind === "help" ? (ar ? "الخصوصية" : "Privacy") : (ar ? "المساعدة" : "Help")}
        </AppRouteLink>
        <button type="button" lang={ar ? "en" : "ar"} onClick={() => setLanguage(ar ? "en" : "ar")} className="ms-auto min-h-11 rounded-md border border-border px-3">{ar ? "English" : "العربية"}</button>
      </nav>
      <h1 className="mb-8 text-balance font-serif text-4xl sm:text-5xl">{title}</h1>
      {entries.map(([heading, body]) => (
        <section key={heading} className="space-y-2 border-t border-border py-5">
          <h2 className="text-xl font-semibold">{heading}</h2>
          <p className="leading-8 text-ink-subtle">{body}</p>
        </section>
      ))}
    </main>
  );
}
