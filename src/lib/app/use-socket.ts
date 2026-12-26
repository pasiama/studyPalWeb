"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { type Socket, io } from "socket.io-client";
import { getAccessToken } from "./client";
import { API_ORIGIN } from "./config";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handlers = Record<string, (payload: any) => void>;

/**
 * A live connection for one page. `onConnect` runs on every (re)connection, so joining there
 * also covers dropped connections. Handlers always see the latest state.
 */
export function useSocket(key: string, onConnect: (socket: Socket) => void, handlers: Handlers, onLeave?: (socket: Socket) => void) {
  const [connected, setConnected] = useState(false);
  const ref = useRef<Socket | null>(null);
  const connect = useEffectEvent((s: Socket) => {
    setConnected(true);
    onConnect(s);
  });
  const receive = useEffectEvent((event: string, payload: unknown) => handlers[event]?.(payload));
  const leave = useEffectEvent((s: Socket) => onLeave?.(s));

  useEffect(() => {
    const socket = io(API_ORIGIN, {
      transports: ["websocket", "polling"],
      // Asked again on each reconnection, because access tokens last 15 minutes.
      auth: (done) => {
        getAccessToken().then((token) => done({ token }), () => done({}));
      },
    });
    ref.current = socket;
    socket.on("connect", () => connect(socket));
    socket.on("disconnect", () => setConnected(false));
    // The server refusing the token stops automatic retries, so start them again.
    socket.on("connect_error", () => {
      if (!socket.active) setTimeout(() => ref.current === socket && socket.connect(), 5000);
    });
    socket.onAny((event, payload) => receive(event, payload));
    return () => {
      if (socket.connected) leave(socket);
      ref.current = null;
      socket.disconnect();
    };
  }, [key]);

  return { connected, emit: (event: string, payload: unknown) => ref.current?.emit(event, payload) };
}
