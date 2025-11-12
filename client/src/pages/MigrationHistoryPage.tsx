import { MigrationHistory } from "@/components/MigrationHistory";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Download, AlertCircle, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";

export default function MigrationHistoryPage() {
  const [migrations, setMigrations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMigrations = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiRequest('GET', '/api/migrations');
      const data = await res.json();
      
      // Transform API data to component format
      const formatted = data.map((m: any) => ({
        id: m.id,
        timestamp: new Date(m.executedAt).toLocaleString(),
        affectedTables: Array.isArray(m.affectedTables) ? m.affectedTables : [],
        status: m.status,
        sql: m.sql,
        error: m.error,
        canRollback: m.status === 'success',
      }));
      
      setMigrations(formatted);
    } catch (e: any) {
      console.error('Failed to load migrations:', e);
      setError(e.message || 'Failed to load migration history');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMigrations();
  }, []);

  const handleRollback = async (id: string) => {
    try {
      const res = await apiRequest('POST', `/api/migrations/${id}/rollback`, {});
      if (res.ok) {
        await loadMigrations(); // Reload after rollback
      }
    } catch (e: any) {
      console.error('Rollback failed:', e);
      setError(e.message || 'Rollback failed');
    }
  };

  const handleExport = () => {
    try {
      // Generate CSV content
      const csvContent = migrations.map(m => {
        const tables = Array.isArray(m.affectedTables) ? m.affectedTables.join(', ') : '';
        const sql = m.sql.replace(/"/g, '""'); // Escape quotes
        return `"${m.timestamp}","${m.status}","${tables}","${sql}"`;
      }).join('\n');
      
      const header = '"Timestamp","Status","Affected Tables","SQL"\n';
      const blob = new Blob([header + csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `migration-history-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e: any) {
      console.error('Export failed:', e);
      setError('Failed to export history');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Migration History</h1>
          <p className="text-muted-foreground mt-1">
            View and manage past database migrations
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleExport}
          disabled={migrations.length === 0}
          data-testid="button-export-history"
        >
          <Download className="mr-2 h-4 w-4" />
          Export History
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <MigrationHistory
          migrations={migrations}
          onRollback={handleRollback}
        />
      )}
    </div>
  );
}
