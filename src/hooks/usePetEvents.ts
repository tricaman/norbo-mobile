import { queryClient } from "@/app/_layout";
import { useMutation } from "@/hooks/useMutation";
import { petEventsApi } from "@/services/pet-events.api";
import { onCareTaskCompleted } from "@/services/store-review";
import { useTranslation } from "react-i18next";

/**
 * Completes a scheduled health event from the app. Every "done" in the UI
 * goes through here, so the cache refresh and the review moment cannot drift
 * apart per screen.
 *
 * The `["pet-events", petId]` prefix covers the pet's timeline and the event
 * detail in one go.
 *
 * @param petId - the pet the event belongs to
 * @param onSuccess - runs after the shared side effects, e.g. a detail screen going back
 */
export function useCompletePetEvent(
  petId: string,
  { onSuccess }: { onSuccess?: () => void } = {},
) {
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (eventId: string) => petEventsApi.complete(petId, eventId),
    showSuccessToast: true,
    successMessage: t("petDetail.timeline.completeSuccess"),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["pet-events", petId] });
      onCareTaskCompleted();
      onSuccess?.();
    },
  });
}
