// app/(tabs)/explore.tsx  — Tab Parking
import { REST_URL, useScada } from "@/hooks/useScada";
import React, { useEffect, useRef } from "react";
import {
  Animated, Dimensions, Platform,
  ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from "react-native";

const { width: SW } = Dimensions.get("window");
const COLS = 10;

const C = {
  bg: "#0A0C0E", surface: "#111416", border: "#1E2428",
  accent: "#00E5B0", warn: "#FFB020", danger: "#FF4040",
  info: "#3399FF", textPri: "#E8EDF2", textSec: "#5A6A78", textDim: "#2E3A44",
  occ: "#FF4040", occDim: "#2E0A0A", free: "#00C48C", freeDim: "#0A2E24",
};
const MONO = Platform.select({ ios: "Courier New", android: "monospace" });
const CELL = Math.floor((SW - 32 - 44 - (COLS - 1) * 3) / COLS);

// ── Celda ────────────────────────────────────────────────────
function Cell({ occupied }: { occupied: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  const prev  = useRef(occupied);
  useEffect(() => {
    if (prev.current !== occupied) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.3, duration: 100, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1,   duration: 150, useNativeDriver: true }),
      ]).start();
    }
    prev.current = occupied;
  }, [occupied]);
  return (
    <Animated.View style={[
      s.cell,
      { backgroundColor: occupied ? C.occDim : C.freeDim, borderColor: occupied ? C.occ : C.free },
      { transform: [{ scale }] },
    ]}>
      <View style={[s.dot, { backgroundColor: occupied ? C.occ : C.free }]} />
    </Animated.View>
  );
}

// ── Cuadrícula ───────────────────────────────────────────────
function Grid({ occupied, capacity }: { occupied: number; capacity: number }) {
  const slots = Array.from({ length: capacity }, (_, i) => i < occupied);
  const rows: boolean[][] = [];
  for (let r = 0; r < slots.length; r += COLS) rows.push(slots.slice(r, r + COLS));

  return (
    <View style={{ gap: 3 }}>
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={s.rowLbl}>{ri * COLS + 1}–{Math.min(ri * COLS + COLS, capacity)}</Text>
          <View style={{ flexDirection: "row", gap: 3 }}>
            {row.map((occ, ci) => <Cell key={ci} occupied={occ} />)}
            {row.length < COLS && Array.from({ length: COLS - row.length }).map((_, ci) => (
              <View key={`e${ci}`} style={{ width: CELL, height: CELL }} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

// ── Chip ─────────────────────────────────────────────────────
function Chip({ label, color }: { label: string; color: string }) {
  return (
    <View style={[s.chip, { borderColor: color }]}>
      <Text style={[s.chipText, { color }]}>{label}</Text>
    </View>
  );
}

// ── Botón ────────────────────────────────────────────────────
function Btn({ label, active, color, onPress, disabled }: any) {
  return (
    <TouchableOpacity
      style={[s.btn, active && { borderColor: color, backgroundColor: `${color}18` }, disabled && { opacity: 0.35 }]}
      onPress={onPress} disabled={disabled} activeOpacity={0.7}
    >
      <Text style={[s.btnText, { color: active ? color : C.textSec }]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Sección de control de una pluma ──────────────────────────
function PlumaControl({
  label, puerta, estado, connected,
}: {
  label: string;
  puerta: "entrada" | "salida";
  estado: "arriba" | "abajo";
  connected: boolean;
}) {
  const sendCmd = (accion: "arriba" | "abajo") => {
    fetch(`${REST_URL}/cmd/parking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ puerta, accion }),
    }).catch(() => {});
  };

  return (
    <View style={s.plumaBox}>
      <Text style={s.plumaLabel}>{label}</Text>
      <Chip
        label={estado.toUpperCase()}
        color={estado === "abajo" ? C.warn : C.accent}
      />
      <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
        <Btn
          label="▲  SUBIR"
          active={estado === "arriba"}
          color={C.accent}
          onPress={() => sendCmd("arriba")}
          disabled={!connected}
        />
        <Btn
          label="▼  BAJAR"
          active={estado === "abajo"}
          color={C.warn}
          onPress={() => sendCmd("abajo")}
          disabled={!connected}
        />
      </View>
    </View>
  );
}

// ── Pantalla principal ────────────────────────────────────────
export default function ParkingTab() {
  const { connected, parking } = useScada();
  const {
    lugares_ocupados: occ,
    capacidad: cap,
    pluma_entrada,
    pluma_salida,
    sensor_a,
    sensor_b,
    ultimo_evento,
  } = parking;

  const pct    = cap > 0 ? occ / cap : 0;
  const color  = pct >= 1 ? C.danger : pct >= 0.9 ? C.warn : C.accent;
  const isFull = pct >= 1;

  const reset = () =>
    fetch(`${REST_URL}/cmd/parking/reset`, { method: "POST" }).catch(() => {});

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

      {/* Header */}
      <View style={s.header}>
        <View style={[s.connDot, { backgroundColor: connected ? C.accent : C.danger }]} />
        <Text style={s.title}>PARKING</Text>
        <Text style={[s.connLabel, { color: connected ? C.accent : C.danger }]}>
          {connected ? "EN LÍNEA" : "SIN CONEXIÓN"}
        </Text>
      </View>

      {/* Alerta lleno */}
      {isFull && (
        <View style={s.alertFull}>
          <Text style={s.alertText}>⬛  ESTACIONAMIENTO LLENO</Text>
        </View>
      )}

      {/* Contador + barra */}
      <View style={s.panel}>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
          <Text style={[s.bigNum, { color }]}>{occ}</Text>
          <Text style={s.bigOf}>/ {cap}</Text>
          <Text style={s.bigLabel}>OCUPADOS</Text>
        </View>
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.min(pct * 100, 100)}%`, backgroundColor: color }]} />
        </View>
        <View style={s.pctRow}>
          <Text style={s.meta}>0</Text>
          <Text style={[s.meta, { color }]}>{Math.round(pct * 100)}%</Text>
          <Text style={s.meta}>{cap}</Text>
        </View>

        {/* Chips estado sensores y último evento */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
          <Chip label={`IR·A ${sensor_a ? "●" : "○"}`} color={sensor_a ? C.warn : C.textDim} />
          <Chip label={`IR·B ${sensor_b ? "●" : "○"}`} color={sensor_b ? C.warn : C.textDim} />
          {ultimo_evento && (
            <Chip
              label={`↑ ${ultimo_evento.toUpperCase()}`}
              color={ultimo_evento === "entrada" ? C.accent : C.info}
            />
          )}
        </View>
      </View>

      {/* Leyenda */}
      <View style={{ flexDirection: "row", gap: 16, paddingHorizontal: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: C.occ }} />
          <Text style={s.meta}>OCUPADO</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: C.free }} />
          <Text style={s.meta}>LIBRE</Text>
        </View>
      </View>

      {/* Cuadrícula */}
      <View style={s.panel}>
        <Text style={s.secLabel}>MAPA DE ESPACIOS</Text>
        <Grid occupied={occ} capacity={cap} />
      </View>

      {/* Control plumas independientes */}
      <View style={s.panel}>
        <Text style={s.secLabel}>CONTROL PLUMAS</Text>
        <PlumaControl
          label="ENTRADA"
          puerta="entrada"
          estado={pluma_entrada}
          connected={connected}
        />
        <View style={s.divider} />
        <PlumaControl
          label="SALIDA"
          puerta="salida"
          estado={pluma_salida}
          connected={connected}
        />
      </View>

      {/* Reset contador */}
      <View style={s.panel}>
        <Text style={s.secLabel}>ADMINISTRACIÓN</Text>
        <Btn
          label="↺  RESET CONTADOR"
          active={false}
          color={C.danger}
          onPress={reset}
          disabled={!connected}
        />
      </View>

      <Text style={s.footer}>{REST_URL} · {cap} espacios</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root:      { flex: 1, backgroundColor: C.bg },
  content:   { padding: 16, gap: 12, paddingBottom: 40 },
  header:    { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.border },
  title:     { fontFamily: MONO, fontSize: 14, fontWeight: "700", color: C.textPri, letterSpacing: 4, flex: 1 },
  connDot:   { width: 7, height: 7, borderRadius: 4 },
  connLabel: { fontFamily: MONO, fontSize: 9, letterSpacing: 1 },
  panel:     { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 4, padding: 14, gap: 8 },
  secLabel:  { fontFamily: MONO, fontSize: 9, color: C.textSec, letterSpacing: 3 },
  alertFull: { backgroundColor: `${C.danger}15`, borderWidth: 1, borderColor: C.danger, borderRadius: 3, paddingVertical: 10, alignItems: "center" },
  alertText: { fontFamily: MONO, fontSize: 11, color: C.danger, letterSpacing: 1.5 },
  bigNum:    { fontFamily: MONO, fontSize: 36, fontWeight: "700", letterSpacing: -1 },
  bigOf:     { fontFamily: MONO, fontSize: 18, color: C.textSec },
  bigLabel:  { fontFamily: MONO, fontSize: 9, color: C.textSec, letterSpacing: 2, alignSelf: "flex-end", marginBottom: 5 },
  track:     { height: 5, backgroundColor: C.border, borderRadius: 3, overflow: "hidden" },
  fill:      { height: "100%", borderRadius: 3 },
  pctRow:    { flexDirection: "row", justifyContent: "space-between", marginTop: 3 },
  meta:      { fontFamily: MONO, fontSize: 9, color: C.textSec, letterSpacing: 1 },
  chip:      { borderWidth: 1, borderRadius: 3, paddingHorizontal: 8, paddingVertical: 4 },
  chipText:  { fontFamily: MONO, fontSize: 9, letterSpacing: 1 },
  rowLbl:    { fontFamily: MONO, fontSize: 8, color: C.textDim, width: 36, letterSpacing: 0.5 },
  cell:      { width: CELL, height: CELL, borderRadius: 3, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  dot:       { width: 4, height: 4, borderRadius: 2 },
  btn:       { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: C.border, borderRadius: 3, paddingHorizontal: 14, paddingVertical: 10 },
  btnText:   { fontFamily: MONO, fontSize: 11, letterSpacing: 1.5 },
  footer:    { fontFamily: MONO, fontSize: 8, color: C.textDim, textAlign: "center", letterSpacing: 1, marginTop: 4 },
  plumaBox:  { gap: 4 },
  plumaLabel:{ fontFamily: MONO, fontSize: 9, color: C.textSec, letterSpacing: 2 },
  divider:   { height: 1, backgroundColor: C.border, marginVertical: 8 },
});