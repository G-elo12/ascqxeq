// hooks/useScada.ts
import { useCallback, useEffect, useRef, useState } from "react";

export const WS_URL   = "wss://hidroyparking.onrender.com";
export const REST_URL = "https://hidroyparking.onrender.com";
export interface Sensores {
  temperatura: number | null;
  ph:          number | null;
  nivel:       number | null;
}

export interface HidroState {
  bomba:    boolean;
  sensores: Sensores;
}

export interface ParkingState {
  lugares_ocupados: number;
  capacidad:        number;
  pluma:            "arriba" | "abajo";
  sensor_a:         boolean;
  sensor_b:         boolean;
  ultimo_evento:    "entrada" | "salida" | null;
}

export interface Notif {
  id:      number;
  mensaje: string;
  origen:  string;
  fecha:   string;
}

const DEFAULT_HIDRO: HidroState = {
  bomba:    false,
  sensores: { temperatura: null, ph: null, nivel: null },
};

const DEFAULT_PARKING: ParkingState = {
  lugares_ocupados: 0,
  capacidad:        50,
  pluma:            "arriba",
  sensor_a:         false,
  sensor_b:         false,
  ultimo_evento:    null,
};

export function useScada() {
  const ws        = useRef<WebSocket | null>(null);
  const retryRef  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [connected, setConnected] = useState(false);
  const [hidro,     setHidro]     = useState<HidroState>(DEFAULT_HIDRO);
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
            if (msg.hidro)   setHidro(msg.hidro);
            if (msg.parking) setParking(msg.parking);
            break;
          case "sensor_data_hidro":
            setHidro((h) => ({ ...h, sensores: msg.sensores }));
            break;
          case "cmd_hidro":
            setHidro((h) => ({ ...h, bomba: msg.bomba }));
            break;
          case "parking_state":
            setParking({
              lugares_ocupados: msg.lugares_ocupados,
              capacidad:        msg.capacidad,
              pluma:            msg.pluma,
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

  return { connected, hidro, parking, notifs, send };
}