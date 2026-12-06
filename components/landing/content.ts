import {
  Activity,
  BellRing,
  BatteryCharging,
  Building2,
  ChartNoAxesCombined,
  ClipboardList,
  Cpu,
  Database,
  Droplets,
  FileClock,
  Flame,
  Layers3,
  MapPin,
  MapPinned,
  Monitor,
  Network,
  Radio,
  ShieldCheck,
  Siren,
  Waypoints,
  Wifi,
  Zap,
} from "lucide-react";

export const features = [
  {
    title: "IoT-Based Fire Detection",
    text: "Connected smoke and heat detectors report configured alarm conditions to the local control panel.",
    icon: Flame,
    visual: "signal",
    caption: "Smoke + heat channels",
  },
  {
    title: "Centralized Emergency Monitoring",
    text: "Review establishments, sensors, alerts and active incidents in one administrative dashboard.",
    icon: Monitor,
    visual: "monitor",
    caption: "Monitoring overview",
  },
  {
    title: "Incident Localization",
    text: "Trace an activated detector to its registered establishment, floor and room.",
    icon: MapPin,
    visual: "plan",
    caption: "Registered detector location",
  },
  {
    title: "Real-Time Notifications",
    text: "Receive qualifying emergency alerts and device status updates in the monitoring platform.",
    icon: BellRing,
    visual: "events",
    caption: "Notification timeline",
  },
  {
    title: "Establishment Management",
    text: "Organize building profiles, map coordinates, floors, rooms, plans and devices.",
    icon: Building2,
    visual: "plan",
    caption: "Establishment floor plan",
  },
  {
    title: "Interactive Location Mapping",
    text: "Explore registered establishments and reported incidents on a geographical map.",
    icon: MapPinned,
    visual: "map",
    caption: "Establishment map",
  },
  {
    title: "Control Panel Management",
    text: "Inspect reported connectivity, detector activity and available power information for ESP32 panels.",
    icon: Cpu,
    visual: "network",
    caption: "Panel connections",
  },
  {
    title: "Emergency Incident Management",
    text: "Acknowledge, follow and document emergency incidents from the administrator dashboard.",
    icon: Siren,
    visual: "events",
    caption: "Incident activity",
  },
  {
    title: "Floor Plan Monitoring",
    text: "Find registered detectors on building floor plans and inspect their reported conditions.",
    icon: Layers3,
    visual: "plan",
    caption: "Detector layout",
  },
  {
    title: "Backup Power Support",
    text: "UPS-equipped hardware can sustain local detection and alarms within its available capacity.",
    icon: BatteryCharging,
    visual: "power",
    caption: "Local power supply",
  },
  {
    title: "Water Sprinkler Integration",
    text: "Explore the planned sprinkler connection on supported detection hardware.",
    icon: Droplets,
    visual: "network",
    caption: "Planned panel output",
  },
  {
    title: "Reports and Analytics",
    text: "Review device activity, emergency alerts, incident histories and resolution records.",
    icon: ChartNoAxesCombined,
    visual: "bars",
    caption: "Activity history",
  },
];
export const steps = [
  {
    title: "Fire Detection",
    icon: Flame,
    text: "Smoke or heat detectors identify configured abnormal conditions.",
  },
  {
    title: "Control Panel Activation",
    icon: Cpu,
    text: "The ESP32 control panel processes the detector signal.",
  },
  {
    title: "Local Alarm Activation",
    icon: Siren,
    text: "The connected sound and light alarm warns occupants.",
  },
  {
    title: "Wireless Data Transmission",
    icon: Wifi,
    text: "The panel sends qualifying detection information to the platform.",
  },
  {
    title: "Incident Localization",
    icon: MapPin,
    text: "Registration links the alert to its building, floor, room and detector.",
  },
  {
    title: "Centralized Emergency Monitoring",
    icon: Monitor,
    text: "Administrators can review the alert and its registered location.",
  },
  {
    title: "Incident Management",
    icon: ClipboardList,
    text: "Authorized staff acknowledge and monitor the incident under applicable procedures.",
  },
  {
    title: "Incident Documentation",
    icon: FileClock,
    text: "Activity, status changes and resolution details form the incident record.",
  },
];
export const reliability = [
  {
    title: "Authorized Administrative Access",
    icon: ShieldCheck,
    text: "Administrative functions require an authorized account and a signed-in session.",
  },
  {
    title: "Local Alarm Operation",
    icon: Zap,
    text: "Functioning, powered hardware can activate a local alarm independently of internet access.",
  },
  {
    title: "Backup Power Support",
    icon: BatteryCharging,
    text: "A compatible UPS can supply local hardware during a power interruption within its capacity.",
  },
  {
    title: "Device Connectivity Monitoring",
    icon: Activity,
    text: "Reported connection states help administrators identify online and offline devices.",
  },
  {
    title: "Activity Logging",
    icon: ClipboardList,
    text: "Review administrative activity, device events and incident updates in context.",
  },
  {
    title: "Centralized Data Management",
    icon: Database,
    text: "Keep establishment, device and incident information organized in a shared administrative view.",
  },
];
export const faqs = [
  [
    "What is Fire Guard?",
    "Fire Guard brings connected fire detection devices, building locations and emergency incident information into one administrator web portal.",
  ],
  [
    "How does Fire Guard detect fire-related conditions?",
    "Connected smoke and heat detectors signal the local control panel when their configured detection conditions are met.",
  ],
  [
    "How does centralized emergency monitoring work?",
    "Connected panels transmit qualifying events to the platform. Authorized administrators can review notifications, device conditions and incident records in the dashboard.",
  ],
  [
    "How does incident localization work?",
    "A detector’s registration links its identifier to a building, floor and room. This identifies the reporting detector’s location. The point of ignition may be elsewhere.",
  ],
  [
    "Can Fire Guard monitor multiple establishments?",
    "The platform organizes devices, floor plans and incident information by registered establishment.",
  ],
  [
    "Can the system monitor multiple floors and rooms?",
    "Floor and room registrations associate each detector with a specific location on a building plan.",
  ],
  [
    "What happens when the internet connection is unavailable?",
    "Powered, functioning local detection and alarm hardware can continue operating. The dashboard requires connectivity to receive new panel updates.",
  ],
  [
    "Does Fire Guard support backup power?",
    "A compatible UPS can sustain supported local hardware during an outage. Runtime depends on battery capacity, condition and connected load.",
  ],
  [
    "How are connected devices monitored?",
    "The control panel reports available sensor and connectivity information. Administrators can inspect the latest reported device condition in the platform.",
  ],
  [
    "Does Fire Guard support water sprinkler integration?",
    "The hardware concept includes a sprinkler mechanism. Availability and behavior depend on the installed panel and its configuration. The illustration represents a planned hardware connection.",
  ],
  [
    "How are emergency incidents documented?",
    "Incident records bring together the reporting detector, registered location, acknowledgements, status changes and resolution details.",
  ],
  [
    "How can administrators access the platform?",
    "Use Sign In or Access Fire Guard to open the Fire Guard sign-in page. An authorized account is required.",
  ],
];
export const indicators = [
  [Radio, "Real-Time Fire Detection"],
  [Network, "Connected IoT Devices"],
  [MapPin, "Incident Localization"],
  [Waypoints, "Centralized Monitoring"],
] as const;
