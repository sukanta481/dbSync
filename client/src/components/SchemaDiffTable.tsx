import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ChevronRight, ChevronDown } from "lucide-react";
import { useState } from "react";

interface Column {
  name: string;
  type: string;
  nullable: boolean;
  default?: string;
}

interface TableDiff {
  tableName: string;
  changeType: 'added' | 'modified' | 'deleted';
  localColumns?: Column[];
  liveColumns?: Column[];
  selected: boolean;
}

interface SchemaDiffTableProps {
  diffs: TableDiff[];
  onSelectionChange?: (selectedTables: string[]) => void;
}

export function SchemaDiffTable({ diffs, onSelectionChange }: SchemaDiffTableProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedTables, setSelectedTables] = useState<Set<string>>(
    new Set(diffs.filter(d => d.selected).map(d => d.tableName))
  );

  const toggleRow = (tableName: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(tableName)) {
        next.delete(tableName);
      } else {
        next.add(tableName);
      }
      return next;
    });
  };

  const toggleSelection = (tableName: string) => {
    setSelectedTables(prev => {
      const next = new Set(prev);
      if (next.has(tableName)) {
        next.delete(tableName);
      } else {
        next.add(tableName);
      }
      onSelectionChange?.(Array.from(next));
      return next;
    });
  };

  const getChangeTypeBadge = (type: 'added' | 'modified' | 'deleted') => {
    const variants = {
      added: { label: 'Added', className: 'bg-chart-2/10 text-chart-2 border-chart-2/20' },
      modified: { label: 'Modified', className: 'bg-chart-4/10 text-chart-4 border-chart-4/20' },
      deleted: { label: 'Deleted', className: 'bg-destructive/10 text-destructive border-destructive/20' },
    };
    const variant = variants[type];
    return <Badge variant="outline" className={variant.className}>{variant.label}</Badge>;
  };

  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12"></TableHead>
            <TableHead className="w-12">Sync</TableHead>
            <TableHead>Table Name</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Local Structure</TableHead>
            <TableHead>Live Structure</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {diffs.map((diff) => {
            const isExpanded = expandedRows.has(diff.tableName);
            const isSelected = selectedTables.has(diff.tableName);

            return (
              <>
                <TableRow 
                  key={diff.tableName}
                  className="hover-elevate"
                  data-testid={`row-table-${diff.tableName}`}
                >
                  <TableCell>
                    <button
                      onClick={() => toggleRow(diff.tableName)}
                      data-testid={`button-expand-${diff.tableName}`}
                      className="p-1 hover-elevate rounded"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                  </TableCell>
                  <TableCell>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSelection(diff.tableName)}
                      data-testid={`checkbox-select-${diff.tableName}`}
                    />
                  </TableCell>
                  <TableCell className="font-mono font-medium text-sm">
                    {diff.tableName}
                  </TableCell>
                  <TableCell>
                    {getChangeTypeBadge(diff.changeType)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {diff.localColumns ? `${diff.localColumns.length} columns` : '—'}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {diff.liveColumns ? `${diff.liveColumns.length} columns` : '—'}
                  </TableCell>
                </TableRow>
                {isExpanded && (
                  <TableRow>
                    <TableCell colSpan={6} className="bg-muted/50 p-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <h4 className="text-sm font-semibold mb-2">Local Columns</h4>
                          {diff.localColumns && diff.localColumns.length > 0 ? (
                            <div className="space-y-1">
                              {diff.localColumns.map((col) => (
                                <div key={col.name} className="text-xs font-mono flex items-center gap-2">
                                  <span className="font-medium">{col.name}</span>
                                  <Badge variant="outline" className="text-xs">{col.type}</Badge>
                                  {!col.nullable && <Badge variant="outline" className="text-xs">NOT NULL</Badge>}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground italic">Table does not exist</p>
                          )}
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold mb-2">Live Columns</h4>
                          {diff.liveColumns && diff.liveColumns.length > 0 ? (
                            <div className="space-y-1">
                              {diff.liveColumns.map((col) => (
                                <div key={col.name} className="text-xs font-mono flex items-center gap-2">
                                  <span className="font-medium">{col.name}</span>
                                  <Badge variant="outline" className="text-xs">{col.type}</Badge>
                                  {!col.nullable && <Badge variant="outline" className="text-xs">NOT NULL</Badge>}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground italic">Table does not exist</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
