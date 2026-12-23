import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRightIcon } from "#/components/icons";

import { MediaPoster } from "#/components/media/media-poster";
import { LoadError } from "#/components/load-error";
import { MediaRow, MediaRowItem, rowLinkClass } from "#/components/media/media-row";
import { RequestCard } from "#/components/requests/request-card";
import { FilteredRow, GenreRow, TrendingRow, UpcomingRow } from "#/components/media/trending-row";
import {
  GenreRowSkeleton,
  MediaRowSkeleton,
  PosterRowSkeleton,
  RequestRowSkeleton,
} from "#/components/media/media-skeleton";
import { discoverLayoutQuery } from "#/lib/queries/media";
import { discoverRequestsQuery } from "#/lib/queries/requests";
import { m } from "#/paraglide/messages.js";

/** Discover (Seerr-like): what's popular, the latest requests, what just arrived. */
export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: `${m.nav_discover()} · ${m.app_name()}` }] }),
  component: DiscoverPage,
});

function DiscoverPage() {
  const requests = useQuery(discoverRequestsQuery());
  const layout = useQuery(discoverLayoutQuery());
  return (
    <div className="flex flex-col gap-10">
      <h1 className="sr-only">{m.nav_discover()}</h1>

      {/* The rows come from the saved layout: until it answers, their shape; if it
          doesn't, why and a way to ask again (never an empty page). */}
      {layout.isPending ? (
        <>
          <MediaRowSkeleton>
            <PosterRowSkeleton type="audiobook" />
          </MediaRowSkeleton>
          <MediaRowSkeleton>
            <GenreRowSkeleton />
          </MediaRowSkeleton>
          <MediaRowSkeleton>
            <PosterRowSkeleton type="ebook" />
          </MediaRowSkeleton>
        </>
      ) : null}
      {layout.isError ? (
        <LoadError
          error={layout.error}
          onRetry={() => void layout.refetch()}
          isRetrying={layout.isFetching}
        />
      ) : null}

      {layout.data
        ?.filter((row) => row.enabled)
        .map((row) => {
          switch (row.kind) {
            case "recently_added":
              return requests.data && requests.data.recentlyAdded.length > 0 ? (
                <MediaRow key={row.id} title={m.discover_recently_added()}>
                  {requests.data.recentlyAdded.map((item) => (
                    <MediaRowItem key={`${item.type}:${item.externalId}`}>
                      <MediaPoster type={item.type} item={item} availability="available" />
                    </MediaRowItem>
                  ))}
                </MediaRow>
              ) : null;
            case "recent_requests":
              return (
                <MediaRow
                  key={row.id}
                  title={m.discover_recent_requests()}
                  action={
                    <Link to="/requests" className={rowLinkClass}>
                      {m.discover_see_all()}
                      <ArrowRightIcon className="size-4" aria-hidden />
                    </Link>
                  }
                >
                  {requests.isPending ? <RequestRowSkeleton /> : null}
                  {requests.data?.recentRequests.length === 0 ? (
                    <li className="text-sm text-muted-foreground">{m.discover_empty_requests()}</li>
                  ) : null}
                  {requests.data?.recentRequests.map((request) => (
                    <MediaRowItem key={request.id} wide>
                      <RequestCard request={request} />
                    </MediaRowItem>
                  ))}
                </MediaRow>
              );
            case "trending":
              return row.type ? <TrendingRow key={row.id} type={row.type} /> : null;
            case "genres":
              return row.type ? <GenreRow key={row.id} type={row.type} /> : null;
            case "upcoming":
              return <UpcomingRow key={row.id} />;
            case "filtered":
              return <FilteredRow key={row.id} row={row} />;
            default:
              return null;
          }
        })}
    </div>
  );
}
