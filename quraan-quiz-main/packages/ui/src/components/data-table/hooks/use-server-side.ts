/**
 * Hook for managing server-side operations
 */

import { useCallback, useRef } from "react";
import { ServerSideParams, DataTableState } from "../types";
import { tableStateToServerParams, debounce } from "../utils/url-serialization";

/**
 * Hook to manage server-side data operations
 */
export function useServerSide({
  onServerSideChange,
  debounceMs = 300,
}: {
  onServerSideChange: (params: ServerSideParams) => void | Promise<void>;
  debounceMs?: number;
}) {
  // Debounced server call - prevent infinite loops by checking if params changed
  const lastParamsRef = useRef<ServerSideParams | null>(null);

  const debouncedServerCall = useCallback(
    debounce((params: ServerSideParams) => {
      // Prevent duplicate calls with same params
      if (JSON.stringify(params) === JSON.stringify(lastParamsRef.current)) {
        return;
      }
      lastParamsRef.current = params;
      onServerSideChange(params);
    }, debounceMs),
    [onServerSideChange, debounceMs]
  );

  // Update server with table state
  const updateServer = useCallback(
    (tableState: DataTableState) => {
      const params: ServerSideParams = tableStateToServerParams(tableState);
      debouncedServerCall(params);
    },
    [debouncedServerCall]
  );

  // Immediate server update (no debounce)
  const updateServerImmediate = useCallback(
    (tableState: DataTableState) => {
      const params: ServerSideParams = tableStateToServerParams(tableState);
      onServerSideChange(params);
    },
    [onServerSideChange]
  );

  return {
    updateServer,
    updateServerImmediate,
  };
}
