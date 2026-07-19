import type { DiagramNode } from "@/types/diagramTypes";
import fetchAPI from "./index";

//get diagram
export const getDiagrams = async () => {
  const res = await fetchAPI.get("diagrams/");
  return res.data;
};

//add node to a diagram
export const addDiagramNode = async (node: DiagramNode) => {
  const res = await fetchAPI.post("nodes/", node);
  return res.data;
};

//add link to a diagram
export const addDiagramLink = async (link: any) => {
  const res = await fetchAPI.post("links/", link);
  return res.data;
};