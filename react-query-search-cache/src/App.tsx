import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { queryClient } from "./search/queryClient";
import { RecordDetailPage } from "./search/RecordDetailPage";
import { SearchPage } from "./search/SearchPage";

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <main className="app">
          <Routes>
            <Route path="/" element={<SearchPage />} />
            <Route path="/records/:id" element={<RecordDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
