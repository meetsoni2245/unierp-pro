import React from "react";
import { Search, SlidersHorizontal, UserCheck, Key, ShieldAlert, BookOpen, Clock } from "lucide-react";

interface AuditFiltersProps {
  search: string;
  setSearch: (s: string) => void;
  actionFilter: string;
  setActionFilter: (a: string) => void;
  roleFilter: string;
  setRoleFilter: (r: string) => void;
  entityFilter: string;
  setEntityFilter: (e: string) => void;
  actionsList: string[];
  entitiesList: string[];
  onClearFilters: () => void;
}

export const AuditFilters: React.FC<AuditFiltersProps> = ({
  search,
  setSearch,
  actionFilter,
  setActionFilter,
  roleFilter,
  setRoleFilter,
  entityFilter,
  setEntityFilter,
  actionsList,
  entitiesList,
  onClearFilters
}) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Search Bar */}
        <div className="relative md:col-span-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by operator or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border border-black/[0.06] dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
          />
        </div>

        {/* Action Type Filter */}
        <div className="relative">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-black/[0.06] dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono font-bold appearance-none bg-no-repeat bg-[right_12px_center]"
            style={{ backgroundImage: `url("data:image/svg+xml;utf8,<svg fill='gray' height='24' viewBox='0 0 24 24' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M7 10l5 5 5-5z'/><path d='M0 0h24v24H0z' fill='none'/></svg>")`, backgroundSize: "18px" }}
          >
            <option value="ALL">🔍 All Operations</option>
            {actionsList.map((act) => (
              <option key={act} value={act}>
                ⚙️ {act.replace(/_/g, " ").toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        {/* User Role Filter */}
        <div className="relative">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-black/[0.06] dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans font-semibold appearance-none bg-no-repeat bg-[right_12px_center]"
            style={{ backgroundImage: `url("data:image/svg+xml;utf8,<svg fill='gray' height='24' viewBox='0 0 24 24' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M7 10l5 5 5-5z'/><path d='M0 0h24v24H0z' fill='none'/></svg>")`, backgroundSize: "18px" }}
          >
            <option value="ALL">👤 All Operator Roles</option>
            <option value="admin">Admin</option>
            <option value="faculty">Faculty</option>
            <option value="student">Student</option>
          </select>
        </div>

        {/* Entity Category Filter */}
        <div className="relative">
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-black/[0.06] dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans font-semibold appearance-none bg-no-repeat bg-[right_12px_center]"
            style={{ backgroundImage: `url("data:image/svg+xml;utf8,<svg fill='gray' height='24' viewBox='0 0 24 24' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M7 10l5 5 5-5z'/><path d='M0 0h24v24H0z' fill='none'/></svg>")`, backgroundSize: "18px" }}
          >
            <option value="ALL">📦 All Entities</option>
            {entitiesList.map((ent) => (
              <option key={ent} value={ent}>
                🗂️ {ent.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filter Stats & Reset Option */}
      {(search || actionFilter !== "ALL" || roleFilter !== "ALL" || entityFilter !== "ALL") && (
        <div className="flex items-center justify-between py-1 px-1.5 text-xs text-gray-500 dark:text-gray-400">
          <p className="font-mono">
            Active Filter Markers: {actionFilter !== "ALL" ? `[operation:${actionFilter}]` : ""} {roleFilter !== "ALL" ? `[role:${roleFilter}]` : ""} {entityFilter !== "ALL" ? `[entity:${entityFilter}]` : ""} {search ? `[search: "${search}"]` : ""}
          </p>
          <button
            onClick={onClearFilters}
            type="button"
            className="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 font-bold font-mono transition-colors text-[10px] uppercase cursor-pointer"
          >
            Clear Active Tokens
          </button>
        </div>
      )}
    </div>
  );
};
