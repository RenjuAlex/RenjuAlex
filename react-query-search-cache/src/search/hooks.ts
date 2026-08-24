import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRecordById, searchRecords } from "./api";
import { defaultSearchCriteria, queryKeys, type SearchCriteria } from "./types";

export function useLastSearchCriteria() {
  const queryClient = useQueryClient();

  return (
    queryClient.getQueryData<SearchCriteria>(queryKeys.lastSearch) ?? defaultSearchCriteria
  );
}

export function saveLastSearchCriteria(queryClient: ReturnType<typeof useQueryClient>, criteria: SearchCriteria) {
  queryClient.setQueryData(queryKeys.lastSearch, criteria);
}

export function useRecordSearch(criteria: SearchCriteria, enabled = true) {
  return useQuery({
    queryKey: queryKeys.search(criteria),
    queryFn: () => searchRecords(criteria),
    enabled,
    // Keep the previous page visible while a new page loads.
    placeholderData: (previous) => previous,
  });
}

export function useRecordDetail(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.record(id ?? ""),
    queryFn: () => getRecordById(id!),
    enabled: Boolean(id),
  });
}
