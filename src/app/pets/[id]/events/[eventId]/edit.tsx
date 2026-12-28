import { queryClient } from "@/app/_layout";
import { parseAmount } from "@/components/expenses/money";
import type { EventFormValues } from "@/components/health-timeline/EventForm";
import {
  buildExtra,
  EventForm,
  eventFormSchema,
} from "@/components/health-timeline/EventForm";
import { QueryBoundary } from "@/components/ui/QueryBoundary";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { useForm } from "@/hooks/useForm";
import { useMutation } from "@/hooks/useMutation";
import { petEventsApi } from "@/services/pet-events.api";
import type { PetEvent } from "@/types/pet-event.types";
import { PetEventStatus } from "@/types/pet-event.types";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";

export default function EditEventScreen() {
  const { id: petId, eventId } = useLocalSearchParams<{
    id: string;
    eventId: string;
  }>();

  const query = useQuery({
    queryKey: ["pet-events", petId, eventId],
    queryFn: () => petEventsApi.get(petId, eventId).then((r) => r.data),
    enabled: !!petId && !!eventId,
  });

  return (
    <Screen>
      <QueryBoundary query={query}>
        {(event) => <EditForm petId={petId} event={event} />}
      </QueryBoundary>
    </Screen>
  );
}

function EditForm({ petId, event }: { petId: string; event: PetEvent }) {
  const { t } = useTranslation();
  const router = useRouter();

  const isScheduled = event.status === PetEventStatus.SCHEDULED;

  const form = useForm<EventFormValues>({
    schema: eventFormSchema,
    defaultValues: {
      mode: isScheduled ? "future" : "past",
      type: event.type,
      title: event.title,
      description: event.description ?? null,
      cost: event.cost !== null ? String(event.cost) : "",
      occurredAt: event.occurredAt ? new Date(event.occurredAt) : undefined,
      scheduledFor: event.scheduledFor
        ? new Date(event.scheduledFor)
        : undefined,
      mediaAssetIds: event.mediaAssetIds,
      createReminder: event.createReminder,
      includeInBooklet: event.includeInBooklet,
      vaccineName:
        typeof event.extra?.["vaccineName"] === "string"
          ? (event.extra["vaccineName"] as string)
          : "",
      reason:
        typeof event.extra?.["reason"] === "string"
          ? (event.extra["reason"] as string)
          : "",
      productName:
        typeof event.extra?.["productName"] === "string"
          ? (event.extra["productName"] as string)
          : "",
      treatmentType:
        event.extra?.["treatmentType"] === "INTERNAL" ||
        event.extra?.["treatmentType"] === "EXTERNAL" ||
        event.extra?.["treatmentType"] === "BOTH"
          ? (event.extra["treatmentType"] as "INTERNAL" | "EXTERNAL" | "BOTH")
          : undefined,
      medicineName:
        typeof event.extra?.["medicineName"] === "string"
          ? (event.extra["medicineName"] as string)
          : "",
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (values: EventFormValues) =>
      petEventsApi.update(petId, event.id, {
        title: values.title,
        description: values.description ?? undefined,
        cost: values.cost ? parseAmount(values.cost) : undefined,
        mediaAssetIds: values.mediaAssetIds ?? [],
        occurredAt:
          values.mode === "past" && values.occurredAt
            ? values.occurredAt.toISOString()
            : undefined,
        scheduledFor:
          values.mode === "future" && values.scheduledFor
            ? values.scheduledFor.toISOString()
            : undefined,
        // Explicitly forward the user's choice. The form initialises this
        // from `event.createReminder` (boolean) so there's no ambiguity;
        // defaulting to `true` here would silently re-enable a reminder
        // that the user had previously turned off.
        createReminder:
          values.mode === "future" ? (values.createReminder ?? false) : false,
        includeInBooklet: values.includeInBooklet ?? false,
        // `?? {}`: the update DTO treats a MISSING extra as "keep stored
        // value", so clearing the optional parasite/medication fields must
        // send an explicit empty object to actually wipe them server-side.
        extra: buildExtra(values) ?? {},
      }),
    showSuccessToast: true,
    successMessage: t("eventForm.saveEdit"),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["pet-events", petId] });
      router.back();
    },
  });

  return (
    <>
      <ScreenHeader title={t("eventForm.editTitle")} />
      <EventForm
        form={form}
        isSubmitting={isPending}
        submitLabel={t("eventForm.saveEdit")}
        onSubmit={(v) => mutate(v)}
        disableTypeChange
      />
    </>
  );
}
