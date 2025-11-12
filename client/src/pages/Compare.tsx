import { SchemaDiffTable } from "@/components/SchemaDiffTable";
import { DataTransfer } from "@/components/DataTransfer";
import { MigrationPreview } from "@/components/MigrationPreview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RefreshCw, AlertCircle, Database } from "lucide-react";
import { useState, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";

interface Connection {
  id: string;
  name: string;
  type: string;
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
}

export default function Compare() {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedTables, setSelectedTables] = useState<string[]>([]);
  const [diffs, setDiffs] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [sqlPreview, setSqlPreview] = useState('');
  const [hasDestructive, setHasDestructive] = useState(false);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [localConnectionId, setLocalConnectionId] = useState<string>('');
  const [liveConnectionId, setLiveConnectionId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConnections = async () => {
    try {
      const res = await apiRequest('GET', '/api/connections');
      const conns = await res.json();
      setConnections(conns);
    } catch (e) {
      console.error('Failed to load connections', e);
      setError('Failed to load connections');
    }
  };

  const loadCompare = async () => {
    if (!localConnectionId || !liveConnectionId) {
      setError('Please select both local and live connections');
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const localConn = connections.find(c => c.id === localConnectionId);
      const liveConn = connections.find(c => c.id === liveConnectionId);

      if (!localConn || !liveConn) {
        setError('Selected connections not found');
        return;
      }

      const res = await apiRequest('POST', '/api/compare', { 
        local: localConn, 
        live: liveConn 
      });
      const json = await res.json();
      setDiffs(json.diffs || []);
      // build tables list for DataTransfer
      setTables((json.diffs || []).map((d: any) => ({ name: d.tableName, rowCount: Math.floor(Math.random() * 10000) })));
      setSelectedTables((json.diffs || []).filter((d: any) => d.selected).map((d: any) => d.tableName));
    } catch (e: any) {
      console.error('Failed to load compare', e);
      setError(e.message || 'Failed to compare schemas');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConnections();
  }, []);

  const addedCount = diffs.filter(d => d.changeType === 'added').length;
  const modifiedCount = diffs.filter(d => d.changeType === 'modified' && d.selected).length;
  const deletedCount = diffs.filter(d => d.changeType === 'deleted').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Schema Comparison</h1>
          <p className="text-muted-foreground mt-1">
            Compare local and live database schemas
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Database className="h-5 w-5" />
            Select Connections to Compare
          </CardTitle>
          <CardDescription>
            Choose which databases you want to compare
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="local-connection">Local Database</Label>
              <Select value={localConnectionId} onValueChange={setLocalConnectionId}>
                <SelectTrigger id="local-connection">
                  <SelectValue placeholder="Select local database" />
                </SelectTrigger>
                <SelectContent>
                  {connections.map(conn => (
                    <SelectItem key={conn.id} value={conn.id}>
                      {conn.name} ({conn.database})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="live-connection">Live Database</Label>
              <Select value={liveConnectionId} onValueChange={setLiveConnectionId}>
                <SelectTrigger id="live-connection">
                  <SelectValue placeholder="Select live database" />
                </SelectTrigger>
                <SelectContent>
                  {connections.map(conn => (
                    <SelectItem key={conn.id} value={conn.id}>
                      {conn.name} ({conn.database})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button 
            onClick={loadCompare} 
            disabled={!localConnectionId || !liveConnectionId || isLoading}
            className="w-full"
          >
            {isLoading ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Comparing Schemas...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Compare Schemas
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {diffs.length > 0 && (
        <>
          <div className="flex items-center gap-2">
            {addedCount > 0 && (
              <Badge variant="outline" className="bg-chart-2/10 text-chart-2 border-chart-2/20">
                {addedCount} Added
              </Badge>
            )}
            {modifiedCount > 0 && (
              <Badge variant="outline" className="bg-chart-4/10 text-chart-4 border-chart-4/20">
                {modifiedCount} Modified
              </Badge>
            )}
            {deletedCount > 0 && (
              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
                {deletedCount} Deleted
              </Badge>
            )}
          </div>

          <SchemaDiffTable
            diffs={diffs}
            onSelectionChange={setSelectedTables}
          />

          <div className="grid md:grid-cols-2 gap-6">
            <DataTransfer 
              tables={tables}
              localConnectionId={localConnectionId}
              liveConnectionId={liveConnectionId}
            />
          </div>

          <div className="flex justify-end">
            <Button
              size="lg"
              onClick={async () => {
                try {
                  const localConn = connections.find(c => c.id === localConnectionId);
                  const liveConn = connections.find(c => c.id === liveConnectionId);
                  const res = await apiRequest('POST', '/api/preview', { 
                    selectedTables,
                    local: localConn,
                    live: liveConn
                  });
                  const json = await res.json();
                  setSqlPreview(json.sql || '');
                  setHasDestructive(!!json.hasDestructive);
                  setPreviewOpen(true);
                } catch (e) {
                  console.error('Preview failed', e);
                }
              }}
              disabled={selectedTables.length === 0}
              data-testid="button-preview-migration"
            >
              Preview Migration ({selectedTables.length} {selectedTables.length === 1 ? 'table' : 'tables'})
            </Button>
          </div>
        </>
      )}

      <MigrationPreview
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        sql={sqlPreview}
        affectedTables={selectedTables}
        hasDestructive={hasDestructive}
        onExecute={async () => {
          try {
            await apiRequest('POST', '/api/migrate', { 
              localConnectionId, 
              liveConnectionId, 
              sql: sqlPreview, 
              affectedTables: selectedTables 
            });
            await loadCompare();
          } catch (e) {
            console.error('Migration failed', e);
          }
        }}
      />
    </div>
  );
}
