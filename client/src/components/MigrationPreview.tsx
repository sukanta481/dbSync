import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Copy, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface MigrationPreviewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sql: string;
  affectedTables: string[];
  hasDestructive?: boolean;
  onExecute?: () => void;
}

export function MigrationPreview({
  open,
  onOpenChange,
  sql,
  affectedTables,
  hasDestructive = false,
  onExecute,
}: MigrationPreviewProps) {
  const [isExecuting, setIsExecuting] = useState(false);
  const { toast } = useToast();

  const handleCopy = () => {
    navigator.clipboard.writeText(sql);
    toast({
      title: "Copied to clipboard",
      description: "SQL migration has been copied to your clipboard.",
    });
  };

  const handleExecute = () => {
    setIsExecuting(true);
    setTimeout(() => {
      setIsExecuting(false);
      onExecute?.();
      onOpenChange(false);
      toast({
        title: "Migration executed",
        description: `Successfully migrated ${affectedTables.length} table(s).`,
      });
    }, 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Migration Preview
            <Badge variant="outline" data-testid="badge-affected-tables">
              {affectedTables.length} {affectedTables.length === 1 ? 'table' : 'tables'}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Review the SQL that will be executed on your live database
          </DialogDescription>
        </DialogHeader>

        {hasDestructive && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 flex gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-destructive">Warning: Destructive Changes</p>
              <p className="text-muted-foreground mt-1">
                This migration contains operations that may result in data loss. Please review carefully.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold">Affected Tables</h4>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              data-testid="button-copy-sql"
            >
              <Copy className="h-3 w-3 mr-1.5" />
              Copy SQL
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {affectedTables.map((table) => (
              <Badge key={table} variant="secondary" className="font-mono text-xs">
                {table}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-2">SQL Preview</h4>
          <ScrollArea className="h-64 rounded-md border bg-muted/30">
            <pre className="p-4 text-xs font-mono" data-testid="text-sql-preview">
              {sql}
            </pre>
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="button-cancel-migration"
          >
            Cancel
          </Button>
          <Button
            variant={hasDestructive ? "destructive" : "default"}
            onClick={handleExecute}
            disabled={isExecuting}
            data-testid="button-execute-migration"
          >
            {isExecuting ? 'Executing...' : 'Execute Migration'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
