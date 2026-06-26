"use client";
import { useState } from "react";

const REPORT_TYPES = [
  { value: "checkpoint", label: "Checkpoint", icon: "🚧" },
  { value: "patrol", label: "Patrol Car", icon: "🚔" },
  { value: "speed_trap", label: "Speed Trap", icon: "📷" },
  { value: "drunk_driving", label: "Drunk Driving Check", icon: "🍺" },
  { value: "camera_van", label: "Camera Van", icon: "🚐" },
];

export default function ReportModal({
  position,
  locationMode,
  onSubmit,
  onClose,
  onPickLocation,
  onSwitchToLive,
}) {
  const [type, setType] = useState("checkpoint");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        lat: position.lat,
        lng: position.lng,
        type,
        description,
      });
      onClose();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-[1000]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-gray-900">Report Police</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Location Mode Toggle */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location
            </label>
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={onSwitchToLive}
                className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-medium border transition ${
                  locationMode === "live"
                    ? "border-red-500 bg-red-50 text-red-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                📍 My Location
              </button>
              <button
                type="button"
                onClick={onPickLocation}
                className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-medium border transition ${
                  locationMode === "pin"
                    ? "border-red-500 bg-red-50 text-red-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                📌 Pick on Map
              </button>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="text-xs text-gray-500">
                {locationMode === "live"
                  ? "Using your current location"
                  : "Using pin location from map"}
              </div>
              <div className="text-sm font-mono text-gray-700 mt-0.5">
                {position.lat.toFixed(5)}, {position.lng.toFixed(5)}
              </div>
            </div>
          </div>

          {/* Report Type */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {REPORT_TYPES.map((rt) => (
                <button
                  key={rt.value}
                  type="button"
                  onClick={() => setType(rt.value)}
                  className={`p-3 rounded-lg border text-sm text-left transition ${
                    type === rt.value
                      ? "border-red-500 bg-red-50 text-red-700"
                      : "border-gray-200 hover:border-gray-300 text-gray-700"
                  }`}
                >
                  <span className="mr-1">{rt.icon}</span> {rt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 2 officers near the signal, checking documents"
              className="w-full p-2 border border-gray-200 rounded-lg text-sm resize-none text-gray-900"
              rows={2}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:opacity-50 transition"
          >
            {submitting ? "Reporting..." : "Report Police Here"}
          </button>
        </form>
      </div>
    </div>
  );
}
