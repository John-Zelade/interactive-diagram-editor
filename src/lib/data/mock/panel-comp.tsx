import {
  Circle,
  Square,
  LineChart,
  Droplets,
  Gauge,
  Zap,
  Cpu,
  SwitchCamera,
  Type,
  PanelLeftClose,
  PanelRightClose,
  ChevronDown,
  ChevronRight,
  Slash,
  NetworkIcon,
  Cylinder,
} from "lucide-react";
import water_meter from "../../../assets/water-meter.png";

export const categories = [
  {
    id: 1,
    name: "Basic Shapes",
    key: "basic-shapes",
    type: "node",
    items: [
      {
        name: "Circle",
        type: "circle",
        icon: <Circle className="h-4 w-4 0" />,
      },
      {
        name: "Text",
        type: "text",
        icon: (
          <div className="h-4 w-4 flex items-center justify-center">
            <span className="text-[8px]">Text</span>
          </div>
        ),
      },
      {
        name: "Rectangle",
        type: "rect",
        icon: <Square className="h-4 w-4 " />,
      },
      {
        name: "Polygon",
        type: "polygon",
        icon: (
          <div className="h-4 w-4 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <polygon
                points="12,2 22,9 18,21 6,21 2,9"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
              />
            </svg>
          </div>
        ),
      },
      {
        name: "Arrow",
        type: "arrow",
        icon: (
          <div className="h-4 w-4 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24">
              {/* Line */}
              <line
                x1="4"
                y1="12"
                x2="16"
                y2="12"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="square"
              />
              {/* Arrow head */}
              <polygon
                points="16,8 20,12 16,16"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
              />
            </svg>
          </div>
        ),
      },
      {
        name: "Triangle",
        type: "triangle",
        icon: (
          <div className="h-4 w-4 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <polygon
                points="12,3 22,21 2,21"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
              />
            </svg>
          </div>
        ),
      },
      {
        name: "Ellipse",
        type: "ellipse",
        icon: (
          <div className="h-4 w-4 flex items-center justify-center">
            <div
              className="border border-[1.5px] border-gray-600"
              style={{ width: "20px", height: "11px", borderRadius: "50%" }}
            />
          </div>
        ),
      },

      {
        name: "Capsule",
        type: "capsule",
        icon: (
          <div className="h-4 w-4 flex items-center justify-center">
            <div className="h-3 w-5 border border-[1.5px] border-gray-600 rounded-full" />
          </div>
        ),
      },

      {
        name: "Cylinder",
        type: "cylinder",
        icon: <Cylinder className="h-4 w-4 " />,
      },
    ],
  },
  {
    id: 5,
    name: "Connectors",
    key: "connectors",
    type: "link",
    items: [
      { name: "Line", type: "line", icon: <Slash className="h-4 w-4 " /> },
    ],
  },

  {
    id: 6,
    name: "Fittings",
    key: "fittings",
    type: "node",
    items: [
      {
        name: "Tee",
        type: "tee",
        icon: (
          <div className="h-4 w-4 flex items-center justify-center">
            <div className="relative w-full h-full">
              {/* Horizontal Pipe Piece */}
              <div
                className="absolute top-1/2 left-0 w-full h-[5.5px] -translate-y-1/2 border-[0.5px] border-black/40 shadow-sm"
                style={{
                  background:
                    "linear-gradient(to bottom, #333 0%, #999 50%, #333 100%)",
                }}
              />
              {/* Vertical Pipe Piece (The Branch) */}
              <div
                className="absolute bottom-0 left-1/2 w-[6px] h-[5.5px] -translate-x-1/2 border-[0.5px] border-black/40"
                style={{
                  background:
                    "linear-gradient(to right, #333 0%, #999 50%, #333 100%)",
                }}
              />
              {/* Center Joint Square (to hide the seam) */}
              <div className="absolute bottom-[5px] left-1/2 w-[6px] h-[0.5px] -translate-x-1/2 -translate-y-1/2 bg-[#888]" />
            </div>
          </div>
        ),
      },
      {
        name: "Cross",
        type: "cross",
        icon: (
          <div className="h-4 w-4 flex items-center justify-center">
            <div className="relative w-full h-full">
              {/* Vertical Pipe Piece (The Branch) */}
              <div
                className="absolute bottom-0 left-1/2 w-[6px] h-[16.5px] -translate-x-1/2 border-[0.5px] border-black/40"
                style={{
                  background:
                    "linear-gradient(to right, #333 0%, #999 50%, #333 100%)",
                }}
              />
              {/* Horizontal Pipe Piece */}
              <div
                className="absolute top-1/2 left-0 w-full h-[5.5px] -translate-y-1/2 border-[0.5px] border-black/40 shadow-sm"
                style={{
                  background:
                    "linear-gradient(to bottom, #333 0%, #999 50%, #333 100%)",
                }}
              />
              {/* Center Joint Square (to hide the seam) */}
              <div className="absolute bottom-[5px] left-1/2 w-[6px] h-[0.5px] -translate-x-1/2 -translate-y-1/2 bg-[#888]" />
              <div className="absolute top-[5.5px] left-1/2 w-[6px] h-[0.5px] -translate-x-1/2 -translate-y-1/2 bg-[#888]" />
            </div>
          </div>
        ),
      },
    ],
  },
];
