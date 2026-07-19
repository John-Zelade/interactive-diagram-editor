export type LabelData = {
  text: string;
  fontSize?: number;
  offsetX?: number;
  offsetY?: number;
  rotation?: number;
};

export interface Style {
  // Fill and stroke
  fill?: string; // background color
  stroke?: string; // border color
  strokeWidth?: number; // border thickness
  opacity?: number; // 0 to 1

  strokeStyle?: "solid" | "dotted" | "dashed" | "long-dash" | "dash-dot";
  strokeDashArray?: number[];

  // Text (for label nodes)
  fontSize?: number;
  fontFamily?: string;
  fontStyle?: "normal" | "bold" | "italic" | "bold italic";
  textAlign?: "left" | "center" | "right";
  verticalAlign?: "top" | "middle" | "bottom";
  fillText?: string;

  // Corners and radius
  cornerRadius?: number; // for rectangles/capsules

  animation?: {
    enabled?: boolean;
    type?: "all" | "flow" | "blink" | "rotate" | "pulse";
    speed?: number;
  };
}

export type AnimationStyle = NonNullable<Style["animation"]>;

export type PolygonPoints = { x: number; y: number }[];

export type DiagramNode = {
  type:
    | "area" // AREA - Physical location (background, lowest layer)
    | "zone" // ZONE - Operational subdivision within the area
    | "rect"
    | "tank"
    | "water-pump"
    | "polygon"
    | "pipe"
    | "meter"
    | "sprinkler"
    | "isolation-valve"
    | "control-valve"
    | "motor"
    | "circle"
    | "arrow"
    | "ellipse"
    | "capsule"
    | "cylinder"
    | "text"
    | "custom"
    | "tee"
    | "triangle"
    | "cross"
    | "level-transmitter"
    | "soil-moisture-sensor";

  polygonPoints?: PolygonPoints; // for custom polygon shapes
  x: number;
  y: number;
  id?: string;
  diagram?: string;
  width?: number;
  height?: number;

  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  offsetX?: number;
  offsetY?: number;

  label?: LabelData[];
  text?: string;
  fontSize?: number;

  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;

  variant?: string;

  draggable?: boolean;
  locked?: boolean;
  selectable?: boolean;
  visible?: boolean;
  resizable?: boolean;
  ports?: {
    id?: string;
    x?: number;
    y?: number;
    type?: "in" | "out" | "both";
    position?: "top" | "right" | "bottom" | "left";
  }[];
  style?: Style;
  properties?: Record<string, any>; // domain-specific (flow, rpm, etc.)
  data?: Record<string, any>; // runtime values
  zIndex?: number;
  connectable?: boolean;
  groupId?: string;
};

export interface GetNodeUnderHandleParams {
  nodes: DiagramNode[];
  x: number;
  y: number;
  snapDistance?: number;
}

export type LinkEndpoint = {
  role: "from" | "to";
  node: string;
  link: string;
  id?: string;
  port?: string | null; // optional port, e.g., "port-left"
};

export type LinkStyle = {
  stroke?: string;
  strokeWidth?: number;
  strokeDash?: number[];
  lineType?: "solid" | "dashed" | "dotted";
  arrowStart?: "none" | "arrow" | "circle" | "diamond";
  arrowEnd?: "none" | "arrow" | "circle" | "diamond";
  opacity?: number;
  animated?: boolean;
  animationSpeed?: number;
  labelFontSize?: number;
  labelColor?: string;
  labelBg?: string;
};

export type DiagramLink = {
  points: number[];
  label: string;
  id?: string;
  type?: "line" | "orthogonal" | "curved" | "bezier";
  endpoints?: LinkEndpoint | LinkEndpoint[];
  style?: LinkStyle;
  zIndex?: number;
  locked?: boolean;
};

export type DiagramBackground = {
  type: "image" | "color" | "grid" | "map";
  filename?: string;
  enabled?: boolean;
  source?: string; // URL or base64 used for "image" and "map"
  color?: string; // color used for "color" and "grid" lines
  opacity?: number; // 0 to 1
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  scale?: number;
  gridSize?: number; // cell size in px — only for "grid"
};

export type DiagramData = {
  id: string;
  nodes: DiagramNode[];
  links: DiagramLink[];
  backgrounds?: DiagramBackground[];
  style?: Style;
  name?: string;
  description?: string;
  created_at?: string;
};

export type Port = { side: string | null; x: number; y: number };

export interface Droplet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
}
