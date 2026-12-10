import type { Device } from "../types";

// Fixture inventory used only by the local simulation.
const sparePanels: Device[] = [
  {
    id: "demo-cp-001", establishmentId: "", panelId: null, kind: "control-panel", label: "Demo control panel 01",
    serialNumber: "DEMO-FG-CP-001", channelCount: 8, model: "FG-ESP32-CP4", firmware: "v2.8.1",
    zone: "", status: "offline", lastHeartbeat: "", wifi: null, ups: null, sprinkler: null,
  },
  {
    id: "demo-cp-002", establishmentId: "", panelId: null, kind: "control-panel", label: "Demo control panel 02",
    serialNumber: "DEMO-FG-CP-002", channelCount: 8, model: "FG-ESP32-CP4", firmware: "v2.8.1",
    zone: "", status: "offline", lastHeartbeat: "", wifi: null, ups: null, sprinkler: null,
  },
];

const spareDetectors: Device[] = sparePanels.flatMap((panel, index) => {
  const number = String(index + 1).padStart(3, "0");
  return [
    {
      id: `demo-sd-${number}`, establishmentId: "", panelId: panel.id, kind: "smoke-detector",
      label: "Demo photoelectric smoke detector", serialNumber: `DEMO-FG-SD-${number}`,
      model: "FG-SD200", firmware: "v1.6.4", zone: "", status: "offline", lastHeartbeat: "",
      wifi: null, ups: null, sprinkler: null,
    },
    {
      id: `demo-hd-${number}`, establishmentId: "", panelId: panel.id, kind: "heat-detector",
      label: "Demo heat detector", serialNumber: `DEMO-FG-HD-${number}`,
      model: "FG-HD100", firmware: "v1.6.4", zone: "", status: "offline", lastHeartbeat: "",
      wifi: null, ups: null, sprinkler: null,
    },
  ];
});

export const demoDeviceInventory = [...sparePanels, ...spareDetectors];
