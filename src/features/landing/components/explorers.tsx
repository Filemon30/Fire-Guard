"use client";
import Image from "next/image";
import { useState } from "react";
import { Layers3, MapPin, Radio } from "lucide-react";

const floors = [
  ["Reception", "Service room"],
  ["East office", "Meeting room"],
  ["West office", "Plant room"],
];
export function LocationExplorer() {
  const [floor, setFloor] = useState(1),
    [sensor, setSensor] = useState(0);
  const level = String(floor + 1).padStart(2, "0");
  const id = (sensor ? "HD-" : "SD-") + level + (sensor ? "-B" : "-A");
  const emergency = floor === 1 && sensor === 0;
  return (
    <div className="locator">
      <div className="locator-visual">
        <div className="instrument-head">
          <span>
            <Layers3 size={14} /> Registered floor plan
          </span>
          <small>Illustrative</small>
        </div>
        <div className="floor-stage">
          <div className="floor-exterior">
            <Image
              src="/images/establishment.webp"
              width={230}
              height={153}
              sizes="120px"
              alt="Three-floor sample establishment"
            />
            <div aria-label="Select a floor" className="floor-buttons">
              {[2, 1, 0].map((f) => (
                <button
                  key={f}
                  aria-pressed={floor === f}
                  onClick={() => {
                    setFloor(f);
                    setSensor(0);
                  }}
                >
                  Level 0{f + 1}
                </button>
              ))}
            </div>
          </div>
          <div className="floor-plan">
            <svg
              viewBox="0 0 280 180"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M9 9H272V171H9ZM9 85H75M95 85H155M175 85H272M121 9V55M121 70V85M200 9V45M200 60V85M76 85V135M76 150V171M181 85V135M181 150V171" />
              <path
                className="furniture"
                d="M24 28H58V43H24ZM73 28H109V43H73ZM139 25H174V52H139ZM218 100H254V143H218ZM94 111H151V142H94Z"
              />
            </svg>
            {[0, 1].map((s) => (
              <button
                key={s}
                aria-pressed={sensor === s}
                aria-label={"Inspect " + floors[floor][s] + " detector"}
                className={
                  "detector-pin " + (floor === 1 && s === 0 ? "emergency" : "")
                }
                style={{ left: s ? "72%" : "28%", top: s ? "69%" : "32%" }}
                onClick={() => setSensor(s)}
              >
                <Radio size={17} />
              </button>
            ))}
          </div>
        </div>
        <div className="instrument-foot">
          <MapPin size={13} /> Sample coordinates · 14.6000° N, 120.9800° E
        </div>
      </div>
      <div className="sensor-detail" aria-live="polite">
        <span className="micro">Detector information</span>
        <h3>Harbor Exchange</h3>
        <dl>
          {[
            ["Floor", "Level " + level],
            ["Room", floors[floor][sensor]],
            ["Detector ID", id],
            ["Detection type", sensor ? "Heat" : "Photoelectric smoke"],
            ["Device condition", emergency ? "Alarm reported" : "Normal"],
            ["Incident status", emergency ? "Detected" : "No active incident"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
