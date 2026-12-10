"use client";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { steps } from "@/features/landing/content";
export default function Workflow() {
  const track = useRef<HTMLOListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  function move(dir: number) {
    const list = track.current;
    list?.scrollBy({
      left:
        dir *
        ((list.firstElementChild?.getBoundingClientRect().width ?? 240) + 12),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <>
      <div className="workflow-buttons">
        <button
          aria-label="Previous workflow stage"
          disabled={edge.start}
          onClick={() => move(-1)}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          aria-label="Next workflow stage"
          disabled={edge.end}
          onClick={() => move(1)}
        >
          <ArrowRight size={16} />
        </button>
      </div>
      <ol
        className="workflow-track"
        ref={track}
        onScroll={(e) => {
          const l = e.currentTarget;
          setEdge({
            start: l.scrollLeft < 2,
            end: l.scrollLeft + l.clientWidth >= l.scrollWidth - 2,
          });
        }}
      >
        {steps.map((s, i) => (
          <li key={s.title}>
            <div>
              <s.icon size={22} />
              <span>STEP 0{i + 1}</span>
              <ArrowRight size={15} />
            </div>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
