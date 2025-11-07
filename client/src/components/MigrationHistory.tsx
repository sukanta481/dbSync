import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, CheckCircle2, XCircle, ChevronDown, ChevronRight, RotateCcw } from "lucide-react";
import { useState } from "react";

interface MigrationRecord {
  id: string;
  timestamp: string;
  affectedTables: string[];
  status: 'success' | 'failed';
  sql: string;
  canRollback?: boolean;
}

interface MigrationHistoryProps {
  migrations: MigrationRecord[];
  onRollback?: (id: string) => void;
}

export function MigrationHistory({ migrations, onRollback }: MigrationHistoryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="space-y-3">
      {migrations.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No migrations yet</p>
          </CardContent>
        </Card>
      ) : (
        migrations.map((migration, index) => {
          const isExpanded = expandedId === migration.id;
          const isLast = index === migrations.length - 1;

          return (
            <div key={migration.id} className="relative">
              {!isLast && (
                <div className="absolute left-5 top-12 bottom-0 w-px bg-border" />
              )}
              <Card className="relative">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-0.5">
                      {migration.status === 'success' ? (
                        <CheckCircle2 className="h-5 w-5 text-chart-2" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-sm font-medium">
                          {migration.status === 'success' ? 'Migration Successful' : 'Migration Failed'}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {migration.affectedTables.length} {migration.affectedTables.length === 1 ? 'table' : 'tables'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">{migration.timestamp}</p>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {migration.affectedTables.map((table) => (
                          <Badge key={table} variant="secondary" className="text-xs font-mono">
                            {table}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleExpand(migration.id)}
                          data-testid={`button-toggle-${migration.id}`}
                        >
                          {isExpanded ? (
                            <>
                              <ChevronDown className="h-3 w-3 mr-1.5" />
                              Hide SQL
                            </>
                          ) : (
                            <>
                              <ChevronRight className="h-3 w-3 mr-1.5" />
                              View SQL
                            </>
                          )}
                        </Button>
                        {migration.canRollback && migration.status === 'success' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onRollback?.(migration.id)}
                            data-testid={`button-rollback-${migration.id}`}
                          >
                            <RotateCcw className="h-3 w-3 mr-1.5" />
                            Rollback
                          </Button>
                        )}
                      </div>
                      {isExpanded && (
                        <div className="mt-3">
                          <ScrollArea className="h-32 rounded-md border bg-muted/30">
                            <pre className="p-3 text-xs font-mono">
                              {migration.sql}
                            </pre>
                          </ScrollArea>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })
      )}
    </div>
  );
}
