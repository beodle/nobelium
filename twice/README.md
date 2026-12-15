# taste life twice
Vercel root directory: twice. Framework: Next.js. Run npm ci and npm run build.
With no environment variables the build previews the public Ghost export only.
For private Notion access set NOTION_PAGE_ID to the database ID and NOTION_TOKEN to a read-only integration secret on the server. Share only the blog database with that integration.
Only published rows with Ghost IDs or Taste, Life or Work tags enter the query. New posts need a category, date, title, type Post and lowercase ASCII slug.
Existing posts use archived HTML and covers to preserve media. Set NOTION_BODY=live only after checking migrated media. New posts render Notion blocks. Revalidate after 120 seconds.
Original writing and media are not included in the theme license.
