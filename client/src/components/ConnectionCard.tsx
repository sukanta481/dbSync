import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Database, CheckCircle2, XCircle, Loader2, AlertCircle, Info } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useState } from "react";

interface ConnectionCardProps {
  title: string;
  description: string;
  isLocal?: boolean;
  onSave?: (data: ConnectionFormData) => void;
  defaultValues?: Partial<ConnectionFormData>;
}

export interface ConnectionFormData {
  name: string;
  type: string;
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
}

export function ConnectionCard({ title, description, isLocal = false, onSave, defaultValues }: ConnectionCardProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formData, setFormData] = useState<ConnectionFormData>({
    name: defaultValues?.name || "",
    type: defaultValues?.type || "postgresql",
    host: defaultValues?.host || "",
    port: defaultValues?.port || "5432",
    database: defaultValues?.database || "",
    username: defaultValues?.username || "",
    password: defaultValues?.password || "",
  });

  const handleTest = () => {
    setIsTesting(true);
    setErrorMessage(null);
    (async () => {
      try {
        const res = await apiRequest('POST', '/api/connections/test', formData);
        const result = await res.json();
        if (result.ok) {
          setIsConnected(true);
          setErrorMessage(null);
        } else {
          setIsConnected(false);
          setErrorMessage(result.error || 'Connection test failed');
        }
      } catch (e: any) {
        console.error('Test connection failed', e);
        setIsConnected(false);
        setErrorMessage(e.message || 'Connection test failed');
      } finally {
        setIsTesting(false);
      }
    })();
  };

  const handleSave = () => {
    (async () => {
      try {
        const res = await apiRequest('POST', '/api/connections', formData);
        const saved = await res.json();
        onSave?.(formData);
        console.log('Connection saved:', saved);
        setIsConnected(true);
        setErrorMessage(null);
      } catch (e: any) {
        console.error('Save failed', e);
        setErrorMessage(e.message || 'Failed to save connection');
      }
    })();
  };

  const updateField = (field: keyof ConnectionFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setIsConnected(false);
    setErrorMessage(null);
    
    // Auto-update port when database type changes
    if (field === 'type') {
      const defaultPort = value === 'mysql' ? '3306' : '5432';
      setFormData(prev => ({ ...prev, [field]: value, port: defaultPort }));
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-muted-foreground" />
          <div>
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription className="text-xs mt-1">{description}</CardDescription>
          </div>
        </div>
        {isConnected ? (
          <div className="flex items-center gap-1 text-xs text-chart-2">
            <CheckCircle2 className="h-4 w-4" />
            <span className="font-medium">Connected</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <XCircle className="h-4 w-4" />
            <span>Disconnected</span>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        {formData.type === 'mysql' && !isLocal && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>Hostinger MySQL Tips:</strong><br/>
              • Default port: <strong>3306</strong><br/>
              • Username format: <code>u123456789_user</code><br/>
              • Enable "Remote MySQL" in Hostinger control panel<br/>
              • Add your IP to the whitelist
            </AlertDescription>
          </Alert>
        )}
        
        <div className="space-y-4">
          <div>
            <Label htmlFor={`name-${isLocal ? 'local' : 'live'}`} className="text-sm font-medium">Connection Name</Label>
            <Input
              id={`name-${isLocal ? 'local' : 'live'}`}
              data-testid={`input-connection-name-${isLocal ? 'local' : 'live'}`}
              value={formData.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="My Database"
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor={`type-${isLocal ? 'local' : 'live'}`} className="text-sm font-medium">Database Type</Label>
            <Select value={formData.type} onValueChange={(value) => updateField('type', value)}>
              <SelectTrigger data-testid={`select-db-type-${isLocal ? 'local' : 'live'}`} className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="postgresql">PostgreSQL</SelectItem>
                <SelectItem value="mysql">MySQL</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor={`host-${isLocal ? 'local' : 'live'}`} className="text-sm font-medium">Host</Label>
              <Input
                id={`host-${isLocal ? 'local' : 'live'}`}
                data-testid={`input-host-${isLocal ? 'local' : 'live'}`}
                value={formData.host}
                onChange={(e) => updateField('host', e.target.value)}
                placeholder="localhost"
                className="mt-1.5 font-mono text-sm"
              />
            </div>
            <div>
              <Label htmlFor={`port-${isLocal ? 'local' : 'live'}`} className="text-sm font-medium">Port</Label>
              <Input
                id={`port-${isLocal ? 'local' : 'live'}`}
                data-testid={`input-port-${isLocal ? 'local' : 'live'}`}
                value={formData.port}
                onChange={(e) => updateField('port', e.target.value)}
                placeholder="5432"
                className="mt-1.5 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <Label htmlFor={`database-${isLocal ? 'local' : 'live'}`} className="text-sm font-medium">Database Name</Label>
            <Input
              id={`database-${isLocal ? 'local' : 'live'}`}
              data-testid={`input-database-${isLocal ? 'local' : 'live'}`}
              value={formData.database}
              onChange={(e) => updateField('database', e.target.value)}
              placeholder="myapp_db"
              className="mt-1.5 font-mono text-sm"
            />
          </div>

          <div>
            <Label htmlFor={`username-${isLocal ? 'local' : 'live'}`} className="text-sm font-medium">Username</Label>
            <Input
              id={`username-${isLocal ? 'local' : 'live'}`}
              data-testid={`input-username-${isLocal ? 'local' : 'live'}`}
              value={formData.username}
              onChange={(e) => updateField('username', e.target.value)}
              placeholder="postgres"
              className="mt-1.5 font-mono text-sm"
            />
          </div>

          <div>
            <Label htmlFor={`password-${isLocal ? 'local' : 'live'}`} className="text-sm font-medium">Password</Label>
            <Input
              id={`password-${isLocal ? 'local' : 'live'}`}
              data-testid={`input-password-${isLocal ? 'local' : 'live'}`}
              type="password"
              value={formData.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 font-mono text-sm"
            />
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            onClick={handleTest}
            disabled={isTesting}
            data-testid={`button-test-connection-${isLocal ? 'local' : 'live'}`}
            className="flex-1"
          >
            {isTesting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Testing...
              </>
            ) : (
              'Test Connection'
            )}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!isConnected}
            data-testid={`button-save-connection-${isLocal ? 'local' : 'live'}`}
            className="flex-1"
          >
            Save Connection
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
