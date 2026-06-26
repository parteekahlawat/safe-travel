"use client";
import { useState } from "react";

const REPORT_ITEMS = [
  { label: "CP", color: "#dc2626", desc: "Checkpoint" },
  { label: "P", color: "#ea580c", desc: "Patrol" },
  { label: "ST", color: "#ca8a04", desc: "Speed Trap" },
  { label: "DK", color: "#be123c", desc: "Drunk Driving" },
  { label: "CV", color: "#9f1239", desc: "Camera Van" },
];

const POI_ITEMS = [
  { label: "SC", color: "#d97706", desc: "Speed Camera" },
  { label: "RL", color: "#c2410c", desc: "Red Light Camera" },
  { label: "AN", color: "#b45309", desc: "ANPR Camera" },
  { label: "CC", color: "#64748b", desc: "CCTV" },
  { label: "HP", color: "#ea580c", desc: "Hotspot" },
];

export default function Legend({
  showCameras,
  showHotspots,
  onToggleCameras,
  onToggleHotspots,
  reportCount,
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="absolute bottom-24 left-4 z-[500]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="bg-white shadow-lg rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
      >
        {expanded ? "Hide Legend" : "Legend"}
        {reportCount > 0 && (
          <span className="ml-1.5 bg-red-500 text-white rounded-full px-1.5 py-0.5 text-[10px]">
            {reportCount}
          </span>
        )}
      </button>

      {expanded && (
        <div className="mt-2 bg-white shadow-lg rounded-lg p-3 min-w-[200px] max-h-[60vh] overflow-y-auto">
          <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
            Reports
          </div>
          <div className="space-y-1.5 mb-3">
            {REPORT_ITEMS.map((item) => (
              <div key={item.desc} className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-white text-[9px] font-extrabold"
                  style={{ background: item.color }}
                >
                  {item.label}
                </div>
                <span className="text-xs text-gray-600">{item.desc}</span>
              </div>
            ))}
          </div>

          <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
            Cameras & Hotspots
          </div>
          <div className="space-y-1.5 mb-3">
            {POI_ITEMS.map((item) => (
              <div key={item.desc} className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-white text-[9px] font-extrabold"
                  style={{ background: item.color }}
                >
                  {item.label}
                </div>
                <span className="text-xs text-gray-600">{item.desc}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-2 space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showCameras}
                onChange={onToggleCameras}
                className="rounded text-red-600"
              />
              <span className="text-xs text-gray-600">Show Cameras</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showHotspots}
                onChange={onToggleHotspots}
                className="rounded text-red-600"
              />
              <span className="text-xs text-gray-600">Show Hotspots</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
