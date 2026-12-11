"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { ArrowLeft, ArrowRight, Inbox, Loader2, Menu, Moon, Rss, Search, Settings2, Sun, X } from "lucide-react";
import { toast } from "sonner";
import { ArticleList } from "@/components/article-list";
import { BrandLogo } from "@/components/brand-logo";
import { InboxPane } from "@/components/inbox-pane";
import { WorkspaceHeader } from "@/components/workspace-header";
import type { SettingsSection } from "@/components/settings-dialog";
import { upsertInboxItems, rssInboxItems, setInboxRead, getInboxItem } from "@/lib/inbox-store";
import { importPendingShares, listenForShares } from "@/lib/native-shares";
import { importPendingCaptures, listenForCaptures } from "@/lib/native-capture";
import { FeedList } from "@/components/feed-list";
import { ReaderPane } from "@/components/reader-pane";
import { SettingsDialog } from "@/components/settings-dialog";
import { PwaInstallMenuAction } from "@/components/pwa-install-menu-action";
import { MobileBottomNav, type MobileNavSection } from "@/components/mobile-bottom-nav";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useKeyboardNav } from "@/hooks/use-keyboard-nav";
import type { FeedCatalogCategory, FeedCatalogItem } from "@/lib/feed-catalog";
import { readLocalReaderState, makeFeedId, writeLocalReaderState } from "@/lib/local-reader";
import type { ParsedFeed } from "@/lib/feed-parser";
import type { Article, ReaderFeed, StoredFeed } from "@/lib/reader-types";
import { readerLocationFromHash, readerLocationHash, type ReaderLocation } from "@/lib/reader-location";
import { translate, type Language, type TranslationKey } from "@/lib/i18n";
import { apiUrl } from "@/lib/api-base";
import { openExternalUrl } from "@/lib/open-url";

type ParsedFeedPayload = ParsedFeed;

const catalogCategoryKeys: Record<FeedCatalogCategory, TranslationKey> = {
  technology: "technologyCategory",
  design: "designCategory",
  world: "worldCategory",
  arabic: "arabicCategory",
};

function isParsedFeed(value: unknown): value is ParsedFeedPayload {
  if (!value || typeof value !== "object" || !("articles" in value)) return false;
  const feed = value as Record<string, unknown>;
  return typeof feed.title === "string" && Array.isArray(feed.articles);
}

function feedFromStored(feed: StoredFeed): ReaderFeed {
  return { ...feed, status: "idle", icon: null, lastError: null, _count: { articles: 0 } };
}

async function fetchFeed(feed: ReaderFeed, language: Language): Promise<{ feed: ReaderFeed; articles: Article[] }> {
  const response = await fetch(apiUrl(`/api/feed?url=${encodeURIComponent(feed.url)}`), { cache: "no-store" });
  if (!response.ok) {
    const payload: unknown = await response.json();
    const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string" ? payload.error : translate(language, "couldNotFetchFeed");
    throw new Error(message);
  }
  const payload: unknown = await response.json();
  if (!isParsedFeed(payload)) throw new Error(translate(language, "feedResponseInvalid"));

  const articles = payload.articles.map((item, index) => ({
    id: `${feed.id}:${item.guid || item.url || index}`,
    feedId: feed.id,
    title: item.title,
    url: item.url || null,
    author: item.author || null,
    summary: item.summary ? stripMarkup(item.summary) : null,
    content: item.content || null,
    publishedAt: item.publishedAt ? new Date(item.publishedAt).toISOString() : null,
    direction: item.direction,
    language: item.language,
    isRead: false,
    feed: { title: payload.title || feed.title, icon: payload.icon || null },
  } satisfies Article));

  return {
    feed: { ...feed, title: payload.title || feed.title, status: "active", icon: payload.icon || null, lastError: null, _count: { articles: articles.length } },
    articles,
  };
}

