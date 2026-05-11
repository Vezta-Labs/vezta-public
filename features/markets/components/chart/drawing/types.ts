import { getToolRegistry, type DrawingCategory } from "lightweight-charts-drawing"

const registry = getToolRegistry()
const allTools = registry.getAll()

export type DrawingToolId = string
export type LineStyle = "solid" | "dashed" | "dotted"

export interface ToolDef {
  id: string
  label: string
  category: string
  anchors: number
}

export interface ToolGroup {
  id: string
  label: string
  tools: ToolDef[]
}

const CATEGORY_ORDER: DrawingCategory[] = [
  "line",
  "channel",
  "pitchfork",
  "fibonacci",
  "gann",
  "forecasting",
  "measurement",
  "shape",
  "annotation",
  "trading",
]

const CATEGORY_SHORT: Record<string, string> = {
  line: "lines",
  channel: "channels",
  pitchfork: "pitchforks",
  fibonacci: "fibonacci",
  gann: "gann",
  forecasting: "forecasting",
  measurement: "measurement",
  shape: "shapes",
  annotation: "annotations",
  trading: "trading",
}

const CATEGORY_LABEL: Record<string, string> = {
  line: "Lines",
  channel: "Channels",
  pitchfork: "Pitchforks",
  fibonacci: "Fibonacci",
  gann: "Gann",
  forecasting: "Forecasting",
  measurement: "Measurement",
  shape: "Shapes",
  annotation: "Annotations",
  trading: "Trading",
}

function buildToolGroups(): ToolGroup[] {
  const byCategory = new Map<string, ToolDef[]>()

  for (const tool of allTools) {
    const cat = tool.category || "other"
    if (!byCategory.has(cat)) byCategory.set(cat, [])
    byCategory.get(cat)!.push({
      id: tool.type,
      label: tool.name,
      category: cat,
      anchors: tool.requiredAnchors ?? 2,
    })
  }

  const groups: ToolGroup[] = []
  for (const catName of CATEGORY_ORDER) {
    const tools = byCategory.get(catName)
    if (tools?.length) {
      groups.push({
        id: CATEGORY_SHORT[catName] || catName,
        label: CATEGORY_LABEL[catName] || catName,
        tools,
      })
    }
  }

  for (const [catName, tools] of byCategory) {
    if (!CATEGORY_ORDER.includes(catName as DrawingCategory) && tools.length) {
      groups.push({
        id: catName,
        label: catName.charAt(0).toUpperCase() + catName.slice(1),
        tools,
      })
    }
  }

  return groups
}

export const TOOL_GROUPS: ToolGroup[] = buildToolGroups()

export const DRAWING_COLORS = [
  "#D4FF2B",
  "#22C55E",
  "#EF4444",
  "#3B82F6",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#FFFFFF",
  "#8C8C8C",
]

export const LINE_WIDTHS = [1, 1.5, 2, 3, 4]
