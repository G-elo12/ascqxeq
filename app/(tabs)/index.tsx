// app/(tabs)/index.tsx  — Tab Hidroponía
import { REST_URL, useScada } from "@/hooks/useScada";
import React, { useEffect, useRef } from "react";
import {
  Animated, Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const C = {
  bg: "#0A0C0E", surface: "#111416", border: "#1E2428",
  accent: "#00E5B0", warn: "#FFB020", danger: "#FF4040",
  info: "#3399FF", textPri: "#E8EDF2", textSec: "#5A6A78", textDim: "#2E3A44",
};
const MONO = Platform.select({ ios: "Courier New", android: "monospace" });

function Dot({ active, color }: { active: boolean; color: string }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) { pulse.setValue(1); return; }
    const a = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.7, duration: 800, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1,   duration: 800, useNativeDriver: true }),
    ]));
    a.start(); return () => a.stop();
  }, [active]);
  return (
    <View style={{ width: 12, height: 12, alignItems: "center", justifyContent: "center" }}>
      {active && (
        <Animated.View style={{
          position: "absolute", width: 12, height: 12, borderRadius: 6,
          backgroundColor: color, opacity: 0.3, transform: [{ scale: pulse }],
        }} />
      )}
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: active ? color : C.textDim }} />
    </View>
  );
}

function LevelBar({ pct, color }: { pct: number; color: string }) {
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fill, { toValue: Math.max(0, Math.min(pct, 100)), duration: 600, useNativeDriver: false }).start();
  }, [pct]);
  return (
    <View style={s.track}>
      <Animated.View style={[s.fill, {
        width: fill.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }),
        backgroundColor: color,
      }]} />
    </View>
  );
}

function SensorRow({ label, value, unit, warn, color }: any) {
  const col = warn ? C.warn : (color || C.textPri);
  return (
    <View style={s.sensorRow}>
      <Text style={s.label}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {warn && (
          <View style={[s.tag, { borderColor: C.warn }]}>
            <Text style={[s.tagText, { color: C.warn }]}>⚠</Text>
          </View>
        )}
        <Text style={[s.value, { color: col }]}>
          {value ?? "---"}
          <Text style={{ fontSize: 11, color: C.textSec }}> {unit}</Text>
        </Text>
      </View>
    </View>
  );
}

export default function HidroTab() {
  const { connected, hidro, send } = useScada();
  const { bomba, sensores: { temperatura, ph, nivel } } = hidro;

  const tempWarn = temperatura !== null && temperatura > 30;
  const phWarn   = ph !== null && (ph < 6 || ph > 8);
  const nivWarn  = nivel !== null && nivel < 20;

  const toggleBomba = () => {
    fetch(`${REST_URL}/cmd/hidro`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bomba: !bomba }),
    }).catch(() => {});
  };

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={s.header}>
        <Dot active={connected} color={connected ? C.accent : C.danger} />
        <Text style={s.title}>HIDROPONÍA</Text>
        <View style={[s.chip, { borderColor: connected ? C.accent : C.danger }]}>
          <Text style={[s.chipText, { color: connected ? C.accent : C.danger }]}>
            {connected ? "EN LÍNEA" : "SIN CONEXIÓN"}
          </Text>
        </View>
      </View>

      {/* Sensores */}
      <View style={s.panel}>
        <Text style={s.secLabel}>TELEMETRÍA</Text>
        <SensorRow label="TEMPERATURA" value={temperatura} unit="°C"  warn={tempWarn} color={tempWarn ? C.warn : C.accent} />
        <View style={s.div} />
        <SensorRow label="pH"          value={ph}          unit=""    warn={phWarn}   color={phWarn   ? C.warn : C.info}  />
        <View style={s.div} />
        <SensorRow label="NIVEL AGUA"  value={nivel}       unit="%"   warn={nivWarn}  color={nivWarn  ? C.danger : C.accent} />
        {nivel !== null && (
          <View style={{ marginTop: 8 }}>
            <LevelBar pct={nivel} color={nivWarn ? C.danger : C.accent} />
          </View>
        )}
      </View>

      {/* Control bomba */}
      <View style={s.panel}>
        <Text style={s.secLabel}>CONTROL ACTUADORES</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <TouchableOpacity
            style={[s.btn, bomba && { borderColor: C.accent, backgroundColor: `${C.accent}18` }, !connected && { opacity: 0.35 }]}
            onPress={toggleBomba}
            disabled={!connected}
            activeOpacity={0.7}
          >
            <View style={[s.led, { backgroundColor: bomba ? C.accent : C.textDim }]} />
            <Text style={[s.btnText, { color: bomba ? C.accent : C.textSec }]}>
              {bomba ? "BOMBA · ON" : "BOMBA · OFF"}
            </Text>
          </TouchableOpacity>
          <View style={[s.chip, { borderColor: bomba ? C.accent : C.textDim }]}>
            <Dot active={bomba} color={C.accent} />
            <Text style={[s.chipText, { color: bomba ? C.accent : C.textSec }]}>
              {bomba ? "OPERATIVA" : "DETENIDA"}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root:    { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  header:  { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  title:   { fontFamily: MONO, fontSize: 14, fontWeight: "700", color: C.textPri, letterSpacing: 4, flex: 1 },
  panel:   { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 4, padding: 14, gap: 10 },
  secLabel:{ fontFamily: MONO, fontSize: 9, color: C.textSec, letterSpacing: 3 },
  sensorRow:{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 4 },
  label:   { fontFamily: MONO, fontSize: 10, color: C.textSec, letterSpacing: 2 },
  value:   { fontFamily: MONO, fontSize: 18, color: C.textPri, fontWeight: "600", letterSpacing: 1 },
  track:   { height: 4, backgroundColor: C.border, borderRadius: 2, overflow: "hidden" },
  fill:    { height: "100%", borderRadius: 2 },
  div:     { height: 1, backgroundColor: C.border },
  tag:     { borderWidth: 1, borderRadius: 2, paddingHorizontal: 5, paddingVertical: 2 },
  tagText: { fontFamily: MONO, fontSize: 9, letterSpacing: 1 },
  chip:    { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 3, paddingHorizontal: 8, paddingVertical: 5 },
  chipText:{ fontFamily: MONO, fontSize: 9, letterSpacing: 1 },
  btn:     { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: C.border, borderRadius: 3, paddingHorizontal: 14, paddingVertical: 10 },
  led:     { width: 6, height: 6, borderRadius: 3 },
  btnText: { fontFamily: MONO, fontSize: 11, letterSpacing: 1.5 },
});