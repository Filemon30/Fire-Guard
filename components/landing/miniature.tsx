const roads =
  "M-20 88L175 -8M34 115L218 13M107 116L258 36M-10 11L150 117M45 -8L238 103M126 -8L260 71";
export default function Miniature({ type }: { type: string }) {
  return (
    <svg
      viewBox="0 0 240 100"
      className={"miniature mini-" + type}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      {type === "signal" && (
        <>
          <path
            opacity=".24"
            d="M0 23H240M0 48H240M0 74H240M40 0V100M80 0V100M120 0V100M160 0V100M200 0V100"
          />
          <path d="M0 60H32L41 50L51 63L62 57H79L89 39L98 71L113 17L121 78L133 46L144 61H163L172 54L184 57H240" />
          <circle cx="172" cy="54" r="4" fill="currentColor" />
        </>
      )}
      {(type === "plan" || type === "map") && (
        <>
          {type === "plan" ? (
            <path d="M19 14H223V87H19ZM61 14V51H19M61 65V87M102 14V50H153M102 65V87M163 14V52H223M163 68V87" />
          ) : (
            <>
              <path d={roads} strokeWidth="9" opacity=".3" />
              <path d={roads} />
            </>
          )}
          {[
            [43, 35],
            [123, 66],
            [189, 43],
          ].map(([x, y], i) => (
            <g key={x} className={i === 1 ? "hot-marker" : ""}>
              <circle cx={x} cy={y} r="10" opacity=".3" />
              <circle cx={x} cy={y} r="3" fill="currentColor" />
            </g>
          ))}
        </>
      )}
      {(type === "monitor" || type === "events") && (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={"translate(23 " + (14 + i * 26) + ")"}>
              <rect width="194" height="19" rx="3" opacity=".45" />
              <circle cx="12" cy="9" r="2.5" fill="currentColor" />
              <path d="M24 10H96M153 10H181" />
            </g>
          ))}
        </>
      )}
      {type === "network" && (
        <>
          <rect x="96" y="28" width="47" height="43" rx="5" />
          <rect x="105" y="36" width="29" height="26" opacity=".6" />
          {[25, 50, 75].map((y) => (
            <g key={y}>
              <path
                d={"M96 49H75L57 " + y + "H25M144 49H163L181 " + y + "H215"}
              />
              <circle cx="23" cy={y} r="3" />
              <circle cx="217" cy={y} r="3" />
            </g>
          ))}
        </>
      )}
      {type === "power" && (
        <>
          <rect x="61" y="23" width="108" height="54" rx="5" />
          <path d="M171 40H178V60H171" />
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={70 + i * 24}
              y="31"
              width="17"
              height="38"
              rx="2"
              fill="currentColor"
              opacity={0.35 + i * 0.15}
            />
          ))}
        </>
      )}
      {type === "bars" && (
        <>
          {[28, 14, 40, 32, 44, 53, 38, 65, 55, 71, 62, 78].map((h, i) => (
            <rect
              key={i}
              x={19 + i * 17}
              y={90 - h}
              width="9"
              height={h}
              fill="currentColor"
              opacity={0.28 + i * 0.05}
              stroke="none"
            />
          ))}
        </>
      )}
    </svg>
  );
}
