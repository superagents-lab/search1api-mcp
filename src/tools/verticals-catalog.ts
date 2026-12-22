/**
 * The per-platform data endpoints behind the `social` and `ecommerce` tools:
 * `GET /{category}/{platform}/{endpoint}`.
 *
 * VERTICALS_CATALOG is the single list of what exists. The tools' `platform`
 * and `endpoint` enums, the endpoint list and prices in their descriptions,
 * the server instructions, and the check that refuses an endpoint a platform
 * does not have are all built from it. To add or drop an endpoint, edit the
 * constant, then run `npm run sync:manifest` and update the endpoint tables
 * in the three READMEs (the tests name what is out of date).
 */

export type VerticalCategory = "social" | "ecommerce";

/** Query params each tool accepts, in the order they are sent. */
export const VERTICAL_PARAMS = {
  social: ["handle", "url", "id", "query", "cursor", "sort", "time", "language", "name", "country", "woeid"],
  ecommerce: ["url", "id", "query", "country", "language", "page", "sort", "category", "type"],
} as const;

export type VerticalParam = (typeof VERTICAL_PARAMS)[VerticalCategory][number];

interface EndpointSpec<Param extends string = string> {
  /** The call must carry at least one of these; empty when nothing is required. */
  needs: readonly Param[];
  /** Other params the endpoint reads. */
  optional?: readonly Param[];
  /** Credits per call, when not the platform's price. */
  credits?: number;
}

interface PlatformSpec<Param extends string = string> {
  /** Name used in prose, such as "Google Shopping". */
  label: string;
  /** Credits per call on this platform, when not DEFAULT_CREDITS. */
  credits?: number;
  endpoints: Record<string, EndpointSpec<Param>>;
}

type Platforms<Param extends string = string> = Record<string, PlatformSpec<Param>>;

/** Values of the params that take a fixed set on every endpoint that reads them. */
export const VERTICAL_CHOICES = {
  /** Social `time`; youtube search takes day, week, month and year only. */
  time: ["hour", "day", "week", "month", "year", "all"],
  /** Ecommerce `type`: the ranking amazon bestsellers lists. */
  type: ["bestsellers", "new_releases", "movers_and_shakers", "most_wished_for", "most_gifted"],
} as const;

/** Largest `page` any ecommerce endpoint takes; each endpoint has its own, lower limit. */
export const VERTICAL_MAX_PAGE = 500;

/** Credits per call unless a platform or endpoint says otherwise. */
export const DEFAULT_CREDITS = 1;

export const VERTICALS_CATALOG = {
  social: {
    x: {
      label: "X",
      endpoints: {
        "search": { needs: ["query"], optional: ["sort", "cursor"] },
        "profile": { needs: ["handle", "url"] },
        "user/posts": { needs: ["handle", "url"], optional: ["cursor"] },
        "post": { needs: ["url", "id"] },
        "post/replies": { needs: ["url", "id"], optional: ["cursor"] },
        "post/thread": { needs: ["url", "id"] },
        "trends": { needs: [], optional: ["country", "woeid"] },
      },
    },
    instagram: {
      label: "Instagram",
      credits: 3,
      endpoints: {
        "search": { needs: ["query"] },
        "reels/search": { needs: ["query"], optional: ["cursor"] },
        "profile": { needs: ["handle", "url"] },
        "user/posts": { needs: ["handle", "url"], optional: ["cursor"] },
        "post": { needs: ["url", "id"] },
        "post/comments": { needs: ["url", "id"] },
      },
    },
    facebook: {
      label: "Facebook",
      endpoints: {
        "profile": { needs: ["url", "id", "handle"] },
        "profile/posts": { needs: ["url", "id", "handle"], optional: ["cursor"] },
      },
    },
    tiktok: {
      label: "TikTok",
      endpoints: {
        "profile": { needs: ["handle", "url"] },
        "video": { needs: ["url", "id"], optional: ["handle"] },
      },
    },
    youtube: {
      label: "YouTube",
      endpoints: {
        "search": { needs: ["query"], optional: ["time"] },
        "channel": { needs: ["handle", "url", "id"] },
        "video": { needs: ["url", "id"] },
        "video/transcript": { needs: ["url", "id"], optional: ["language"] },
        "video/comments": { needs: ["url", "id"], optional: ["cursor"] },
      },
    },
    reddit: {
      label: "Reddit",
      endpoints: {
        "search": { needs: ["query"], optional: ["sort", "time", "cursor"] },
        "subreddit": { needs: ["name", "url"], optional: ["sort", "time", "cursor"] },
        "post": { needs: ["url"] },
        "post/comments": { needs: ["url"], optional: ["sort", "cursor"] },
      },
    },
  },
  ecommerce: {
    amazon: {
      label: "Amazon",
      endpoints: {
        "search": { needs: ["query"], optional: ["country", "page", "sort"] },
        "search/suggestions": { needs: ["query"] },
        "product": { needs: ["url", "id"], optional: ["country"] },
        "product/offers": { needs: ["url", "id"], optional: ["country"] },
        "bestsellers": { needs: ["category", "url"], optional: ["country", "type", "page"] },
      },
    },
    walmart: {
      label: "Walmart",
      endpoints: {
        "search": { needs: ["query", "url"], optional: ["page"] },
        "product": { needs: ["url", "id"] },
        "product/reviews": { needs: ["url", "id"], optional: ["page", "sort"] },
      },
    },
    ebay: {
      label: "eBay",
      endpoints: {
        "search": { needs: ["query", "url"], optional: ["page", "country"] },
        "product": { needs: ["url", "id"], optional: ["country"] },
      },
    },
    etsy: {
      label: "Etsy",
      endpoints: {
        "search": { needs: ["query"], optional: ["page"] },
        "product": { needs: ["url", "id"] },
      },
    },
    flipkart: {
      label: "Flipkart",
      endpoints: {
        "search": { needs: ["query", "url"], optional: ["page"] },
        "product": { needs: ["url"] },
      },
    },
    myntra: {
      label: "Myntra",
      endpoints: {
        "search": { needs: ["query", "url"] },
        "product": { needs: ["url"] },
      },
    },
    google_shopping: {
      label: "Google Shopping",
      endpoints: {
        "search": { needs: ["query"], optional: ["country", "language", "page"], credits: 2 },
      },
    },
    wayfair: {
      label: "Wayfair",
      endpoints: {
        "product": { needs: ["url"] },
      },
    },
  },
} as const satisfies {
  social: Platforms<(typeof VERTICAL_PARAMS)["social"][number]>;
  ecommerce: Platforms<(typeof VERTICAL_PARAMS)["ecommerce"][number]>;
};

