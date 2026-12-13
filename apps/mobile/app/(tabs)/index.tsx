import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { EventCard } from "../../components/EventCard";
import { useAuth } from "../../lib/AuthContext";
import { supabase } from "../../lib/supabase";
import { canCreateEvents } from "../../../../supabase/roles";
import type { Tables } from "../../../../supabase/types";

type EventRow = Tables<"events">;

export default function EventsFeedScreen() {
  const { role } = useAuth();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    const { data, error: qError } = await supabase
      .from("events")
      .select("*")
      .eq("status", "published")
      .order("starts_at", { ascending: true });

    if (qError) {
      setError(
        "Something went wrong loading the feed. Pull to refresh and try again.",
      );
      setEvents([]);
      return;
    }
    setError(null);
    setEvents(data ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      await loadEvents();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadEvents]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadEvents();
    setRefreshing(false);
  }, [loadEvents]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#7c3aed" />
        <Text style={styles.hint}>Loading events…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Could not load events</Text>
        <Text style={styles.errorBody}>{error}</Text>
      </View>
    );
  }

  if (events.length === 0) {
    return (
      <ScrollView
        contentContainerStyle={styles.emptyScroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No events yet</Text>
          <Text style={styles.emptyBody}>
            When venues publish parties and gatherings, they will show up here
            in order by date.
          </Text>
          {canCreateEvents(role) ? (
            <Text style={styles.emptyHint}>
              Use the Create tab to publish your first event.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  return (
    <FlatList
      data={events}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.heading}>Campus feed</Text>
          <Text style={styles.subheading}>Upcoming events, soonest first.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.cardWrap}>
          <EventCard event={item} />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 8,
    backgroundColor: "#fafafa",
  },
  header: {
    marginBottom: 16,
    marginTop: 8,
  },
  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: "#18181b",
    letterSpacing: -0.3,
  },
  subheading: {
    marginTop: 4,
    fontSize: 14,
    color: "#71717a",
  },
  cardWrap: {
    marginBottom: 12,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#fafafa",
  },
  hint: {
    marginTop: 12,
    fontSize: 14,
    color: "#71717a",
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#991b1b",
    textAlign: "center",
  },
  errorBody: {
    marginTop: 8,
    fontSize: 14,
    color: "#b91c1c",
    textAlign: "center",
  },
  emptyScroll: {
    flexGrow: 1,
    backgroundColor: "#fafafa",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#d4d4d8",
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.7)",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },
  emptyBody: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 20,
    color: "#71717a",
    textAlign: "center",
  },
  emptyHint: {
    marginTop: 14,
    fontSize: 13,
    fontWeight: "600",
    color: "#7c3aed",
    textAlign: "center",
  },
});
