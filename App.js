import { useState, useEffect, useCallback } from "react";
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  SafeAreaView, StatusBar, ActivityIndicator, Switch,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Constants ───────────────────────────────────────────────────────────────
const CITIES = {
  "Berlin":           { lat: 52.52,  lon: 13.41 },
  "Hamburg":          { lat: 53.55,  lon: 10.00 },
  "München":          { lat: 48.14,  lon: 11.58 },
  "Köln":             { lat: 50.94,  lon: 6.96  },
  "Frankfurt":        { lat: 50.11,  lon: 8.68  },
  "Stuttgart":        { lat: 48.78,  lon: 9.18  },
  "Düsseldorf":       { lat: 51.23,  lon: 6.79  },
  "Leipzig":          { lat: 51.34,  lon: 12.38 },
  "Dortmund":         { lat: 51.51,  lon: 7.47  },
  "Essen":            { lat: 51.46,  lon: 7.01  },
  "Bremen":           { lat: 53.08,  lon: 8.80  },
  "Dresden":          { lat: 51.05,  lon: 13.74 },
  "Hannover":         { lat: 52.37,  lon: 9.73  },
  "Nürnberg":         { lat: 49.45,  lon: 11.08 },
  "Duisburg":         { lat: 51.43,  lon: 6.76  },
  "Bochum":           { lat: 51.48,  lon: 7.22  },
  "Wuppertal":        { lat: 51.27,  lon: 7.20  },
  "Bielefeld":        { lat: 52.02,  lon: 8.53  },
  "Bonn":             { lat: 50.73,  lon: 7.10  },
  "Münster":          { lat: 51.96,  lon: 7.63  },
  "Mannheim":         { lat: 49.49,  lon: 8.47  },
  "Karlsruhe":        { lat: 49.01,  lon: 8.40  },
  "Augsburg":         { lat: 48.37,  lon: 10.90 },
  "Wiesbaden":        { lat: 50.08,  lon: 8.24  },
  "Gelsenkirchen":    { lat: 51.51,  lon: 7.09  },
  "Mönchengladbach":  { lat: 51.19,  lon: 6.44  },
  "Braunschweig":     { lat: 52.27,  lon: 10.52 },
  "Chemnitz":         { lat: 50.83,  lon: 12.92 },
  "Kiel":             { lat: 54.32,  lon: 10.14 },
  "Aachen":           { lat: 50.78,  lon: 6.08  },
  "Halle":            { lat: 51.48,  lon: 11.97 },
  "Magdeburg":        { lat: 52.13,  lon: 11.63 },
  "Freiburg":         { lat: 47.99,  lon: 7.84  },
  "Krefeld":          { lat: 51.34,  lon: 6.56  },
  "Lübeck":           { lat: 53.87,  lon: 10.69 },
  "Oberhausen":       { lat: 51.47,  lon: 6.86  },
  "Erfurt":           { lat: 50.98,  lon: 11.03 },
  "Mainz":            { lat: 49.99,  lon: 8.27  },
  "Rostock":          { lat: 54.09,  lon: 12.10 },
  "Kassel":           { lat: 51.31,  lon: 9.50  },
  "Hagen":            { lat: 51.36,  lon: 7.47  },
  "Hamm":             { lat: 51.68,  lon: 7.82  },
  "Saarbrücken":      { lat: 49.23,  lon: 7.00  },
  "Mülheim":          { lat: 51.43,  lon: 6.88  },
  "Potsdam":          { lat: 52.39,  lon: 13.06 },
  "Ludwigshafen":     { lat: 49.48,  lon: 8.44  },
  "Oldenburg":        { lat: 53.14,  lon: 8.21  },
  "Leverkusen":       { lat: 51.05,  lon: 6.98  },
  "Osnabrück":        { lat: 52.28,  lon: 8.05  },
  "Heidelberg":       { lat: 49.40,  lon: 8.69  },
  "Darmstadt":        { lat: 49.87,  lon: 8.65  },
  "Regensburg":       { lat: 49.02,  lon: 12.10 },
  "Ingolstadt":       { lat: 48.76,  lon: 11.42 },
  "Würzburg":         { lat: 49.80,  lon: 9.93  },
  "Ulm":              { lat: 48.40,  lon: 9.99  },
  "Wolfsburg":        { lat: 52.42,  lon: 10.79 },
  "Göttingen":        { lat: 51.54,  lon: 9.93  },
  "Bottrop":          { lat: 51.52,  lon: 6.93  },
  "Recklinghausen":   { lat: 51.61,  lon: 7.20  },
  "Bremerhaven":      { lat: 53.55,  lon: 8.58  },
  "Trier":            { lat: 49.75,  lon: 6.64  },
  "Jena":             { lat: 50.93,  lon: 11.59 },
  "Konstanz":         { lat: 47.66,  lon: 9.18  },
  "Bamberg":          { lat: 49.90,  lon: 10.90 },
};

