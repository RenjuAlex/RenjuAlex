# React Query search cache sample

This sample shows how to keep a search grid's request/response in **TanStack Query** so a user can open a record, click Back, and land on the previous result set **without putting search state in the URL and without calling the search API again**.

## Why this replaces query-string refetch

Typical flow today:

1. Search page writes `?q=eng&page=2` to the URL.
2. Detail page is a different route.
3. Browser Back restores the URL, the search page remounts, and `useEffect` / router code **calls the API again**.

With React Query:

1. The search API is keyed by the criteria object: `['search', 'results', { query, status, page, pageSize }]`.
2. The last criteria is stored in the same `QueryClient` under `['search', 'lastCriteria']`.
3. `staleTime` keeps that result **fresh**. When the search page remounts, `useQuery` returns the cached payload immediately.

You can still sync criteria to the URL for shareable links. Cache and URL solve different problems: **URL is for identity/share**, **React Query is for not refetching**.

## Run

```bash
cd react-query-search-cache
npm install
npm run dev
```

Open the app, search, paginate, open **Details**, then **Back to search results**. The green badge should read **Served from React Query cache** (the mock API waits 700ms on a real network call so the difference is obvious).

## Pattern to copy into your app

```ts
const queryKeys = {
  lastSearch: ["search", "lastCriteria"] as const,
  search: (criteria: SearchCriteria) => ["search", "results", criteria] as const,
};

useQuery({
  queryKey: queryKeys.search(criteria),
  queryFn: () => searchRecords(criteria),
  staleTime: 5 * 60 * 1000,
  gcTime: 30 * 60 * 1000,
  placeholderData: (previous) => previous,
});

// After each successful search:
queryClient.setQueryData(queryKeys.lastSearch, criteria);
```

On the search page, initialize state from `queryClient.getQueryData(queryKeys.lastSearch)` instead of from `location.search`.

Details for a row use a **different** key (`['records', id]`), so opening a detail page never wipes the list cache.

## Optional: keep the URL *and* the cache

If you still want bookmarkable searches, write the query string on submit **and** use the same query key. Back navigation will restore the URL; React Query will skip the network while `staleTime` has not expired (`refetchOnMount` defaults to refetch only when stale).
