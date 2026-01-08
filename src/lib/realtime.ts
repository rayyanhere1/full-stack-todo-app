"use client";

import { useEffect, useRef } from "react";

/**
 * Custom hook for periodic polling of task data
 * Useful for real-time updates without WebSockets
 */
export function usePollTasks(callback: () => Promise<void>, interval: number = 5000) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    const tick = async () => {
      await savedCallback.current();
    };

    const id = setInterval(tick, interval);
    return () => clearInterval(id);
  }, [interval]);
}
