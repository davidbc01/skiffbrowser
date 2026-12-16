// Starting points for new spaces. Names are translated through nameKey; URLs are plain
// well-known services that the user can edit afterwards.

export type Template = {
  id: string;
  nameKey: string;
  urls: string[];
};

export const templates: Template[] = [
  {
    id: "daily",
    nameKey: "tplDaily",
    urls: ["mail.google.com", "calendar.google.com", "github.com/notifications"],
  },
  {
    id: "weekly",
    nameKey: "tplWeekly",
    urls: [
      "analytics.google.com",
      "search.google.com/search-console",
      "dashboard.stripe.com",
      "github.com/issues",
    ],
  },
  {
    id: "launch",
    nameKey: "tplLaunch",
    urls: [
      "producthunt.com",
      "news.ycombinator.com/submit",
      "dev.to/new",
      "linkedin.com/feed",
      "x.com/compose/post",
    ],
  },
  {
    id: "astro",
    nameKey: "tplAstro",
    urls: ["localhost:4321", "docs.astro.build", "github.com/pulls"],
  },
  {
    id: "laravel",
    nameKey: "tplLaravel",
    urls: ["localhost:8000", "laravel.com/docs", "livewire.laravel.com/docs", "github.com/pulls"],
  },
  {
    id: "content",
    nameKey: "tplContent",
    urls: ["dev.to/dashboard", "dev.to/new", "linkedin.com/feed", "x.com/home"],
  },
];