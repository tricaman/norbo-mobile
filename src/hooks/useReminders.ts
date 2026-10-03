import { queryClient } from "@/app/_layout";
import { useMutation } from "@/hooks/useMutation";
import { remindersApi } from "@/services/reminders.api";
import { onCareTaskCompleted } from "@/services/store-review";
import { useTranslation } from "react-i18next";

/**
 * Completes a reminder from the app. Every "done" in the UI goes through here,
 * so the cache refresh and the review moment cannot drift apart per screen.
 * The "done" action of a reminder push calls `remindersApi.complete` directly,
 * outside React, and stays out on purpose (see `onCareTaskCompleted`).
 *
 * The bare `["reminders"]` prefix covers the home section, `/reminders`, the
 * reminder detail and the pet-detail "next reminder" tile in one go.
 *
 * @param showSuccessToast - confirm with the "done" toast (the home row does not)
 * @param onSuccess - runs after the shared side effects, e.g. a detail screen going back
 */
export function useCompleteReminder({
  showSuccessToast = false,
  onSuccess,
}: {
  showSuccessToast?: boolean;
  onSuccess?: () => void;
} = {}) {
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (id: string) => remindersApi.complete(id),
    showSuccessToast,
    successMessage: t("reminders.toast.done"),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reminders"] });
      onCareTaskCompleted();
      onSuccess?.();
    },
  });
}
