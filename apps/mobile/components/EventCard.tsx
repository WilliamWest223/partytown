import { StyleSheet, Text, View } from "react-native";

import type { Tables } from "../../../supabase/types";

type EventRow = Tables<"events">;

function formatEventWhen(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function EventCard({ event }: { event: EventRow }) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={2}>
            {event.title}
          </Text>
          <Text style={styles.when}>{formatEventWhen(event.event_date)}</Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>Event</Text>
        </View>
      </View>
      {event.location ? (
        <Text style={styles.location}>
          <Text style={styles.locationLabel}>Where: </Text>
          {event.location}
        </Text>
      ) : null}
      {event.description ? (
        <Text style={styles.description} numberOfLines={4}>
          {event.description}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 18,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(24,24,27,0.12)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    color: "#18181b",
    letterSpacing: -0.2,
  },
  when: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "500",
    color: "#7c3aed",
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#f4f4f5",
  },
  pillText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#52525b",
  },
  location: {
    marginTop: 12,
    fontSize: 14,
    color: "#52525b",
    lineHeight: 20,
  },
  locationLabel: {
    fontWeight: "600",
    color: "#27272a",
  },
  description: {
    marginTop: 8,
    fontSize: 14,
    color: "#52525b",
    lineHeight: 20,
  },
});
