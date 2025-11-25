import words from "./wordlist.txt";

const getFullUrls = (inputUrl: string | undefined, wordlist: string[]) => {
  if (!inputUrl) throw new Error("Please provide a url");

  // 1. Normalize Protocol (default to https)
  let baseUrl = inputUrl.trim();
  if (!/^https?:\/\//i.test(baseUrl)) {
    baseUrl = `https://${baseUrl}`;
  }

  // 2. Strip Trailing Slashes from Base
  // This ensures "site.com/" and "site.com" both become "site.com"
  baseUrl = baseUrl.replace(/\/+$/, "");

  // 3. Map the words
  return wordlist.map((word) => {
    // Strip Leading Slashes from the word to prevent double slashes
    const cleanPath = word.trim().replace(/^\/+/, "");
    return `${baseUrl}/${cleanPath}`;
  });
};

const fullUrls = getFullUrls(Bun.argv[2], words.split("\n"));

const responses = await Promise.all(
  fullUrls.map(async (url) => {
    try {
      const response = await fetch(url);
      return { url, status: response.status };
    } catch (error) {
      return { url, status: 500, error };
    }
  }),
);

const grouped = responses.reduce(
  (acc, item) => {
    const status = item.status;
    if (!acc[status]) acc[status] = [];
    acc[status].push(item);
    return acc;
  },
  {} as Record<number, typeof responses>,
);

Object.keys(grouped).forEach((statusKey) => {
  const status = Number(statusKey);
  const items = grouped[status];

  if (!items) {
    throw new Error(`No items found for status ${status}`);
  }

  let color = "\x1b[0m"; // Default (reset)
  if (status >= 200 && status < 300) color = Bun.color("green", "ansi");
  else if (status >= 300 && status < 400) color = Bun.color("blue", "ansi");
  else if (status >= 400 && status < 500) color = Bun.color("red", "ansi");
  else if (status >= 500) color = Bun.color("yellow", "ansi");

  // Print Header with Count
  console.log(
    `\n${color}[--- Status: ${status} | Count: ${items.length} ---]\x1b[0m`,
  );

  // Print URLs
  items.forEach(({ url, error }) => {
    if (error) {
      console.log(`    ${url} (Error: ${error})`);
    } else {
      console.log(`    ${url}`);
    }
  });
});
