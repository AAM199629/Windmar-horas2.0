"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <p className="text-stone-600">Something went wrong.</p>
      <button
        onClick={reset}
        className="px-4 py-2 bg-amber-400 text-white rounded-md text-sm font-medium hover:bg-amber-500"
      >
        Try again
      </button>
    </div>
  );
}
