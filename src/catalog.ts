// Built-in stack profiles. A profile is a bundle of links and text snippets that show up in the
// palette when the profile is active. Names are brand names and commands, so they are not translated;
// only the profile name itself goes through nameKey.

import { siteChecks, tools, type Tool } from "./devtools";
import type { IconName } from "./icons";

export type CatalogLink = {
  name: string;
  url: string;
  icon?: IconName;
};

export type Profile = {
  id: string;
  nameKey: string;
  icon: IconName;
  links: CatalogLink[];
  snippets: string[];
  // Small local tools that belong to the stack (clipboard, tabs, checks on the current site)
  tools?: Tool[];
};

// How many commands a profile adds to the palette
export const profileSize = (profile: Profile) =>
  profile.links.length + profile.snippets.length + (profile.tools?.length ?? 0);

// Profiles that are on when the user has not chosen any yet
export const DEFAULT_ACTIVE_PROFILES = ["frontend", "backend", "git"];

export const profiles: Profile[] = [
  {
    id: "frontend",
    nameKey: "profileFrontend",
    icon: "layout",
    links: [
      { name: "MDN Web Docs", url: "https://developer.mozilla.org" },
      { name: "Can I use", url: "https://caniuse.com", icon: "globe" },
      { name: "web.dev", url: "https://web.dev" },
      { name: "Tailwind CSS docs", url: "https://tailwindcss.com/docs" },
      { name: "React docs", url: "https://react.dev" },
      { name: "Vue docs", url: "https://vuejs.org/guide" },
      { name: "Alpine.js docs", url: "https://alpinejs.dev" },
      { name: "TypeScript docs", url: "https://www.typescriptlang.org/docs" },
    ],
    snippets: [
      "npm create vite@latest",
      "npm run dev",
      "npm run build",
      "npx tsc --noEmit",
      "npm outdated",
    ],
    tools: [tools.urlEncode, tools.urlDecode],
  },
  {
    id: "backend",
    nameKey: "profileBackend",
    icon: "server",
    links: [
      { name: "MDN HTTP docs", url: "https://developer.mozilla.org/docs/Web/HTTP" },
      { name: "HTTP status codes", url: "https://developer.mozilla.org/docs/Web/HTTP/Status" },
      { name: "PostgreSQL docs", url: "https://www.postgresql.org/docs" },
      { name: "MySQL docs", url: "https://dev.mysql.com/doc" },
      { name: "SQLite docs", url: "https://sqlite.org/docs.html" },
      { name: "Redis docs", url: "https://redis.io/docs" },
      { name: "JWT.io", url: "https://jwt.io", icon: "globe" },
    ],
    snippets: [
      "SELECT * FROM table_name LIMIT 10;",
      "EXPLAIN ANALYZE SELECT * FROM table_name WHERE id = 1;",
      "CREATE INDEX idx_name ON table_name (column_name);",
      "ALTER TABLE table_name ADD COLUMN column_name text;",
    ],
    tools: [
      tools.jwtDecode,
      tools.base64Encode,
      tools.base64Decode,
      tools.uuid,
      tools.timestampConvert,
      tools.timestampNow,
    ],
  },
  {
    id: "astro",
    nameKey: "profileAstro",
    icon: "rocket",
    links: [
      { name: "localhost:4321", url: "http://localhost:4321", icon: "globe" },
      { name: "Astro docs", url: "https://docs.astro.build" },
      { name: "Astro content collections", url: "https://docs.astro.build/en/guides/content-collections" },
      { name: "Astro deploy guide", url: "https://docs.astro.build/en/guides/deploy" },
      { name: "Astro integrations", url: "https://astro.build/integrations" },
      { name: "Astro themes", url: "https://astro.build/themes" },
    ],
    snippets: [
      "npm create astro@latest",
      "npx astro dev",
      "npx astro build",
      "npx astro preview",
      "npx astro check",
      "npx astro add tailwind",
    ],
  },
  {
    id: "laravel",
    nameKey: "profileLaravel",
    icon: "code",
    links: [
      { name: "localhost:8000", url: "http://localhost:8000", icon: "globe" },
      { name: "Laravel docs", url: "https://laravel.com/docs" },
      { name: "Livewire docs", url: "https://livewire.laravel.com/docs" },
      { name: "Filament docs", url: "https://filamentphp.com/docs" },
      { name: "Laravel API reference", url: "https://api.laravel.com" },
      { name: "Packagist", url: "https://packagist.org", icon: "globe" },
      { name: "Laracasts", url: "https://laracasts.com", icon: "globe" },
    ],
    snippets: [
      "php artisan serve",
      "php artisan migrate",
      "php artisan migrate:fresh --seed",
      "php artisan make:model Post -mfc",
      "php artisan make:livewire PostList",
      "php artisan route:list",
      "php artisan tinker",
      "php artisan optimize:clear",
      "php artisan storage:link",
      "php artisan queue:work",
      "php artisan test",
      "composer dump-autoload",
    ],
  },
  {
    id: "node",
    nameKey: "profileNode",
    icon: "hexagon",
    links: [
      { name: "Node.js docs", url: "https://nodejs.org/docs/latest/api" },
      { name: "npm registry", url: "https://www.npmjs.com", icon: "globe" },
      { name: "TypeScript handbook", url: "https://www.typescriptlang.org/docs/handbook" },
      { name: "Vite docs", url: "https://vite.dev" },
      { name: "Express docs", url: "https://expressjs.com" },
      { name: "Bundlephobia", url: "https://bundlephobia.com", icon: "globe" },
    ],
    snippets: [
      "npm ci",
      "npm ls --depth=0",
      "npm audit",
      "node --watch index.js",
      "npx tsc --noEmit",
    ],
  },
  {
    id: "devops",
    nameKey: "profileDevops",
    icon: "box",
    links: [
      { name: "Docker docs", url: "https://docs.docker.com" },
      { name: "Docker Hub", url: "https://hub.docker.com", icon: "globe" },
      { name: "GitHub Actions docs", url: "https://docs.github.com/actions" },
      { name: "Kubernetes docs", url: "https://kubernetes.io/docs" },
      { name: "Nginx docs", url: "https://nginx.org/en/docs" },
      { name: "Terraform docs", url: "https://developer.hashicorp.com/terraform/docs" },
      { name: "Crontab guru", url: "https://crontab.guru", icon: "globe" },
    ],
    snippets: [
      "docker compose up -d",
      "docker compose down",
      "docker compose logs -f",
      "docker compose build --no-cache",
      "docker ps -a",
      "docker exec -it <container> sh",
      "docker logs -f <container>",
      "docker system df",
    ],
    tools: [tools.secretHex, tools.password],
  },
  {
    id: "security",
    nameKey: "profileSecurity",
    icon: "shield",
    links: [
      { name: "OWASP Top 10", url: "https://owasp.org/www-project-top-ten" },
      { name: "OWASP Cheat Sheets", url: "https://cheatsheetseries.owasp.org" },
      { name: "MDN web security", url: "https://developer.mozilla.org/docs/Web/Security" },
      { name: "CVE database", url: "https://www.cve.org", icon: "globe" },
      { name: "NVD vulnerability search", url: "https://nvd.nist.gov/vuln/search", icon: "globe" },
      { name: "Security Headers", url: "https://securityheaders.com", icon: "globe" },
      { name: "SSL Labs", url: "https://www.ssllabs.com/ssltest", icon: "globe" },
      { name: "CyberChef", url: "https://gchq.github.io/CyberChef", icon: "globe" },
      { name: "Have I Been Pwned", url: "https://haveibeenpwned.com", icon: "globe" },
    ],
    snippets: [
      "npm audit",
      "composer audit",
      "openssl s_client -connect <host>:443 -servername <host>",
      "nmap -sV -T4 <host>",
    ],
    tools: [...siteChecks, tools.sha256],
  },
  {
    id: "git",
    nameKey: "profileGit",
    icon: "gitBranch",
    links: [
      { name: "GitHub", url: "https://github.com", icon: "gitBranch" },
      { name: "Git docs", url: "https://git-scm.com/docs" },
      { name: "Pro Git book", url: "https://git-scm.com/book" },
      { name: "Conventional Commits", url: "https://www.conventionalcommits.org" },
      { name: "gitignore generator", url: "https://www.toptal.com/developers/gitignore", icon: "globe" },
    ],
    snippets: [
      "git status -sb",
      "git log --oneline --graph --decorate -20",
      "git switch -c <branch>",
      "git fetch --prune",
      "git stash -u",
      "git stash pop",
      "git restore --staged <file>",
      "git commit --amend --no-edit",
      "git reflog",
    ],
  },
];