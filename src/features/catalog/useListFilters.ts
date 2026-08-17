import { useCallback, useState } from 'react';

/**
 * Local `{ q, type, sort, page }` state for one catalog list page.
 *
 * Every brand/category/subcategory list (and each entity's product grid)
 * reads the same four `request.GET` params (see `clients/catalog.ts`'s
 * `listQuery`) and re-pages a Django `Paginator` — no cursor, no
 * `useInfiniteQuery`, just "page N of the current filter set". Changing the
 * search term, the type filter, or the sort is a new result set, so each
 * setter resets `page` back to 1; only `setPage` (Prev/Next, a page-number
 * click) leaves the others alone.
 */
export interface ListFiltersState {
  readonly q: string;
  readonly type: string;
  readonly sort: string;
  readonly page: number;
  readonly setQuery: (q: string) => void;
  readonly setType: (type: string) => void;
  readonly setSort: (sort: string) => void;
  readonly setPage: (page: number) => void;
}

export function useListFilters(initialSort = ''): ListFiltersState {
  const [q, setQ] = useState('');
  const [type, setTypeState] = useState('');
  const [sort, setSortState] = useState(initialSort);
  const [page, setPage] = useState(1);

  const setQuery = useCallback((next: string) => {
    setQ(next);
    setPage(1);
  }, []);

  const setType = useCallback((next: string) => {
    setTypeState(next);
    setPage(1);
  }, []);

  const setSort = useCallback((next: string) => {
    setSortState(next);
    setPage(1);
  }, []);

  return { q, type, sort, page, setQuery, setType, setSort, setPage };
}
