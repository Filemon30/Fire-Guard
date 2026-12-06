"use client";
import Image from "next/image";
import Miniature from "./miniature";
import { useRef, useState } from "react";
import {
  Activity,
  Box,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ScanLine,
  Wifi,
} from "lucide-react";

const scenarios = [
  {
    name: "Detection network",
    upper: "System Online",
    detail: "Monitoring active",
    lower: "Devices Connected",
    device: "Sensor status · Normal",
    Icon: Wifi,
  },
  {
    name: "Incident detection",
    upper: "Incident Detected",
    detail: "Level 02 · East office",
    lower: "Alert Received",
    device: "Monitoring dashboard",
    Icon: Activity,
  },
];
export default function HeroModel() {
  const [index, setIndex] = useState(0);
  const scene = useRef<HTMLDivElement>(null);
  const state = scenarios[index];
  return (
    <figure
      className={"hero-model scenario-" + index}
      onPointerMove={(e) => {
        if (
          e.pointerType !== "mouse" ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const r = e.currentTarget.getBoundingClientRect();
        scene.current?.style.setProperty(
          "--px",
          (e.clientX - r.left - r.width / 2) * 0.013 + "px",
        );
        scene.current?.style.setProperty(
          "--py",
          (e.clientY - r.top - r.height / 2) * 0.013 + "px",
        );
      }}
      onPointerLeave={() => {
        scene.current?.style.setProperty("--px", "0px");
        scene.current?.style.setProperty("--py", "0px");
      }}
    >
      <div className="model-head">
        <span>
          <Box size={13} /> Ecosystem view
        </span>
        <span className="model-tag">Illustrative model</span>
      </div>
      <div className="model-stage">
        <div className="model-scene" ref={scene}>
          <Image
            preload
            src="/images/establishment.webp"
            alt="Isometric cutaway of a three-floor office building with connected ceiling detectors, a marked incident location and illuminated communication paths"
            fill
            sizes="(min-width: 1440px) 760px, (min-width: 900px) 54vw, 100vw"
          />
          <svg
            className="model-wires"
            viewBox="0 0 600 400"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M483 78H449L415 112V151M101 300H159L210 249" />
            <path
              className="packet"
              d="M483 78H449L415 112V151M101 300H159L210 249"
            />
          </svg>
        </div>
        <div className="model-card online">
          <i className="status-dot" />
          <div>
            <strong>{state.upper}</strong>
            <small>{state.detail}</small>
          </div>
        </div>
        <div className="model-card devices">
          <span className="model-icon">
            <state.Icon size={17} />
          </span>
          <div>
            <strong>{state.lower}</strong>
            <small>{state.device}</small>
          </div>
        </div>
        {index === 1 && (
          <div className="model-floor">
            <span>Floor plan · Level 02</span>
            <Miniature type="plan" />
          </div>
        )}
      </div>
      <figcaption>
        <span aria-live="polite">
          <Crosshair size={13} />
          {state.name}
        </span>
        <div>
          <button
            aria-label="Previous illustrative state"
            onClick={() =>
              setIndex((i) => (i + scenarios.length - 1) % scenarios.length)
            }
          >
            <ChevronLeft size={15} />
          </button>
          <ScanLine size={13} />
          <button
            aria-label="Next illustrative state"
            onClick={() => setIndex((i) => (i + 1) % scenarios.length)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
