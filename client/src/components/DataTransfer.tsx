import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, AlertTriangle, Database } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface TableData {
  name: string;
  rowCount: number;
}

interface DataTransferProps {
  tables: TableData[];
  onTransfer?: (selectedTables: string[]) => void;
  localConnectionId?: string;
  liveConnectionId?: string;
}

export function DataTransfer({ tables, onTransfer, localConnectionId, liveConnectionId }: DataTransferProps) {
  const [selectedTables, setSelectedTables] = useState<Set<string>>(new Set());
  const [isTransferring, setIsTransferring] = useState(false);
  const { toast } = useToast();

  const toggleTable = (tableName: string) => {
    setSelectedTables(prev => {
      const next = new Set(prev);
      if (next.has(tableName)) {
        next.delete(tableName);
      } else {
        next.add(tableName);
      }
      return next;
    });
  };

  const handleTransfer = async () => {
    if (selectedTables.size === 0) {
      toast({
        title: "No tables selected",
        description: "Please select at least one table to transfer.",
        variant: "destructive",
      });
      return;
    }

    if (!localConnectionId || !liveConnectionId) {
      toast({
        title: "Connection error",
        description: "Please select both local and live connections.",
        variant: "destructive",
      });
      return;
    }

    setIsTransferring(true);
    try {
      const res = await fetch('/api/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          localConnectionId,
          liveConnectionId,
          tables: Array.from(selectedTables),
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Transfer failed');
      }

      onTransfer?.(Array.from(selectedTables));
      toast({
        title: "Data transfer complete",
        description: result.message || `Successfully transferred data from ${selectedTables.size} table(s).`,
      });
      setSelectedTables(new Set());
    } catch (error: any) {
      console.error('Transfer failed:', error);
      toast({
        title: "Transfer failed",
        description: error.message || "Failed to transfer data",
        variant: "destructive",
      });
    } finally {
      setIsTransferring(false);
    }
  };

  const totalRows = Array.from(selectedTables).reduce((sum, tableName) => {
    const table = tables.find(t => t.name === tableName);
    return sum + (table?.rowCount || 0);
  }, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Data Transfer
        </CardTitle>
        <CardDescription>
          Transfer data from local to live database (optional)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 flex gap-2">
          <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-destructive">Warning</p>
            <p className="text-muted-foreground mt-1">
              Data transfer will overwrite existing data in the live database. Use with caution.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {tables.map((table) => (
            <div
              key={table.name}
              className="flex items-center justify-between p-3 border rounded-md hover-elevate"
              data-testid={`row-table-data-${table.name}`}
            >
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={selectedTables.has(table.name)}
                  onCheckedChange={() => toggleTable(table.name)}
                  data-testid={`checkbox-table-${table.name}`}
                />
                <div>
                  <p className="font-mono text-sm font-medium">{table.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {table.rowCount.toLocaleString()} rows
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </div>
          ))}
        </div>

        {selectedTables.size > 0 && (
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
            <div className="text-sm">
              <span className="font-medium">{selectedTables.size} tables selected</span>
              <span className="text-muted-foreground ml-2">
                ({totalRows.toLocaleString()} total rows)
              </span>
            </div>
            <Badge variant="outline">{totalRows.toLocaleString()} rows</Badge>
          </div>
        )}

        <Button
          onClick={handleTransfer}
          disabled={selectedTables.size === 0 || isTransferring}
          className="w-full"
          data-testid="button-start-transfer"
        >
          {isTransferring ? 'Transferring...' : `Transfer Data (${selectedTables.size} tables)`}
        </Button>
      </CardContent>
    </Card>
  );
}