const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 6–21h
const DAYS_DE = ["So","Mo","Di","Mi","Do","Fr","Sa"];
const MONTH_DE = ["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];

// ─── Score logic ─────────────────────────────────────────────────────────────
function bikeScore(rain, wind, temp, uv) {
  let s = 100;
  if (rain > 80) s -= 50; else if (rain > 50) s -= 30; else if (rain > 30) s -= 15; else if (rain > 10) s -= 5;
  if (wind > 40) s -= 30; else if (wind > 25) s -= 15; else if (wind > 15) s -= 5;
  if (temp < 0) s -= 35; else if (temp < 5) s -= 20; else if (temp < 10) s -= 8;
  else if (temp > 35) s -= 25; else if (temp > 30) s -= 10;
  if (uv > 0 && uv < 5 && rain < 20) s += 5;
  return Math.max(0, Math.min(100, Math.round(s)));
}

function scoreColor(s) {
  if (s >= 70) return C.green;
  if (s >= 45) return C.yellow;
  return C.red;
}

function scoreLabel(s) {
  if (s >= 80) return "Perfekt 🎉";
  if (s >= 65) return "Gut 👍";
  if (s >= 50) return "Okay 😐";
  if (s >= 35) return "Mäßig 😕";
  return "Schlecht ❌";
}

function scoreTip(s, city) {
  if (s >= 70) return `Heute ist ein perfekter Tag zum Radfahren in ${city}!`;
  if (s >= 45) return `Geht so in ${city} — Regenjacke mitnehmen.`;
  return `Lieber nicht radfahren in ${city}. Morgen vielleicht besser?`;
}

function bestHour(hourlyScores) {
  let best = { h: 9, s: 0 };
  for (let h = 6; h <= 19; h++) {
    if ((hourlyScores[h] || 0) > best.s) best = { h, s: hourlyScores[h] };
  }
  return best;
}

function windLabel(w) {
  if (w < 10) return "Windstill";
  if (w < 20) return "Leicht";
  if (w < 30) return "Mäßig";
  if (w < 40) return "Stark";
  return "Sturm ⚠";
}

function uvLabel(u) {
  if (u <= 2) return "Niedrig";
  if (u <= 5) return "Mäßig";
  if (u <= 7) return "Hoch";
  return "Sehr hoch";
}

// ─── Color palette ────────────────────────────────────────────────────────────
const C = {
  bg:       "#0a0f1e",
  surface:  "#111827",
  surface2: "#1a2235",
  border:   "#1f2d45",
  green:    "#22d3a0",
  yellow:   "#fbbf24",
  red:      "#f87171",
  blue:     "#60a5fa",
  text:     "#f0f4ff",
  muted:    "#64748b",
  accent:   "#22d3a0",
};

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState("heute");
  const [city, setCity] = useState("Berlin");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [locationCity, setLocationCity] = useState(null);
  const [expandedDay, setExpandedDay] = useState(0);

  // Load saved prefs
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem("veloCity");
        if (saved) setCity(saved);
        const notif = await AsyncStorage.getItem("veloNotif");
        if (notif) setNotifEnabled(JSON.parse(notif));
      } catch (_) {}
    })();
  }, []);

  // Location detect
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
        // Find closest city
        let closest = "Berlin"; let minDist = Infinity;
        for (const [name, coords] of Object.entries(CITIES)) {
          const d = Math.abs(coords.lat - loc.coords.latitude) + Math.abs(coords.lon - loc.coords.longitude);
          if (d < minDist) { minDist = d; closest = name; }
        }
        setLocationCity(closest);
        setCity(closest);
        AsyncStorage.setItem("veloCity", closest);
      } catch (_) {}
    })();
  }, []);

  // Fetch weather
  const fetchWeather = useCallback(async (c) => {
    setLoading(true); setError(null);
    try {
      const { lat, lon } = CITIES[c];
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&hourly=temperature_2m,precipitation_probability,windspeed_10m,uv_index` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,windspeed_10m_max,uv_index_max` +
        `&timezone=Europe%2FBerlin&forecast_days=7`;
      const res = await fetch(url);
      const json = await res.json();
      setData(processData(json));
    } catch (e) {
      setError("Keine Verbindung. Bitte erneut versuchen.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchWeather(city); }, [city]);

  function processData(json) {
    const { daily, hourly } = json;
    const now = new Date();

    // Build hourly scores per day
    const dayScores = {}; // { "2026-03-10": { 9: 82, 10: 75, ... } }
    for (let i = 0; i < hourly.time.length; i++) {
      const t = new Date(hourly.time[i]);
      const key = hourly.time[i].slice(0, 10);
      const h = t.getHours();
      if (h < 6 || h > 21) continue;
      if (!dayScores[key]) dayScores[key] = {};
      dayScores[key][h] = bikeScore(
        hourly.precipitation_probability[i],
        hourly.windspeed_10m[i],
        hourly.temperature_2m[i],
        hourly.uv_index[i],
      );
    }

    const days = daily.time.map((dateStr, i) => {
      const d = new Date(dateStr);
      const avgTemp = (daily.temperature_2m_max[i] + daily.temperature_2m_min[i]) / 2;
      const score = bikeScore(
        daily.precipitation_probability_max[i],
        daily.windspeed_10m_max[i],
        avgTemp,
        daily.uv_index_max[i],
      );
      const hourlyScores = dayScores[dateStr] || {};
      const best = bestHour(hourlyScores);
      return {
        date: dateStr,
        dayName: i === 0 ? "Heute" : i === 1 ? "Morgen" : DAYS_DE[d.getDay()],
        dateLabel: `${d.getDate()}. ${MONTH_DE[d.getMonth()]}`,
        tempMax: Math.round(daily.temperature_2m_max[i]),
        tempMin: Math.round(daily.temperature_2m_min[i]),
        rain: daily.precipitation_probability_max[i],
        wind: Math.round(daily.windspeed_10m_max[i]),
        uv: Math.round(daily.uv_index_max[i]),
        score,
        hourlyScores,
        bestHour: best.h,
        bestScore: best.s,
      };
    });

    return { days, fetchedAt: now };
  }

  async function toggleNotif(val) {
    setNotifEnabled(val);
    AsyncStorage.setItem("veloNotif", JSON.stringify(val));
  }

  const today = data?.days?.[0];

  return (
    <SafeAreaView style={[styles.safe, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>🚲 VELOWETTER</Text>
          <Text style={styles.appSub}>{locationCity ? `📍 ${city}` : city}</Text>
        </View>
        <TouchableOpacity onPress={() => fetchWeather(city)} style={styles.refreshBtn}>
          <Text style={{ color: C.accent, fontSize: 20 }}>↻</Text>
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <View style={styles.tabBar}>
        {[
          { id: "heute", label: "Heute" },
          { id: "woche", label: "7 Tage" },
          { id: "einstellungen", label: "Einstellungen" },
        ].map(t => (
          <TouchableOpacity key={t.id} style={[styles.tab, tab === t.id && styles.tabActive]}
            onPress={() => setTab(t.id)}>
            <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={C.accent} size="large" />
          <Text style={[styles.muted, { marginTop: 12 }]}>Lade Wetterdaten...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={{ fontSize: 32 }}>⚠️</Text>
          <Text style={[styles.muted, { marginTop: 8, textAlign: "center" }]}>{error}</Text>
          <TouchableOpacity onPress={() => fetchWeather(city)} style={styles.retryBtn}>
            <Text style={{ color: C.accent, fontWeight: "600" }}>Erneut versuchen</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>

          {/* ── HEUTE ── */}
          {tab === "heute" && today && (
            <>
              {/* Big score card */}
              <View style={styles.heroCard}>
                <View style={styles.heroTop}>
                  <View>
                    <Text style={styles.heroLabel}>TAGES-SCORE</Text>
                    <Text style={[styles.heroScore, { color: scoreColor(today.score) }]}>
                      {today.score}
                    </Text>
                    <Text style={[styles.heroScoreLabel, { color: scoreColor(today.score) }]}>
                      {scoreLabel(today.score)}
                    </Text>
                  </View>
                  <ScoreRing score={today.score} size={100} />
                </View>
                <Text style={styles.heroTip}>{scoreTip(today.score, city)}</Text>
                <View style={styles.bestTimePill}>
                  <Text style={styles.bestTimeDot}>●</Text>
                  <Text style={styles.bestTimeText}>
                    Beste Zeit: <Text style={{ color: C.accent, fontWeight: "700" }}>
                      {today.bestHour}:00 – {today.bestHour + 2}:00 Uhr
                    </Text>
                  </Text>
                </View>
              </View>

              {/* 4 metrics */}
              <View style={styles.metricsGrid}>
                <MetricCard icon="🌧" label="Regen" value={`${today.rain}%`}
                  sub={today.rain > 50 ? "Wahrscheinlich" : today.rain > 25 ? "Möglich" : "Unwahrscheinlich"}
                  color={today.rain > 50 ? C.red : today.rain > 25 ? C.yellow : C.green} />
                <MetricCard icon="💨" label="Wind" value={`${today.wind} km/h`}
                  sub={windLabel(today.wind)}
                  color={today.wind > 30 ? C.red : today.wind > 20 ? C.yellow : C.green} />
                <MetricCard icon="🌡" label="Temp max." value={`${today.tempMax}°C`}
                  sub={`Tief: ${today.tempMin}°C`} color={C.blue} />
                <MetricCard icon="☀️" label="UV-Index" value={`${today.uv}`}
                  sub={uvLabel(today.uv)}
                  color={today.uv > 7 ? C.red : today.uv > 4 ? C.yellow : C.green} />
              </View>

              {/* Hourly chart */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>STUNDENWEISE ANALYSE</Text>
                <HourlyChart scores={today.hourlyScores} bestH={today.bestHour} />
              </View>

              <View style={{ height: 32 }} />
            </>
          )}

          {/* ── WOCHE ── */}
          {tab === "woche" && data && (
            <>
              {data.days.map((day, i) => (
                <TouchableOpacity key={day.date} activeOpacity={0.8}
                  onPress={() => setExpandedDay(expandedDay === i ? -1 : i)}>
                  <View style={[styles.dayCard, expandedDay === i && styles.dayCardActive]}>
                    <View style={styles.dayRow}>
                      <View style={{ width: 70 }}>
                        <Text style={[styles.dayName, { color: scoreColor(day.score) }]}>{day.dayName}</Text>
                        <Text style={styles.dayDate}>{day.dateLabel}</Text>
                      </View>
                      <Text style={styles.dayTemp}>{day.tempMin}°/{day.tempMax}°</Text>
                      <View style={styles.dayBarWrap}>
                        <View style={[styles.dayBarFill, { width: `${day.score}%`, backgroundColor: scoreColor(day.score) }]} />
                      </View>
                      <View style={[styles.scoreBadge, { borderColor: scoreColor(day.score) + "60", backgroundColor: scoreColor(day.score) + "15" }]}>
                        <Text style={[styles.scoreBadgeText, { color: scoreColor(day.score) }]}>{day.score}</Text>
                      </View>
                    </View>

                    {expandedDay === i && (
                      <View style={styles.dayDetail}>
                        <View style={styles.detailGrid}>
                          <DetailItem icon="🌧" label="Regen" value={`${day.rain}%`} color={day.rain > 50 ? C.red : day.rain > 25 ? C.yellow : C.green} />
                          <DetailItem icon="💨" label="Wind" value={`${day.wind} km/h`} color={day.wind > 30 ? C.red : day.wind > 20 ? C.yellow : C.green} />
                          <DetailItem icon="🌡" label="Temp" value={`${day.tempMax}°C`} color={C.blue} />
                          <DetailItem icon="☀️" label="UV" value={`${day.uv}`} color={day.uv > 7 ? C.red : day.uv > 4 ? C.yellow : C.green} />
                        </View>
                        <View style={styles.bestTimePill}>
                          <Text style={styles.bestTimeDot}>●</Text>
                          <Text style={styles.bestTimeText}>
                            Beste Zeit: <Text style={{ color: C.accent, fontWeight: "700" }}>
                              {day.bestHour}:00 – {day.bestHour + 2}:00 Uhr
                            </Text>  · Score {day.bestScore}/100
                          </Text>
                        </View>
                        <HourlyChart scores={day.hourlyScores} bestH={day.bestHour} compact />
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
              <View style={{ height: 32 }} />
            </>
          )}

          {/* ── EINSTELLUNGEN ── */}
          {tab === "einstellungen" && (
            <>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>STADT WÄHLEN</Text>
                {Object.keys(CITIES).map(c => (
                  <TouchableOpacity key={c} style={styles.cityRow}
                    onPress={() => { setCity(c); AsyncStorage.setItem("veloCity", c); }}>
                    <Text style={[styles.cityName, city === c && { color: C.accent, fontWeight: "700" }]}>
                      {locationCity === c ? "📍 " : ""}{c}
                    </Text>
                    {city === c && <Text style={{ color: C.accent, fontSize: 16 }}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>BENACHRICHTIGUNGEN</Text>
                <View style={styles.notifRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.notifLabel}>Tägliche Erinnerung</Text>
                    <Text style={styles.notifSub}>Jeden Morgen um 07:30 Uhr</Text>
                  </View>
                  <Switch
                    value={notifEnabled}
                    onValueChange={toggleNotif}
                    trackColor={{ false: C.border, true: C.accent + "60" }}
                    thumbColor={notifEnabled ? C.accent : C.muted}
                  />
                </View>
                {notifEnabled && (
                  <Text style={[styles.notifSub, { color: C.accent, marginTop: 8 }]}>
                    ✓ Benachrichtigungen aktiv für {city}
                  </Text>
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>ÜBER DIE APP</Text>
                <Text style={[styles.muted, { lineHeight: 20, fontSize: 13 }]}>
                  VeloWetter berechnet einen Fahrrad-Score (0–100) basierend auf Regenwahrscheinlichkeit, Windgeschwindigkeit, Temperatur und UV-Index.{"\n\n"}
                  Wetterdaten: Open-Meteo API (kostenlos, kein API-Key nötig)
                </Text>
              </View>

              <View style={{ height: 32 }} />
            </>
          )}

        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreRing({ score, size = 100 }) {
  const r = size * 0.42;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score / 100);
  const color = scoreColor(score);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {/* Simple ring using borders */}
      <View style={{
        width: size, height: size, borderRadius: size / 2,
        borderWidth: 8, borderColor: C.surface2,
        position: "absolute",
      }} />
      <View style={{
        width: size * 0.72, height: size * 0.72, borderRadius: size,
        alignItems: "center", justifyContent: "center",
      }}>
        <Text style={{ fontSize: size * 0.28, fontWeight: "800", color }}>{score}</Text>
        <Text style={{ fontSize: size * 0.1, color: C.muted, letterSpacing: 1 }}>/ 100</Text>
      </View>
      {/* Arc indicator via border trick */}
      <View style={{
        position: "absolute", width: size, height: size, borderRadius: size / 2,
        borderWidth: 8, borderColor: "transparent",
        borderTopColor: color, borderRightColor: score > 25 ? color : "transparent",
        borderBottomColor: score > 50 ? color : "transparent",
        borderLeftColor: score > 75 ? color : "transparent",
        transform: [{ rotate: "-45deg" }],
      }} />
    </View>
  );
}

function MetricCard({ icon, label, value, sub, color }) {
  return (
    <View style={styles.metricCard}>
      <Text style={{ fontSize: 22, marginBottom: 6 }}>{icon}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      <Text style={styles.metricSub}>{sub}</Text>
    </View>
  );
}

function DetailItem({ icon, label, value, color }) {
  return (
    <View style={styles.detailItem}>
      <Text style={{ fontSize: 18 }}>{icon}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.detailValue, { color }]}>{value}</Text>
    </View>
  );
}

function HourlyChart({ scores, bestH, compact = false }) {
  const maxH = compact ? 50 : 70;
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", height: maxH + 20, gap: 3 }}>
        {HOURS.map(h => {
          const s = scores[h] ?? 0;
          const isBest = h === bestH;
          const color = scoreColor(s);
          return (
            <View key={h} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: maxH + 20 }}>
              <View style={{
                width: "100%", height: Math.max(3, (s / 100) * maxH),
                backgroundColor: color,
                borderRadius: 3,
                opacity: isBest ? 1 : 0.55,
              }} />
              {!compact && (
                <Text style={[styles.hourLabel, isBest && { color: C.accent, fontWeight: "700" }]}>
                  {h}
                </Text>
              )}
              {compact && h % 3 === 0 && (
                <Text style={styles.hourLabel}>{h}</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  appName: { fontSize: 16, fontWeight: "800", color: C.text, letterSpacing: 2 },
  appSub: { fontSize: 12, color: C.muted, marginTop: 2, letterSpacing: 1 },
  refreshBtn: { padding: 8 },

  tabBar: {
    flexDirection: "row", backgroundColor: C.surface,
    marginHorizontal: 16, marginVertical: 12,
    borderRadius: 12, padding: 4,
  },
  tab: { flex: 1, paddingVertical: 9, alignItems: "center", borderRadius: 9 },
  tabActive: { backgroundColor: C.surface2 },
  tabText: { fontSize: 13, color: C.muted, fontWeight: "500" },
  tabTextActive: { color: C.text, fontWeight: "700" },

  body: { flex: 1, paddingHorizontal: 16 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  muted: { color: C.muted, fontSize: 13 },

  heroCard: {
    backgroundColor: C.surface, borderRadius: 20,
    padding: 24, marginBottom: 14,
    borderWidth: 1, borderColor: C.border,
  },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  heroLabel: { fontSize: 10, letterSpacing: 3, color: C.muted, marginBottom: 4 },
  heroScore: { fontSize: 64, fontWeight: "900", lineHeight: 68 },
  heroScoreLabel: { fontSize: 18, fontWeight: "700", marginTop: 2 },
  heroTip: { color: C.muted, fontSize: 14, lineHeight: 20, marginBottom: 14 },

  bestTimePill: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: C.surface2, borderRadius: 10,
    padding: 12, borderWidth: 1, borderColor: C.border,
  },
  bestTimeDot: { color: C.accent, fontSize: 10 },
  bestTimeText: { color: C.text, fontSize: 13, flex: 1 },

  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 },
  metricCard: {
    flex: 1, minWidth: "45%", backgroundColor: C.surface,
    borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: C.border,
  },
  metricLabel: { fontSize: 10, color: C.muted, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 4 },
  metricValue: { fontSize: 20, fontWeight: "800", marginBottom: 2 },
  metricSub: { fontSize: 11, color: C.muted },

  card: {
    backgroundColor: C.surface, borderRadius: 16,
    padding: 18, marginBottom: 14,
    borderWidth: 1, borderColor: C.border,
  },
  cardTitle: { fontSize: 10, letterSpacing: 3, color: C.muted, marginBottom: 16 },

  hourLabel: { fontSize: 8, color: C.muted, marginTop: 4 },

  dayCard: {
    backgroundColor: C.surface, borderRadius: 14,
    marginBottom: 8, borderWidth: 1, borderColor: C.border,
    overflow: "hidden",
  },
  dayCardActive: { borderColor: C.accent + "60" },
  dayRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  dayName: { fontSize: 15, fontWeight: "700" },
  dayDate: { fontSize: 11, color: C.muted, marginTop: 2 },
  dayTemp: { fontSize: 13, color: C.muted, width: 60, fontWeight: "500" },
  dayBarWrap: { flex: 1, height: 5, backgroundColor: C.surface2, borderRadius: 3, overflow: "hidden" },
  dayBarFill: { height: "100%", borderRadius: 3 },
  scoreBadge: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  scoreBadgeText: { fontSize: 14, fontWeight: "800" },

  dayDetail: { paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 14 },
  detailGrid: { flexDirection: "row", gap: 10, marginBottom: 12 },
  detailItem: { flex: 1, alignItems: "center", backgroundColor: C.surface2, borderRadius: 10, padding: 10 },
  detailValue: { fontSize: 15, fontWeight: "700", marginTop: 2 },

  cityRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  cityName: { fontSize: 15, color: C.text },

  notifRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  notifLabel: { fontSize: 15, color: C.text, fontWeight: "500" },
  notifSub: { fontSize: 12, color: C.muted, marginTop: 3 },

  retryBtn: {
    marginTop: 20, paddingHorizontal: 24, paddingVertical: 12,
    borderRadius: 10, borderWidth: 1, borderColor: C.accent,
  },
});