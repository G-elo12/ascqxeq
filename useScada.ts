// hooks/useScada.ts
import { useCallback, useEffect, useRef, useState } from "react";

export const WS_URL   = "wss://parking.onrender.com";
export const REST_URL = "https://parking.onrender.com";

export interface ParkingState {
  lugares_ocupados: number;
  capacidad:        number;
  pluma_entrada:    "arriba" | "abajo";
  pluma_salida:     "arriba" | "abajo";
  sensor_a:         boolean;
  sensor_b:         boolean;
  ultimo_evento:    "entrada" | "salida" | null;
}

export interface Notif {
  id:      number;
  mensaje: string;
  fecha:   string;
}

const DEFAULT_PARKING: ParkingState = {
  lugares_ocupados: 0,
  capacidad:        50,
  pluma_entrada:    "arriba",
  pluma_salida:     "arriba",
  sensor_a:         false,
  sensor_b:         false,
  ultimo_evento:    null,
};

export function useScada() {
  const ws       = useRef<WebSocket | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [connected, setConnected] = useState(false);
  const [parking,   setParking]   = useState<ParkingState>(DEFAULT_PARKING);
  const [notifs,    setNotifs]    = useState<Notif[]>([]);

  const connect = useCallback(() => {
    if (ws.current) ws.current.close();

    const socket = new WebSocket(WS_URL);
    ws.current = socket;

    socket.onopen = () => {
      setConnected(true);
      socket.send(JSON.stringify({ type: "register", device: "dashboard" }));
    };

    socket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        switch (msg.type) {

          case "state_sync":
            if (msg.parking) setParking(msg.parking);
            break;

          case "parking_state":
            setParking({
              lugares_ocupados: msg.lugares_ocupados,
              capacidad:        msg.capacidad,
              pluma_entrada:    msg.pluma_entrada,
              pluma_salida:     msg.pluma_salida,
              sensor_a:         msg.sensor_a,
              sensor_b:         msg.sensor_b,
              ultimo_evento:    msg.ultimo_evento,
            });
            break;

          case "notification":
            setNotifs((n) => [msg.data, ...n].slice(0, 30));
            break;
        }
      } catch {}
    };

    socket.onclose = () => {
      setConnected(false);
      retryRef.current = setTimeout(connect, 3000);
    };

    socket.onerror = () => socket.close();
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (retryRef.current) clearTimeout(retryRef.current);
      ws.current?.close();
    };
  }, [connect]);

  const send = useCallback((obj: object) => {
    if (ws.current?.readyState === WebSocket.OPEN)
      ws.current.send(JSON.stringify(obj));
  }, []);

  return { connected, parking, notifs, send };
}