import { useRef } from "react";
import { X } from "lucide-react";
import type { WorldDefinition, WorldId } from "../worlds/types";
import { useDialogFocus } from "./useDialogFocus";

const NOTES: Record<WorldId, string> = {
  modern: "Pass the daylight armillary and walk up to the glass. Watch the cobalt sculpture turn, then follow a ripple as it breaks up the pavilion’s reflection.",
  heritage: "Pass the green chairs on the left. Look for a pen and spectacles under the reading lamp. From the hearth, look up past the bookcases for rain on the high windows.",
  gothic: "Follow the runner to the open atlas beneath the rose window. Look for the chain on its cover. Turn back toward the iron gates to see the moon and the abbey through the two tall windows.",
  renaissance: "Circle the fountain and watch where the water lands. Follow the arcade to the garden and look for butterflies among the flowers beneath the vines.",
  deco: "The four clock faces show your local time. Circle the tower to see the brass register turn behind them, then step past the emerald chairs for a cup of coffee under the reading lamps.",
  foundry: "Follow the copper floor lines to the relay chambers. Turn toward the tall side windows and watch the rails brighten as a load of hot steel passes below the steam vents.",
  lunar: "Walk around the research table to the Earthwatch window. Follow the tire marks to find the survey rover, then look up from the tracking dish to Earth above the ridge.",
  arkship: "Follow the starboard windows as the ship arrives from Sol. Watch for a courier overtaking the gallery and a ringed giant slipping astern. The passenger display charts the approach to Epsilon Eridani.",
  alexandria: "Inspect the Antikythera Mechanism on the mosaic, then walk between the writing tables to the harbor. Watch the boat tied at the quay rock as sails cross the bay and gulls turn above the palms."
};

export default function RoomNotes({ world, motionPaused, onMotionChange, onClose }: {
  world: WorldDefinition;
  motionPaused: boolean;
  onMotionChange: (paused: boolean) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useDialogFocus(ref, '[title="Display settings"]');
  return <div className="room-notes-layer">
    <section ref={ref} className="room-notes" role="dialog" aria-modal="true" aria-labelledby="room-notes-title" tabIndex={-1}>
      <button className="icon-button compact" type="button" title="Close room notes" onClick={onClose}><X size={18} /></button>
      <span>{world.label}</span>
      <h1 id="room-notes-title">{world.landmark}</h1>
      <p>{NOTES[world.id]}</p>
      <div>
        <button type="button" aria-pressed={motionPaused} onClick={() => onMotionChange(!motionPaused)}>{motionPaused ? "Resume room motion" : "Pause to study the details"}</button>
        <button type="button" onClick={onClose}>Return to the room</button>
      </div>
    </section>
  </div>;
}
