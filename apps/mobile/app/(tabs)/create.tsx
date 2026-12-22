import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Redirect } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAuth } from "../../lib/AuthContext";
import { supabase } from "../../lib/supabase";
import { validateCreateEventFields } from "../../../../supabase/createEventValidation";
import { canCreateEvents } from "../../../../supabase/roles";
import type { TablesInsert } from "../../../../supabase/types";

export default function CreateEventScreen() {
  const { user, role, loading: authLoading } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState(() => new Date());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (authLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  if (!user || !canCreateEvents(role)) {
    return <Redirect href="/" />;
  }

  const onDateChange = (_e: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") {
      setPickerOpen(false);
    }
    if (selected) {
      setEventDate(selected);
    }
  };

  const submit = async () => {
    setError(null);
    const parsed = validateCreateEventFields({
      title,
      description,
      location,
      eventDateRaw: eventDate.toISOString(),
    });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    setSubmitting(true);
    // Events belong to an organization; RLS only allows owners of a verified one.
    const { data: org } = await supabase
      .from("organizations")
      .select("id")
      .eq("owner_id", user.id)
      .eq("is_verified", true)
      .maybeSingle();
    if (!org) {
      setSubmitting(false);
      setError("Only verified venue owners can create events.");
      return;
    }
    const row: TablesInsert<"events"> = {
      org_id: org.id,
      title: parsed.value.title,
      description: parsed.value.description,
      location: parsed.value.location,
      starts_at: parsed.value.eventDateIso,
      status: "published",
    };

    const { error: insertError } = await supabase.from("events").insert(row);
    setSubmitting(false);

    if (insertError) {
      setError("Could not create the event. Please try again.");
      return;
    }
    setDone(true);
    setTitle("");
    setDescription("");
    setLocation("");
    setEventDate(new Date());
  };

  if (done) {
    return (
      <View style={styles.centered}>
        <Text style={styles.successTitle}>Event published</Text>
        <Text style={styles.successBody}>
          It will appear on the feed for everyone.
        </Text>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => setDone(false)}
          accessibilityRole="button"
        >
          <Text style={styles.primaryBtnText}>Create another</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.formScroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.screenTitle}>New event</Text>
        <Text style={styles.screenSubtitle}>
          Publish a listing for your venue. Students will see it on the feed.
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Friday night social"
            placeholderTextColor="#a1a1aa"
            editable={!submitting}
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Date &amp; time</Text>
          <Pressable
            onPress={() => setPickerOpen(true)}
            style={styles.dateButton}
            disabled={submitting}
            accessibilityRole="button"
          >
            <Text style={styles.dateButtonText}>
              {eventDate.toLocaleString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </Text>
          </Pressable>
          {pickerOpen ? (
            <DateTimePicker
              value={eventDate}
              mode="datetime"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={onDateChange}
            />
          ) : null}
          {Platform.OS === "ios" && pickerOpen ? (
            <Pressable
              onPress={() => setPickerOpen(false)}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>Done</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Location</Text>
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Venue name or address"
            placeholderTextColor="#a1a1aa"
            editable={!submitting}
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="What to expect, dress code, cover, etc."
            placeholderTextColor="#a1a1aa"
            editable={!submitting}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[styles.input, styles.textArea]}
          />
        </View>

        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        <Pressable
          onPress={() => void submit()}
          disabled={submitting}
          style={[styles.primaryBtn, submitting && styles.primaryBtnDisabled]}
          accessibilityRole="button"
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Publish event</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#fafafa" },
  formScroll: {
    padding: 20,
    paddingBottom: 40,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#18181b",
    letterSpacing: -0.3,
  },
  screenSubtitle: {
    marginTop: 6,
    marginBottom: 20,
    fontSize: 14,
    lineHeight: 20,
    color: "#71717a",
  },
  field: { marginBottom: 16 },
  label: {
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "600",
    color: "#27272a",
  },
  input: {
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: "#18181b",
    backgroundColor: "#fff",
  },
  textArea: { minHeight: 100, paddingTop: 12 },
  dateButton: {
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 14,
    backgroundColor: "#fff",
  },
  dateButtonText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#18181b",
  },
  secondaryBtn: {
    marginTop: 8,
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#7c3aed",
  },
  error: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    color: "#991b1b",
    fontSize: 14,
  },
  primaryBtn: {
    marginTop: 8,
    borderRadius: 999,
    backgroundColor: "#7c3aed",
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: { opacity: 0.65 },
  primaryBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#fafafa",
  },
  successTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },
  successBody: {
    marginTop: 8,
    fontSize: 14,
    color: "#71717a",
    textAlign: "center",
  },
});
