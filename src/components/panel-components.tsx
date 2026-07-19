import { useState } from "react";
import {
  PanelLeftClose,
  PanelRightClose,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { categories } from "@/lib/data/mock/panel-comp";
import { Card } from "@/components/ui/card";

type Props = {
  setshow: (value: boolean) => void;
  show: boolean;
};

export function PanelComponents({ setshow, show = true }: Props) {
  const [expanded, setExpanded] = useState({
    [`basic-shapes`]: true,
    sensors: false,
    meters: false,
    connectors: false,
  });

  const toggle = (key: keyof typeof expanded) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="relative flex w-full flex-col md:col-span-5">
      {/* Toggle Button - Floating Left Edge */}
      <div
        onClick={() => setshow?.(!show)}
        className={`top-1 absolute z-50 flex p-[5px] cursor-pointer hover:bg-primary/20 transition-all duration-300 ${
          !show ? "-right-[25px]" : "-right-0"
        }`}
      >
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="grid place-items-center h-5 w-4">
                {show ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>{show ? "Hide Elements" : "Show Elements"}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* SCADA Sidebar */}
      <Card className="rounded-none border-0 shadow-none p-0  bg-card/70 backdrop-blur-sm">
        <ScrollArea className="h-screen px-3 py-2">
          <div className="mb-3 text-xs font-semibold text-muted-foreground uppercase">
            Elements
          </div>

          {/* Collapsible Category Sections */}
          {categories.map((category) => (
            <div key={category.id} className="mb-3">
              <div
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1 hover:bg-muted"
                onClick={() => toggle(category.key as keyof typeof expanded)}
              >
                {expanded[category.key as keyof typeof expanded] ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="text-xs font-semibold text-foreground">
                  {category.name}
                </span>
              </div>

              {expanded[category.key as keyof typeof expanded] && (
                <div className="ml-4 mt-1 flex flex-wrap gap-1">
                  <TooltipProvider>
                    {category.items.map((item) => (
                      <Tooltip key={item.name}>
                        <TooltipTrigger className="cursor-pointer" asChild>
                          <div
                            key={item.name}
                            className="items-center gap-1 text-gray-600 p-2 hover:bg-muted cursor-pointer transition text-xs font-medium"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                "diagram-element",
                                JSON.stringify({ ...item, key: category.type })
                              );
                            }}
                          >
                            {item.icon}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">
                          {item.name}
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </TooltipProvider>
                </div>
              )}
            </div>
          ))}
        </ScrollArea>
      </Card>
    </div>
  );
}
