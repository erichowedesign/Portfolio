import type { Prototype } from "@/data/prototypes";

export const designSprint: Prototype = {
  slug: "design-sprint",
  title: "Nike By Design",
  size: { width: 2880, height: 2048 },
  flows: [
    { id: "color", title: "Color designer", start: "email" },
    { id: "material", title: "Material designer", start: "01-material" },
  ],
  screens: [
    {
      id: "email",
      label: "Email",
      flow: "color",
      hotspots: [
        { x: 904, y: 1620, width: 478, height: 122, target: "00-design-sprint-browse" },
      ],
    },
    {
      id: "00-design-sprint-browse",
      label: "00 · Browse",
      flow: "color",
      hotspots: [
        { x: 316, y: 578, width: 348, height: 330, target: "01-design-sprint-workspace-zero-state" },
      ],
    },
    {
      id: "01-design-sprint-workspace-zero-state",
      label: "01 · Workspace Zero State",
      flow: "color",
      hotspots: [
        { x: 1360, y: 1332, width: 386, height: 84, target: "02-design-sprint-workspace-zero-state" },
      ],
    },
    {
      id: "02-design-sprint-workspace-zero-state",
      label: "02 · Workspace Zero State",
      flow: "color",
      hotspots: [
        { x: 2378, y: 322, width: 456, height: 252, target: "03-design-sprint-workspace" },
      ],
    },
    {
      id: "03-design-sprint-workspace",
      label: "03 · Workspace",
      flow: "color",
      hotspots: [
        { x: 2566, y: 86, width: 104, height: 60, target: "04-design-sprint-color" },
        { x: 1068, y: 1004, width: 476, height: 152, target: "04b-design-sprint-color" },
      ],
    },
    {
      id: "04-design-sprint-color",
      label: "04 · Color",
      flow: "color",
      hotspots: [
        { x: 1122, y: 986, width: 432, height: 156, target: "04b-design-sprint-color" },
      ],
    },
    {
      id: "04b-design-sprint-color",
      label: "04B · Color",
      flow: "color",
      hotspots: [
        { x: 2390, y: 576, width: 436, height: 78, target: "04c-design-sprint-color" },
      ],
    },
    {
      id: "04c-design-sprint-color",
      label: "04C · Color",
      flow: "color",
      hotspots: [
        { x: 752, y: 694, width: 1408, height: 750, target: "05-design-sprint-color" },
      ],
    },
    {
      id: "05-design-sprint-color",
      label: "05 · Color",
      flow: "color",
      hotspots: [
        { x: 2288, y: 1880, width: 210, height: 78, target: "06-design-sprint-color" },
      ],
    },
    {
      id: "06-design-sprint-color",
      label: "06 · Color",
      flow: "color",
      hotspots: [
        { x: 2070, y: 1878, width: 210, height: 80, target: "07-design-sprint-overview" },
      ],
    },
    {
      id: "07-design-sprint-overview",
      label: "07 · Overview",
      flow: "color",
      hotspots: [
        { x: 2732, y: 1880, width: 78, height: 72, target: "08-design-sprint-overview" },
      ],
    },
    {
      id: "08-design-sprint-overview",
      label: "08 · Overview",
      flow: "color",
      hotspots: [
        { x: 2508, y: 62, width: 200, height: 80, target: "09-design-sprint-overview" },
        { x: 2718, y: 62, width: 98, height: 82, target: "07-design-sprint-overview" },
      ],
    },
    {
      id: "09-design-sprint-overview",
      label: "09 · Overview",
      flow: "color",
      hotspots: [
        { x: 2326, y: 196, width: 364, height: 52, target: "10-design-sprint-color" },
      ],
    },
    {
      id: "10-design-sprint-color",
      label: "10 · Color",
      flow: "color",
      hotspots: [],
    },
    {
      id: "01-material",
      label: "01 · Material",
      flow: "material",
      hotspots: [
        { x: 314, y: 1212, width: 318, height: 312, target: "02a-material" },
      ],
    },
    {
      id: "02a-material",
      label: "02A · Material",
      flow: "material",
      hotspots: [
        { x: 1090, y: 986, width: 430, height: 168, target: "02b-material" },
      ],
    },
    {
      id: "02b-material",
      label: "02B · Material",
      flow: "material",
      hotspots: [
        { x: 2388, y: 568, width: 442, height: 86, target: "02c-material" },
      ],
    },
    {
      id: "02c-material",
      label: "02C · Material",
      flow: "material",
      hotspots: [
        { x: 804, y: 736, width: 1332, height: 694, target: "03-material" },
        { x: 2392, y: 1166, width: 92, height: 104, target: "02d-material" },
      ],
    },
    {
      id: "02d-material",
      label: "02D · Material",
      flow: "material",
      hotspots: [
        { x: 1506, y: 102, width: 96, height: 94, target: "02c-material" },
      ],
    },
    {
      id: "03-material",
      label: "03 · Material",
      flow: "material",
      hotspots: [
        { x: 2400, y: 88, width: 142, height: 60, target: "03c-material" },
        { x: 2552, y: 92, width: 126, height: 52, target: "03b-material" },
        { x: 2290, y: 1866, width: 204, height: 92, target: "04-material" },
        { x: 2734, y: 1878, width: 80, height: 78, target: "06-material" },
      ],
    },
    {
      id: "03b-material",
      label: "03B · Material",
      flow: "material",
      hotspots: [
        { x: 2400, y: 94, width: 150, height: 46, target: "03c-material" },
        { x: 2694, y: 96, width: 162, height: 48, target: "03-material" },
      ],
    },
    {
      id: "03c-material",
      label: "03C · Material",
      flow: "material",
      hotspots: [
        { x: 2688, y: 84, width: 156, height: 66, target: "03-material" },
        { x: 2562, y: 86, width: 118, height: 62, target: "03b-material" },
      ],
    },
    {
      id: "04-material",
      label: "04 · Material",
      flow: "material",
      hotspots: [
        { x: 1358, y: 1032, width: 166, height: 90, target: "03-material" },
      ],
    },
    {
      id: "06-material",
      label: "06 · Material",
      flow: "material",
      hotspots: [
        { x: 2718, y: 58, width: 100, height: 88, target: "03-material" },
        { x: 2500, y: 64, width: 206, height: 88, target: "07-material" },
      ],
    },
    {
      id: "07-material",
      label: "07 · Material",
      flow: "material",
      hotspots: [
        { x: 2306, y: 184, width: 386, height: 64, target: "01-material" },
      ],
    },
  ],
};