// Everything below reads the catalog; nothing below needs editing when an
// endpoint is added or dropped.

function platformsOf(category: VerticalCategory): Platforms {
  return VERTICALS_CATALOG[category];
}

/** Platform ids of a category, in catalog order: the tool's `platform` enum. */
export function verticalPlatforms(category: VerticalCategory): string[] {
  return Object.keys(platformsOf(category));
}

/** Every endpoint of a category across its platforms: the tool's `endpoint` enum. */
export function verticalEndpoints(category: VerticalCategory): string[] {
  const names = new Set<string>();
  for (const platform of Object.values(platformsOf(category))) {
    for (const name of Object.keys(platform.endpoints)) names.add(name);
  }
  return [...names];
}

/** The endpoint's spec, or undefined when the platform does not have it. */
export function findVerticalEndpoint(
  category: VerticalCategory,
  platform: string,
  endpoint: string
): EndpointSpec | undefined {
  const spec = platformsOf(category)[platform];
  return spec && Object.hasOwn(spec.endpoints, endpoint)
    ? spec.endpoints[endpoint]
    : undefined;
}

/** Platforms of a category that have `endpoint`. */
export function platformsWithEndpoint(
  category: VerticalCategory,
  endpoint: string
): string[] {
  return verticalPlatforms(category).filter(
    (platform) => findVerticalEndpoint(category, platform, endpoint) !== undefined
  );
}

function list(words: readonly string[], conjunction: string): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} ${conjunction} ${words[words.length - 1]}`;
}

/** "X, Instagram and Reddit": the platforms of a category, for prose. */
export function verticalPlatformLabels(category: VerticalCategory): string {
  return list(
    Object.values(platformsOf(category)).map((platform) => platform.label),
    "and"
  );
}

/** "handle or url; cursor": what one endpoint needs and, after the semicolon, also reads. */
function describeParams(spec: EndpointSpec): string {
  const needs = list(spec.needs, "or");
  const optional = (spec.optional ?? []).join(", ");
  if (needs && optional) return `${needs}; ${optional}`;
  return needs || (optional ? `optional: ${optional}` : "no params");
}

/** "search (query; sort, cursor), profile (handle or url)": one platform's endpoints. */
export function describePlatformEndpoints(
  category: VerticalCategory,
  platform: string
): string {
  const spec = platformsOf(category)[platform];
  if (!spec) return "";
  return Object.entries(spec.endpoints)
    .map(([name, endpoint]) => `${name} (${describeParams(endpoint)})`)
    .join(", ");
}

/** One sentence per platform listing its endpoints, for a tool description. */
export function describeVerticalEndpoints(category: VerticalCategory): string {
  return verticalPlatforms(category)
    .map((platform) => `${platform}: ${describePlatformEndpoints(category, platform)}.`)
    .join(" ");
}

/** Credits one call of an endpoint costs when it returns data. */
export function verticalCredits(
  category: VerticalCategory,
  platform: string,
  endpoint: string
): number {
  return (
    findVerticalEndpoint(category, platform, endpoint)?.credits ??
    platformsOf(category)[platform]?.credits ??
    DEFAULT_CREDITS
  );
}

/** The price sentence of a tool description, with every exception to the default. */
export function describeVerticalCredits(category: VerticalCategory): string {
  const exceptions: string[] = [];
  for (const [platform, spec] of Object.entries(platformsOf(category))) {
    if (spec.credits !== undefined && spec.credits !== DEFAULT_CREDITS) {
      exceptions.push(`${spec.credits} for any ${platform} call`);
    }
    for (const [name, endpoint] of Object.entries(spec.endpoints)) {
      if (endpoint.credits !== undefined && endpoint.credits !== (spec.credits ?? DEFAULT_CREDITS)) {
        exceptions.push(`${endpoint.credits} for ${platform} ${name}`);
      }
    }
  }
  const unit = DEFAULT_CREDITS === 1 ? "credit" : "credits";
  return `Costs ${DEFAULT_CREDITS} ${unit} per call${
    exceptions.length > 0 ? `, except ${list(exceptions, "and")}` : ""
  }; nothing is charged for an error or an empty list.`;
}
