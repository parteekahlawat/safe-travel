"use client";
import { getStepIcon } from "@/lib/routing";

function formatDistance(meters) {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

function formatDuration(seconds) {
  const mins = Math.round(seconds / 60);
  if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  return `${mins} min`;
}

export default function DirectionsPanel({
  route,
  normalRoute,
  safeRoute,
  onSelectRoute,
  onClose,
  onStepClick,
}) {
  if (!route) return null;

  return (
    <div className="absolute top-4 left-4 right-14 sm:left-4 sm:right-auto sm:w-96 z-[500] max-h-[85vh] flex flex-col">
      <div className="bg-white rounded-xl shadow-lg overflow-hidden flex flex-col max-h-full">
        {/* Header with route summary */}
        <div className="p-3 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-gray-900 text-sm">Directions</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-lg leading-none px-1"
            >
              &times;
            </button>
          </div>

          {/* Route summary */}
          <div className="flex items-center gap-3 mb-2">
            <div className="text-2xl font-bold text-gray-900">
              {formatDuration(route.duration)}
            </div>
            <div className="text-sm text-gray-500">
              {formatDistance(route.distance)}
            </div>
          </div>

          {/* Route toggle */}
          {normalRoute && safeRoute && (
            <div className="flex gap-2">
              <button
                onClick={() => onSelectRoute("normal")}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border transition ${
                  route === normalRoute
                    ? "border-gray-400 bg-gray-100 text-gray-800"
                    : "border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                Normal &middot; {formatDuration(normalRoute.duration)}
              </button>
              <button
                onClick={() => onSelectRoute("safe")}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border transition ${
                  route === safeRoute
                    ? "border-green-500 bg-green-50 text-green-700"
                    : "border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                Safe &middot; {formatDuration(safeRoute.duration)}
              </button>
            </div>
          )}
        </div>

        {/* Step-by-step directions */}
        <div className="overflow-y-auto flex-1">
          {route.steps && route.steps.map((step, i) => (
            <button
              key={i}
              onClick={() => onStepClick && onStepClick(step)}
              className="w-full text-left px-3 py-2.5 border-b border-gray-50 hover:bg-gray-50 flex items-start gap-3 transition"
            >
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-base mt-0.5">
                {getStepIcon(step.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-800 leading-snug">
                  {step.instruction}
                </div>
                <div className="text-xs text-gray-400 mt-0.5">
                  {formatDistance(step.distance)}
                  {step.duration > 0 && ` · ${formatDuration(step.duration)}`}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
