import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { ws } from "@shared/routes";
import { z } from "zod";

export function useSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const handlers = useRef<Map<string, (data: unknown) => void>>(new Map());

  useEffect(() => {
    socketRef.current = io(window.location.origin, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current.on("connect", () => setIsConnected(true));
    socketRef.current.on("disconnect", () => setIsConnected(false));

    // Map through our shared ws schema and listen
    Object.keys(ws.receive).forEach((event) => {
      socketRef.current?.on(event, (data) => {
        try {
          const schema = ws.receive[event as keyof typeof ws.receive] as z.ZodType;
          const validated = schema.parse(data);
          handlers.current.get(event)?.(validated);
        } catch (err) {
          console.error(`[Socket] Error parsing event ${event}:`, err);
        }
      });
    });

    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, []);

  const on = <K extends keyof typeof ws.receive>(
    event: K,
    handler: (data: z.infer<typeof ws.receive[K]>) => void
  ) => {
    handlers.current.set(event as string, handler as (data: unknown) => void);
  };

  const off = <K extends keyof typeof ws.receive>(event: K) => {
    handlers.current.delete(event as string);
  };

  return { isConnected, on, off };
}
