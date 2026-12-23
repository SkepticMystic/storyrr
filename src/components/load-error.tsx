import { CircleAlertIcon } from "#/components/icons";

import { Alert, AlertAction, AlertDescription } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { loadErrorMessage } from "#/lib/load-errors";
import { m } from "#/paraglide/messages.js";

/** A part of a page that failed to load: why, and a way to ask again. */
export function LoadError({
  error,
  onRetry,
  isRetrying = false,
}: {
  error: unknown;
  onRetry: () => void;
  isRetrying?: boolean;
}) {
  return (
    <Alert variant="destructive" role="alert">
      <CircleAlertIcon />
      <AlertDescription>{loadErrorMessage(error)}</AlertDescription>
      <AlertAction>
        <Button variant="outline" size="xs" isDisabled={isRetrying} onPress={onRetry}>
          {m.action_retry()}
        </Button>
      </AlertAction>
    </Alert>
  );
}
