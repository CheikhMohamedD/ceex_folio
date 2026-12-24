"use client";

import { useEffect, useState } from "react";
import { onAnnounce } from "./toast";

const DURATION = 3000;

export function Toaster() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    let timer = 0;
    const stop = onAnnounce((next) => {
      window.clearTimeout(timer);
      setMessage(next);
      timer = window.setTimeout(() => setMessage(""), DURATION);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <div className="toast" role="status" aria-live="polite" hidden={!message}>
      {message}
    </div>
  );
}
