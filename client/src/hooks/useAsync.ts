import { useCallback, useEffect, useRef, useState, type DependencyList } from "react";
import { isAbortError } from "../lib/api";

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Runs an async loader whenever `deps` change, aborting stale requests and
 * exposing loading / error / reload states. Previous data stays visible while
 * a refresh (e.g. filter change) is in flight.
 */
export function useAsync<T>(loader: (signal: AbortSignal) => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, loading: true, error: null });
  const [nonce, setNonce] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState((prev) => ({ data: prev.data, loading: true, error: null }));

    loaderRef.current(controller.signal).then(
      (data) => {
        if (active) setState({ data, loading: false, error: null });
      },
      (error: unknown) => {
        if (!active || isAbortError(error)) return;
        const message = error instanceof Error && error.message ? error.message : "Something went wrong. Please try again.";
        setState((prev) => ({ data: prev.data, loading: false, error: message }));
      }
    );

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const setData = useCallback((updater: T | ((previous: T | null) => T | null)) => {
    setState((prev) => ({
      ...prev,
      data: typeof updater === "function" ? (updater as (previous: T | null) => T | null)(prev.data) : updater,
    }));
  }, []);

  return { ...state, reload, setData };
}