function stripMarkup(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

const readerNavigationEvent = "al-rawi-reader-navigation";

function subscribeToReaderLocation(notify: () => void) {
  window.addEventListener("hashchange", notify);
  window.addEventListener("popstate", notify);
  window.addEventListener(readerNavigationEvent, notify);
  return () => {
    window.removeEventListener("hashchange", notify);
    window.removeEventListener("popstate", notify);
    window.removeEventListener(readerNavigationEvent, notify);
  };
}

function readReaderLocation() {
  return readerLocationFromHash(window.location.hash);
}

function defaultReaderLocation(): ReaderLocation {
  return "all";
}

function openReaderLocation(location: ReaderLocation) {
  const hash = readerLocationHash(location);
  if (window.location.hash === hash) return;
  window.history.pushState(null, "", window.location.pathname + window.location.search + hash);
  window.dispatchEvent(new Event(readerNavigationEvent));
}

export default function ReaderWorkspace() {
  const { resolvedTheme, setTheme } = useTheme();
  const { language, t } = useLanguage();
  const [feeds, setFeeds] = useState<ReaderFeed[]>([]);
  const feedsRef = useRef<ReaderFeed[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedFeedId, setSelectedFeedId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const location = useSyncExternalStore(subscribeToReaderLocation, readReaderLocation, defaultReaderLocation);
  const destination = location === "saved" || location === "reading" ? location : "inbox";
  const showInbox = destination !== "reading";
  const inboxView = location === "reading" ? "all" : location;
  const [readingLoaded, setReadingLoaded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>("appearance");
  const openSettings = (section: SettingsSection = "appearance") => {
    setSettingsSection(section);
    setShowSettings(true);
  };
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [loading, setLoading] = useState(false);
  const [readerLoading, setReaderLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [themeReady, setThemeReady] = useState(false);
  const languageRef = useRef(language);
  useEffect(() => { languageRef.current = language; }, [language]);
  useEffect(() => { feedsRef.current = feeds; }, [feeds]);

  const refreshFeeds = useCallback(async (targets: ReaderFeed[] = feedsRef.current) => {
    if (!targets.length) {
      setLoading(false);
      return;
    }
    setRefreshing(true);
    setLoading(true);
    setError("");
    setFeeds((current) => current.map((feed) => targets.some((target) => target.id === feed.id) ? { ...feed, status: "loading", lastError: null } : feed));

    try {
      const results = await Promise.all(targets.map(async (feed) => {
        try {
          return { source: feed, result: await fetchFeed(feed, languageRef.current) };
        } catch (requestError) {
          return { source: feed, error: requestError instanceof Error ? requestError.message : translate(languageRef.current, "couldNotFetchFeed") };
        }
      }));

      const successes = results.filter((item): item is { source: ReaderFeed; result: { feed: ReaderFeed; articles: Article[] } } => "result" in item);
      const failures = results.filter((item): item is { source: ReaderFeed; error: string } => "error" in item);
      const nextArticles = successes.flatMap(({ result }) => result.articles);
      // Keep the reader and inbox reading states aligned across refreshes.
      let hydrated = nextArticles;
      try {
        await upsertInboxItems(rssInboxItems(nextArticles));
        const records = await Promise.all(nextArticles.map((a) => getInboxItem("rss:" + a.id)));
        hydrated = nextArticles.map((a, i) => ({ ...a, isRead: !!records[i]?.readAt }));
      } catch { /* RSS still works when IndexedDB is unavailable. */ }
      setArticles((current) => {
        return [...current.filter((article) => !successes.some((entry) => entry.source.id === article.feedId)), ...hydrated].sort(sortArticles);
      });
      setFeeds((current) => current.map((feed) => {
        const result = successes.find((item) => item.result.feed.id === feed.id);
        const failure = failures.find((item) => item.source.id === feed.id);
        return result ? result.result.feed : failure ? { ...feed, status: "error", lastError: failure.error } : feed;
      }));
      if (failures.length) {
        setError(translate(languageRef.current, "feedsCouldNotRefresh", { count: failures.length }));
        toast.error(failures[0].error);
      } else {
        toast.success(translate(languageRef.current, "feedsRefreshed"));
      }
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : translate(languageRef.current, "couldNotRefreshFeeds");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let disposed = false;
    let remove: (() => Promise<void>) | undefined;
    let removeCapture: (() => Promise<void>) | undefined;
    let draining = false;
    let rerun = false;
    const drain = async () => {
      if (draining) { rerun = true; return; }
      draining = true;
      try {
        do {
          rerun = false;
          try {
            const shares = await importPendingShares();
            if (!disposed && shares > 0) openReaderLocation("all");
          } catch { /* Explicit shares stay queued on failure. */ }
          try { await importPendingCaptures(); }
          catch { if (!disposed) window.dispatchEvent(new Event("al-rawi:capture-import-error")); }
        } while (rerun && !disposed);
      } finally { draining = false; }
    };
    void listenForShares(() => void drain()).then((cleanup) => {
      if (disposed) void cleanup();
      else remove = cleanup;
    }).catch(() => {});
    void listenForCaptures(() => void drain()).then((cleanup) => {
      if (disposed) void cleanup();
      else removeCapture = cleanup;
    }).catch(() => {});
    void drain();
    const onVisible = () => { if (document.visibilityState === "visible") void drain(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", drain);
    return () => {
      disposed = true;
      void remove?.();
      void removeCapture?.();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", drain);
    };
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      const stored = readLocalReaderState();
      const nextFeeds = stored.feeds.map(feedFromStored);
      feedsRef.current = nextFeeds;
      setFeeds(nextFeeds);
      setThemeReady(true);
      // Reading is secondary: do not refresh feeds on Inbox startup.
    }, 0);
    return () => window.clearTimeout(initialLoad);
  }, [refreshFeeds]);

  useEffect(() => {
    if (destination !== "reading" || readingLoaded || !themeReady) return;
    queueMicrotask(() => setReadingLoaded(true));
    void refreshFeeds(feedsRef.current);
  }, [destination, readingLoaded, refreshFeeds, themeReady]);

  const visibleArticles = useMemo(() => articles.filter((article) => {
    const matchesFeed = !selectedFeedId || article.feedId === selectedFeedId;
    const query = searchQuery.trim().toLowerCase();
    return matchesFeed && (!query || `${article.title} ${article.summary || ""}`.toLowerCase().includes(query));
  }), [articles, searchQuery, selectedFeedId]);

  const selectedArticle = visibleArticles.find((article) => article.id === selectedArticleId) || null;
  const selectedArticleUrl = selectedArticle?.url;
  useEffect(() => {
    if (!showMobileNav) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowMobileNav(false);
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [showMobileNav]);

  const mobileActiveSection: MobileNavSection = showSettings ? "settings" : destination;

  useEffect(() => {
    if (!selectedArticleId || !selectedArticleUrl) return;
    const controller = new AbortController();
    fetch(apiUrl("/api/articles/extract"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: selectedArticleUrl }), signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          const payload: unknown = await response.json();
          const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string" ? payload.error : translate(languageRef.current, "couldNotPrepareArticle");
          throw new Error(message);
        }
        const payload: unknown = await response.json();
        if (!controller.signal.aborted && payload && typeof payload === "object" && "content" in payload && typeof payload.content === "string") {
          const nextContent = payload.content;
          setArticles((current) => current.map((article) => article.id === selectedArticleId ? { ...article, content: nextContent } : article));
        }
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) toast.error(requestError instanceof Error ? requestError.message : translate(languageRef.current, "couldNotPrepareArticle"));
      })
      .finally(() => {
        if (!controller.signal.aborted) setReaderLoading(false);
      });
    return () => controller.abort();
  }, [selectedArticleId, selectedArticleUrl]);

  const addFeed = async (url: string, title?: string, category?: string) => {
    const parsedUrl = new URL(url);
    if (!/^https?:$/.test(parsedUrl.protocol)) throw new Error(translate(languageRef.current, "onlyHttpFeeds"));
    const normalizedUrl = parsedUrl.toString();
    if (feeds.some((feed) => feed.url === normalizedUrl)) throw new Error(translate(languageRef.current, "feedAlreadyInList"));
    const nextStored: StoredFeed = { id: makeFeedId(normalizedUrl), url: normalizedUrl, title: title || parsedUrl.hostname, category: category || null };
    const nextFeed = feedFromStored(nextStored);
    // Validate the remote feed BEFORE announcing a successful subscription.
    const verified = await fetchFeed(nextFeed, languageRef.current);
    const nextFeeds = [...feeds, verified.feed];
    setFeeds(nextFeeds);
    writeLocalReaderState(nextFeeds.map(toStoredFeed));
    setArticles((current) => [...current.filter((item) => item.feedId !== nextFeed.id), ...verified.articles].sort(sortArticles));
    try { await upsertInboxItems(rssInboxItems(verified.articles)); } catch { /* Feed still works without IndexedDB. */ }
  };

  const addCatalogFeeds = async (catalogFeeds: readonly FeedCatalogItem[]) => {
    const existingUrls = new Set(feeds.map((feed) => feed.url));
    const additions = catalogFeeds.filter((feed) => !existingUrls.has(feed.url));
    if (!additions.length) return;
    const nextFeedsToRefresh = additions.map((catalogFeed) => feedFromStored({
      id: makeFeedId(catalogFeed.url),
      url: catalogFeed.url,
      title: catalogFeed.title,
      category: translate(languageRef.current, catalogCategoryKeys[catalogFeed.category]),
    }));
    const nextFeeds = [...feeds, ...nextFeedsToRefresh];
    setFeeds(nextFeeds);
    writeLocalReaderState(nextFeeds.map(toStoredFeed));
    await refreshFeeds(nextFeedsToRefresh);
  };

  const deleteFeed = (feedId: string) => {
    const nextFeeds = feeds.filter((feed) => feed.id !== feedId);
    setFeeds(nextFeeds);
    setArticles((current) => current.filter((article) => article.feedId !== feedId));
    writeLocalReaderState(nextFeeds.map(toStoredFeed));
    if (selectedFeedId === feedId) setSelectedFeedId(null);
    if (selectedArticle?.feedId === feedId) setSelectedArticleId(null);
  };

  const markRead = (id: string) => {
    const item = articles.find((article) => article.id === id);
    if (item) void setInboxRead("rss:" + id, !item.isRead).catch(() => {});
    setArticles((current) => current.map((a) => a.id === id ? { ...a, isRead: !a.isRead } : a));
  };
  const selectArticle = (id: string) => {
    setReaderLoading(!!articles.find((article) => article.id === id)?.url && id !== selectedArticleId);
    setSelectedArticleId(id);
    setArticles((current) => current.map((a) => a.id === id ? { ...a, isRead: true } : a));
    void setInboxRead("rss:" + id, true).catch(() => {});
  };
  const navigate = (delta: number) => {
    const index = visibleArticles.findIndex((article) => article.id === selectedArticleId);
    if (visibleArticles.length) {
      const nextArticle = visibleArticles[(index + delta + visibleArticles.length) % visibleArticles.length];
      if (nextArticle) selectArticle(nextArticle.id);
    }
  };

  useKeyboardNav({
    enabled: destination === "reading" && !showSettings && !showMobileNav,
    onNext: () => navigate(1),
    onPrev: () => navigate(-1),
    onOpen: () => { if (selectedArticle?.url) void openExternalUrl(selectedArticle.url); },
    onMarkRead: () => selectedArticle && markRead(selectedArticle.id),
    onSearch: () => setShowSearch((current) => !current),
    onRefresh: () => void refreshFeeds(selectedFeedId ? feeds.filter((feed) => feed.id === selectedFeedId) : feeds),
  });

  const importFeeds = (imported: StoredFeed[]) => {
    const byUrl = new Map(feeds.map((feed) => [feed.url, feed]));
    imported.forEach((feed) => byUrl.set(feed.url, feedFromStored(feed)));
    const nextFeeds = Array.from(byUrl.values()).map(feedFromStored);
    setFeeds(nextFeeds);
    writeLocalReaderState(nextFeeds.map(toStoredFeed));
    void refreshFeeds(nextFeeds);
    return imported.length;
  };

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-paper text-ink">
      <WorkspaceHeader
        active={destination}
        onReading={() => { openReaderLocation("reading"); setShowMobileNav(false); }}
        onInbox={() => { openReaderLocation("all"); setShowMobileNav(false); }}
        onSaved={() => { openReaderLocation("saved"); setShowMobileNav(false); }}
        onSources={() => openSettings("sources")}
        onSettings={() => openSettings("appearance")}
      />
      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
      {showInbox ? <InboxPane view={inboxView} onViewChange={openReaderLocation} onManageSources={() => openSettings("sources")} /> : <>
      {showMobileNav && <button type="button" className="fixed inset-0 z-40 bg-black/40 lg:hidden" aria-label={t("closeFeeds")} onClick={() => setShowMobileNav(false)} />}
      <aside className={`fixed inset-y-0 z-50 w-72 bg-paper transition-transform lg:static lg:translate-x-0 ${language === "ar" ? "right-0 border-l border-border" : "left-0 border-r border-border"} ${showMobileNav ? "visible translate-x-0" : language === "ar" ? "invisible translate-x-full lg:visible" : "invisible -translate-x-full lg:visible"}`}>
        <FeedList feeds={feeds} selectedFeedId={selectedFeedId} onSelectFeed={(id) => { setSelectedFeedId(id); setShowMobileNav(false); }} onRefresh={() => void refreshFeeds(selectedFeedId ? feeds.filter((feed) => feed.id === selectedFeedId) : feeds)} onDeleteFeed={deleteFeed} onAddFeed={addFeed} onAddCatalogFeeds={addCatalogFeeds} />
      </aside>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
        <div className={`min-w-0 flex-1 flex-col lg:flex lg:w-[380px] lg:flex-none ${language === "ar" ? "border-l border-border" : "border-r border-border"} ${selectedArticle ? "hidden" : "flex"}`}>
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-paper/95 px-3 py-2.5 backdrop-blur-md">
            <div className="flex items-center gap-2"><Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setShowMobileNav(true)} aria-label={t("openFeeds")}><Menu className="h-4 w-4" /></Button><BrandLogo className="h-14 w-14 lg:hidden" /><span className="hidden font-serif text-lg text-ink lg:inline">{t("articles")}</span><Button variant="outline" size="sm" className="gap-1 lg:hidden" onClick={() => openReaderLocation("all")}><Inbox className="h-4 w-4" />{t("inbox")}</Button></div>
            <div className="flex items-center gap-0.5"><Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowSearch((current) => !current)} aria-label={t("search")}><Search className="h-4 w-4" /></Button><div className="hidden items-center gap-0.5 sm:flex"><Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} aria-label={t("toggleTheme")}>{themeReady && resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button><PwaInstallMenuAction /><Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openSettings("appearance")} aria-label={t("settings")}><Settings2 className="h-4 w-4" /></Button></div></div>
          </header>
          {showSearch && <div className="border-b border-border px-3 py-2"><div className="relative"><Search className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint ${language === "ar" ? "right-2.5" : "left-2.5"}`} /><Input autoFocus placeholder={t("searchPlaceholder")} value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className={`h-8 text-xs ${language === "ar" ? "pr-8 pl-2.5" : "pl-8 pr-2.5"}`} /><button type="button" className={`absolute top-1/2 -translate-y-1/2 ${language === "ar" ? "left-2" : "right-2"}`} onClick={() => { setSearchQuery(""); setShowSearch(false); }} aria-label={t("closeSearch")}><X className="h-3 w-3 text-ink-faint" /></button></div></div>}
          <div className="flex items-center justify-between border-b border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-faint"><span>{selectedFeedId ? feeds.find((feed) => feed.id === selectedFeedId)?.title : t("allArticles")}</span><span>{visibleArticles.length}</span></div>
          <div className="flex min-h-0 flex-1 flex-col pb-[calc(env(safe-area-inset-bottom)+4.5rem)] lg:pb-0">
            {loading ? <div className="flex flex-1 items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-ink-faint" /></div> : <ArticleList articles={visibleArticles} selectedArticleId={selectedArticleId} onSelectArticle={selectArticle} onToggleRead={markRead} />}
            {error && <p className="border-t border-border p-3 text-xs text-destructive">{error}</p>}
            <div className="hidden border-t border-border px-3 py-1.5 text-center font-mono text-[10px] text-ink-faint lg:block">{t("keyboardHelp")}</div>
          </div>
        </div>
        <main className="hidden min-h-0 min-w-0 flex-1 bg-paper-raised lg:flex lg:flex-col"><ReaderPane article={selectedArticle} loading={!!selectedArticleUrl && readerLoading} onOpenOriginal={() => { if (selectedArticle?.url) void openExternalUrl(selectedArticle.url); }} onMarkRead={() => selectedArticle && markRead(selectedArticle.id)} /></main>
        {selectedArticle && <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-paper-raised lg:hidden"><div className="border-b border-border px-3 py-2"><Button variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => setSelectedArticleId(null)}>{language === "ar" ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}{t("backToArticles")}</Button></div><ReaderPane article={selectedArticle} loading={!!selectedArticleUrl && readerLoading} onOpenOriginal={() => { if (selectedArticle.url) void openExternalUrl(selectedArticle.url); }} onMarkRead={() => markRead(selectedArticle.id)} /></main>}
      </section>
      </>}
      </div>

      <SettingsDialog open={showSettings} onOpenChange={setShowSettings} section={settingsSection} onSectionChange={setSettingsSection} feeds={feeds.map(toStoredFeed)} onImportFeeds={importFeeds} onAddFeed={addFeed} />
      <MobileBottomNav
        activeSection={mobileActiveSection}
        onOpenInbox={() => { openReaderLocation("all"); setShowMobileNav(false); }}
        onOpenSaved={() => { openReaderLocation("saved"); setShowMobileNav(false); }}
        onOpenReading={() => { openReaderLocation("reading"); setShowMobileNav(false); }}
        onOpenSettings={() => { setShowMobileNav(false); openSettings("appearance"); }}
      />
      {refreshing && <div className="pointer-events-none fixed bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full border border-border bg-paper-raised px-3 py-1.5 text-xs text-ink-subtle shadow-sm"><Rss className="me-1 inline h-3 w-3 animate-pulse" />{t("refreshingFreshArticles")}</div>}
    </div>
  );
}

function toStoredFeed(feed: ReaderFeed): StoredFeed {
  return { id: feed.id, url: feed.url, title: feed.title, category: feed.category };
}

function sortArticles(left: Article, right: Article): number {
  return (right.publishedAt ? Date.parse(right.publishedAt) : 0) - (left.publishedAt ? Date.parse(left.publishedAt) : 0);
}
