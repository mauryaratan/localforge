"use client";

import { useCallback, useEffect, useState } from "react";
import { getStorageValue, scheduleStorageValue } from "@/lib/utils";

/** Keep the server and first client render identical for a fixed tool key. */
export const useStoredInput = (key: string, fallback = "") => {
  const [value, setValue] = useState(() => getStorageValue(key, fallback));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const update = useCallback(
    (next: string) => {
      setValue(next);
      scheduleStorageValue(key, next);
    },
    [key]
  );

  return [hydrated ? value : fallback, update, hydrated] as const;
};
