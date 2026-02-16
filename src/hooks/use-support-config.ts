"use client";

import { useEffect, useState } from "react";
import {
  subscribeToConfig,
  DEFAULT_SUPPORT_CONFIG,
  type SupportConfig,
} from "@/lib/firestore";

export function useSupportConfig(): SupportConfig & { loading: boolean } {
  const [config, setConfig] = useState<SupportConfig | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToConfig(setConfig);
    return unsubscribe;
  }, []);

  if (!config) {
    return {
      ...DEFAULT_SUPPORT_CONFIG,
      loading: true,
    };
  }

  return {
    ...config,
    loading: false,
  };
}
