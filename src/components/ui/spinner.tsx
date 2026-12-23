import { cn } from "cn";
import { useEffect, useState } from "react";

import { Loader2Icon, type IconProps } from "#/components/icons";
import { m } from "#/paraglide/messages.js";

/** A wait shorter than this shows nothing: a spinner that only blinks is noise. */
const SPINNER_DELAY_MS = 300;

/**
 * Shows once the wait has lasted `SPINNER_DELAY_MS` (a save in the local database is
 * done long before; a call to Chaptarr is not). Until then it shows `idle`: the icon it
 * takes the place of, so the button doesn't lose it for an instant.
 */
function Spinner({ className, idle = null, ...props }: IconProps & { idle?: React.ReactNode }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!shown) return idle;
  return (
    <Loader2Icon
      data-slot="spinner"
      role="status"
      aria-label={m.loading()}
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };
