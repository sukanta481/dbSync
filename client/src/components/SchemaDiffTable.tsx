import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ChevronRight, ChevronDown, Plus, Minus, AlertCircle } from "lucide-react";
import { useState } from "react";

interface Column {
  name: string;
  type: string;
  nullable: boolean;
  default?: string;
}

interface Index {
  name: string;
  columns: string[];
  unique: boolean;
  primary: boolean;
}

interface ForeignKey {
  name: string;
  column: string;
  referencedTable: string;
  referencedColumn: string;
}

interface TableDiff {
  tableName: string;
  changeType: 'added' | 'modified' | 'deleted';
  localColumns?: Column[];
  liveColumns?: Column[];
  localIndexes?: Index[];
  liveIndexes?: Index[];
  localForeignKeys?: ForeignKey[];
  liveForeignKeys?: ForeignKey[];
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

  const getChangeSummary = (diff: TableDiff) => {
    if (diff.changeType === 'added') {
      return `New table with ${diff.localColumns?.length || 0} columns`;
    }
    if (diff.changeType === 'deleted') {
      return `Table will be removed (${diff.liveColumns?.length || 0} columns)`;
    }

    // Calculate differences for modified tables
    const localColNames = new Set(diff.localColumns?.map(c => c.name) || []);
    const liveColNames = new Set(diff.liveColumns?.map(c => c.name) || []);
    
    const addedColumns = diff.localColumns?.filter(c => !liveColNames.has(c.name)) || [];
    const removedColumns = diff.liveColumns?.filter(c => !localColNames.has(c.name)) || [];
    const commonColumns = diff.localColumns?.filter(c => liveColNames.has(c.name)) || [];
    
    // Check for type changes in common columns
    const modifiedColumns = commonColumns.filter(localCol => {
      const liveCol = diff.liveColumns?.find(c => c.name === localCol.name);
      return liveCol && (localCol.type !== liveCol.type || localCol.nullable !== liveCol.nullable);
    });

    const localIdxNames = new Set(diff.localIndexes?.map(i => i.name) || []);
    const liveIdxNames = new Set(diff.liveIndexes?.map(i => i.name) || []);
    const addedIndexes = diff.localIndexes?.filter(i => !liveIdxNames.has(i.name)) || [];
    const removedIndexes = diff.liveIndexes?.filter(i => !localIdxNames.has(i.name)) || [];

    const localFKNames = new Set(diff.localForeignKeys?.map(fk => fk.name) || []);
    const liveFKNames = new Set(diff.liveForeignKeys?.map(fk => fk.name) || []);
    const addedFKs = diff.localForeignKeys?.filter(fk => !liveFKNames.has(fk.name)) || [];
    const removedFKs = diff.liveForeignKeys?.filter(fk => !localFKNames.has(fk.name)) || [];

    const changes = [];
    if (addedColumns.length) changes.push(`+${addedColumns.length} column${addedColumns.length > 1 ? 's' : ''}`);
    if (removedColumns.length) changes.push(`-${removedColumns.length} column${removedColumns.length > 1 ? 's' : ''}`);
    if (modifiedColumns.length) changes.push(`~${modifiedColumns.length} modified`);
    if (addedIndexes.length) changes.push(`+${addedIndexes.length} index${addedIndexes.length > 1 ? 'es' : ''}`);
    if (removedIndexes.length) changes.push(`-${removedIndexes.length} index${removedIndexes.length > 1 ? 'es' : ''}`);
    if (addedFKs.length) changes.push(`+${addedFKs.length} FK${addedFKs.length > 1 ? 's' : ''}`);
    if (removedFKs.length) changes.push(`-${removedFKs.length} FK${removedFKs.length > 1 ? 's' : ''}`);

    return changes.length > 0 ? changes.join(', ') : 'No changes detected';
  };

  const renderDetailedDiff = (diff: TableDiff) => {
    const localColNames = new Set(diff.localColumns?.map(c => c.name) || []);
    const liveColNames = new Set(diff.liveColumns?.map(c => c.name) || []);
    
    const addedColumns = diff.localColumns?.filter(c => !liveColNames.has(c.name)) || [];
    const removedColumns = diff.liveColumns?.filter(c => !localColNames.has(c.name)) || [];
    const commonColumns = diff.localColumns?.filter(c => liveColNames.has(c.name)) || [];
    
    const modifiedColumns = commonColumns.filter(localCol => {
      const liveCol = diff.liveColumns?.find(c => c.name === localCol.name);
      return liveCol && (localCol.type !== liveCol.type || localCol.nullable !== liveCol.nullable);
    });

    const unchangedColumns = commonColumns.filter(localCol => {
      const liveCol = diff.liveColumns?.find(c => c.name === localCol.name);
      return liveCol && localCol.type === liveCol.type && localCol.nullable === liveCol.nullable;
    });

    const localIdxNames = new Set(diff.localIndexes?.map(i => i.name) || []);
    const liveIdxNames = new Set(diff.liveIndexes?.map(i => i.name) || []);
    const addedIndexes = diff.localIndexes?.filter(i => !liveIdxNames.has(i.name)) || [];
    const removedIndexes = diff.liveIndexes?.filter(i => !localIdxNames.has(i.name)) || [];
    const commonIndexes = diff.localIndexes?.filter(i => liveIdxNames.has(i.name)) || [];

    const localFKNames = new Set(diff.localForeignKeys?.map(fk => fk.name) || []);
    const liveFKNames = new Set(diff.liveForeignKeys?.map(fk => fk.name) || []);
    const addedFKs = diff.localForeignKeys?.filter(fk => !liveFKNames.has(fk.name)) || [];
    const removedFKs = diff.liveForeignKeys?.filter(fk => !localFKNames.has(fk.name)) || [];

    return (
      <div className="space-y-6">
        {/* Columns Section */}
        <div>
          <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <span>Columns</span>
            <Badge variant="outline" className="text-xs">
              {(diff.localColumns?.length || 0)} local / {(diff.liveColumns?.length || 0)} live
            </Badge>
          </h4>

          <div className="space-y-3">
            {/* Added Columns */}
            {addedColumns.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 mb-2">
                  <Plus className="h-4 w-4 text-chart-2" />
                  <span className="text-xs font-medium text-chart-2">Will be added to live ({addedColumns.length})</span>
                </div>
                {addedColumns.map((col) => (
                  <div key={col.name} className="ml-6 p-2 bg-chart-2/10 border border-chart-2/20 rounded text-xs font-mono flex items-center gap-2">
                    <span className="font-semibold">{col.name}</span>
                    <Badge variant="outline" className="text-xs bg-white">{col.type}</Badge>
                    {!col.nullable && <Badge variant="outline" className="text-xs bg-white">NOT NULL</Badge>}
                    {col.default && <span className="text-muted-foreground">default: {col.default}</span>}
                  </div>
                ))}
              </div>
            )}

            {/* Modified Columns */}
            {modifiedColumns.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="h-4 w-4 text-chart-4" />
                  <span className="text-xs font-medium text-chart-4">Modified in local ({modifiedColumns.length})</span>
                </div>
                {modifiedColumns.map((col) => {
                  const liveCol = diff.liveColumns?.find(c => c.name === col.name);
                  return (
                    <div key={col.name} className="ml-6 p-2 bg-chart-4/10 border border-chart-4/20 rounded text-xs font-mono space-y-1">
                      <div className="font-semibold">{col.name}</div>
                      <div className="flex items-center gap-2">
                        <span className="text-destructive line-through">{liveCol?.type}</span>
                        <span>→</span>
                        <span className="text-chart-2">{col.type}</span>
                      </div>
                      {col.nullable !== liveCol?.nullable && (
                        <div className="flex items-center gap-2">
                          <span className="text-destructive line-through">{liveCol?.nullable ? 'NULL' : 'NOT NULL'}</span>
                          <span>→</span>
                          <span className="text-chart-2">{col.nullable ? 'NULL' : 'NOT NULL'}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Removed Columns */}
            {removedColumns.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 mb-2">
                  <Minus className="h-4 w-4 text-destructive" />
                  <span className="text-xs font-medium text-destructive">Only in live (will NOT be removed) ({removedColumns.length})</span>
                </div>
                {removedColumns.map((col) => (
                  <div key={col.name} className="ml-6 p-2 bg-destructive/10 border border-destructive/20 rounded text-xs font-mono flex items-center gap-2 opacity-60">
                    <span className="font-semibold line-through">{col.name}</span>
                    <Badge variant="outline" className="text-xs">{col.type}</Badge>
                  </div>
                ))}
              </div>
            )}

            {/* Unchanged Columns */}
            {unchangedColumns.length > 0 && (
              <details className="mt-2">
                <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                  {unchangedColumns.length} unchanged column{unchangedColumns.length > 1 ? 's' : ''}
                </summary>
                <div className="mt-2 space-y-1 ml-6">
                  {unchangedColumns.map((col) => (
                    <div key={col.name} className="text-xs font-mono text-muted-foreground flex items-center gap-2">
                      <span>{col.name}</span>
                      <span className="text-xs">{col.type}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        </div>

        {/* Indexes Section */}
        {((diff.localIndexes?.length || 0) > 0 || (diff.liveIndexes?.length || 0) > 0) && (
          <div>
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <span>Indexes</span>
              <Badge variant="outline" className="text-xs">
                {(diff.localIndexes?.length || 0)} local / {(diff.liveIndexes?.length || 0)} live
              </Badge>
            </h4>

            <div className="space-y-3">
              {addedIndexes.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Plus className="h-4 w-4 text-chart-2" />
                    <span className="text-xs font-medium text-chart-2">New indexes ({addedIndexes.length})</span>
                  </div>
                  {addedIndexes.map((idx) => (
                    <div key={idx.name} className="ml-6 p-2 bg-chart-2/10 border border-chart-2/20 rounded text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold">{idx.name}</span>
                        {idx.primary && <Badge className="text-xs bg-purple-100 text-purple-800 border-purple-200">PRIMARY</Badge>}
                        {idx.unique && !idx.primary && <Badge className="text-xs bg-blue-100 text-blue-800 border-blue-200">UNIQUE</Badge>}
                      </div>
                      <div className="mt-1 text-muted-foreground">
                        Columns: {idx.columns.join(', ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {removedIndexes.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Minus className="h-4 w-4 text-destructive" />
                    <span className="text-xs font-medium text-destructive">Only in live ({removedIndexes.length})</span>
                  </div>
                  {removedIndexes.map((idx) => (
                    <div key={idx.name} className="ml-6 p-2 bg-destructive/10 border border-destructive/20 rounded text-xs opacity-60">
                      <span className="font-mono line-through">{idx.name}</span>
                      <span className="ml-2 text-muted-foreground">({idx.columns.join(', ')})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Foreign Keys Section */}
        {((diff.localForeignKeys?.length || 0) > 0 || (diff.liveForeignKeys?.length || 0) > 0) && (
          <div>
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <span>Foreign Keys</span>
              <Badge variant="outline" className="text-xs">
                {(diff.localForeignKeys?.length || 0)} local / {(diff.liveForeignKeys?.length || 0)} live
              </Badge>
            </h4>

            <div className="space-y-3">
              {addedFKs.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Plus className="h-4 w-4 text-chart-2" />
                    <span className="text-xs font-medium text-chart-2">New foreign keys ({addedFKs.length})</span>
                  </div>
                  {addedFKs.map((fk) => (
                    <div key={fk.name} className="ml-6 p-2 bg-chart-2/10 border border-chart-2/20 rounded text-xs">
                      <div className="font-mono font-semibold mb-1">{fk.name}</div>
                      <div className="text-muted-foreground">
                        {fk.column} → {fk.referencedTable}.{fk.referencedColumn}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {removedFKs.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Minus className="h-4 w-4 text-destructive" />
                    <span className="text-xs font-medium text-destructive">Only in live ({removedFKs.length})</span>
                  </div>
                  {removedFKs.map((fk) => (
                    <div key={fk.name} className="ml-6 p-2 bg-destructive/10 border border-destructive/20 rounded text-xs opacity-60">
                      <span className="font-mono line-through">{fk.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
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
            <TableHead className="min-w-[300px]">Changes Summary</TableHead>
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
                      disabled={diff.changeType === 'deleted'}
                    />
                  </TableCell>
                  <TableCell className="font-mono font-medium text-sm">
                    {diff.tableName}
                  </TableCell>
                  <TableCell>
                    {getChangeTypeBadge(diff.changeType)}
                  </TableCell>
                  <TableCell className="text-sm">
                    <span className="text-muted-foreground">{getChangeSummary(diff)}</span>
                  </TableCell>
                </TableRow>
                {isExpanded && (
                  <TableRow>
                    <TableCell colSpan={5} className="bg-muted/30 p-6">
                      {renderDetailedDiff(diff)}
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
