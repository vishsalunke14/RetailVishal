import { useState, useEffect, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";

interface UseCountdownResult {
  seconds: number;
  isActive: boolean;
  start: (seconds: number) => void;
  reset: () => void;
  formatted: string;
}

export const useCountdown = (initialSeconds: number = 0): UseCountdownResult => {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isActive, setIsActive] = useState(false);

  // Ref to track end time for background handling
  const endTime = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const clearTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const start = (newSeconds: number) => {
    clearTimer();
    setSeconds(newSeconds);
    setIsActive(true);
    endTime.current = Date.now() + newSeconds * 1000;

    intervalRef.current = setInterval(() => {
      if (!endTime.current) return;

      const remaining = Math.ceil((endTime.current - Date.now()) / 1000);

      if (remaining <= 0) {
        clearTimer();
        setSeconds(0);
        setIsActive(false);
      } else {
        setSeconds(remaining);
      }
    }, 1000);
  };

  const reset = () => {
    clearTimer();
    setSeconds(0);
    setIsActive(false);
    endTime.current = null;
  };

  // Handle app background/foreground state
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState: AppStateStatus) => {
      if (nextAppState === "active" && isActive && endTime.current) {
        const remaining = Math.ceil((endTime.current - Date.now()) / 1000);
        if (remaining <= 0) {
          clearTimer();
          setSeconds(0);
          setIsActive(false);
        } else {
          setSeconds(remaining);
        }
      }
    });

    return () => {
      clearTimer();
      subscription.remove();
    };
  }, [isActive]);

  const formatTime = (time: number): string => {
    const minutes = Math.floor(time / 60);
    const secs = time % 60;
    return `${minutes}:${secs < 10 ? `0${secs}` : secs}`;
  };

  return {
    seconds,
    isActive,
    start,
    reset,
    formatted: formatTime(seconds),
  };
};
