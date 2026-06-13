"use client";

import {
  Code,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { Button } from "../../button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../dropdown-menu";
import { ExportFormat, TranslationFunction } from "../types";
import { createTranslate } from "../utils/translation-utils";
import { cn } from "@workspace/ui/lib/utils";

interface DataTableExportProps {
  enabledFormats?: string[];
  t?: TranslationFunction;
}

/**
 * Common export formats predefined
 */
export const predefinedExportFormats: Record<string, ExportFormat> = {
  csv: { label: "CSV", value: "csv", icon: FileText },
  excel: { label: "Excel", value: "excel", icon: FileSpreadsheet },
  pdf: { label: "PDF", value: "pdf", icon: FileCheck },
  json: { label: "JSON", value: "json", icon: Code },
};

// Sub-components for each filter type
export function DataTableExport({ enabledFormats, t }: DataTableExportProps) {
  const translate = createTranslate(t);

  const formats = enabledFormats
    ? enabledFormats
        .map((key) => predefinedExportFormats[key])
        .filter((f): f is ExportFormat => !!f)
    : Object.values(predefinedExportFormats);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 px-3 gap-2 font-medium transition-all duration-200",
            "hover:bg-primary/10 hover:text-primary hover:border-primary/50",
            "data-[state=open]:bg-primary/10 data-[state=open]:text-primary",
            "data-[state=open]:border-primary/50",
          )}
        >
          <Download className="h-4 w-4" />
          {translate("export.export")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[180px] bg-card/95 backdrop-blur-sm border-border/50 shadow-lg"
      >
        <DropdownMenuLabel className="flex items-center gap-2 text-foreground/90 font-semibold">
          <Download className="h-4 w-4 text-primary" />
          {translate("export.exportAs")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border/50" />
        <div className="px-1 py-1 space-y-0.5">
          {formats.map((format) => {
            const Icon = format.icon;
            return (
              <DropdownMenuItem
                key={format.value}
                onClick={() => {
                  console.log(`Exporting as ${format.value}`);
                }}
                className={cn(
                  "cursor-pointer gap-2 px-3 py-2.5 rounded-md transition-all duration-150",
                  "focus:bg-primary/10 focus:text-primary",
                  "hover:bg-primary/10 hover:text-primary",
                )}
              >
                {Icon && (
                  <Icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                )}
                <span className="font-medium">
                  {translate(`export.formats.${format.value}`)}
                </span>
              </DropdownMenuItem>
            );
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
