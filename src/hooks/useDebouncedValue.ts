import React from "react";

type UseDebouncedValueArgs<T> = {
  value: T;
  delayMs?: number;
};

export const useDebouncedValue = <T,>({
  value,
  delayMs = 250,
}: UseDebouncedValueArgs<T>): T => {
  const [debouncedValue, setDebouncedValue] = React.useState<T>(value);
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, value]);
  return debouncedValue;
};
