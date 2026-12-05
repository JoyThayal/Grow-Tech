"use client";

export interface ActiveVisitorItem {
  id: string;
  site_name: string;
  page_path: string;
  device_type: string;
  city: string;
  country: string;
}

interface LiveActiveFeedProps {
  activeCount: number;
  activeUsers: ActiveVisitorItem[];
  siteLabels: Record<string, string>;
}

export default function LiveActiveFeed({
  activeCount,
  activeUsers,
  siteLabels,
}: LiveActiveFeedProps) {
  return (
    <div className="bg-white border border-neutral-200 p-5 rounded-lg flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-800 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live Active Feed</span>
          </h2>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
            {activeCount} Online
          </span>
        </div>

        {activeUsers.length === 0 ? (
          <div className="py-12 text-center space-y-1.5">
            <p className="text-xs font-medium text-neutral-500">
              No active visitors in the last 5 mins
            </p>
            <p className="text-[11px] text-neutral-400">
              Anyone browsing your 4 sites will appear here live.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeUsers.map((user) => (
              <div
                key={user.id}
                className="p-2.5 rounded-md bg-neutral-50 border border-neutral-200/80 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-neutral-900">
                    {siteLabels[user.site_name] || user.site_name}
                  </span>
                  <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                    {user.device_type}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-neutral-500">
                  <span className="font-mono truncate max-w-37.5">
                    {user.page_path}
                  </span>
                  <span>
                    {user.city}, {user.country}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-[11px] text-neutral-400 pt-3 border-t border-neutral-100 mt-4">
        Updates automatically every 15 seconds without page reload.
      </p>
    </div>
  );
}
