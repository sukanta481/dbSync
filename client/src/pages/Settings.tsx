import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const [autoBackup, setAutoBackup] = useState(true);
  const [confirmDestructive, setConfirmDestructive] = useState(true);
  const [maxRetries, setMaxRetries] = useState("3");
  const { toast } = useToast();

  const handleSave = () => {
    toast({
      title: "Settings saved",
      description: "Your preferences have been updated successfully.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Configure migration tool preferences
        </p>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Migration Preferences</CardTitle>
            <CardDescription>Control how migrations are executed</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="auto-backup" className="text-sm font-medium">
                  Automatic Backups
                </Label>
                <p className="text-xs text-muted-foreground">
                  Create backup before each migration
                </p>
              </div>
              <Switch
                id="auto-backup"
                checked={autoBackup}
                onCheckedChange={setAutoBackup}
                data-testid="switch-auto-backup"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="confirm-destructive" className="text-sm font-medium">
                  Confirm Destructive Changes
                </Label>
                <p className="text-xs text-muted-foreground">
                  Show warning for DROP and DELETE operations
                </p>
              </div>
              <Switch
                id="confirm-destructive"
                checked={confirmDestructive}
                onCheckedChange={setConfirmDestructive}
                data-testid="switch-confirm-destructive"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="max-retries" className="text-sm font-medium">
                Maximum Retry Attempts
              </Label>
              <Select value={maxRetries} onValueChange={setMaxRetries}>
                <SelectTrigger id="max-retries" data-testid="select-max-retries">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 attempt</SelectItem>
                  <SelectItem value="3">3 attempts</SelectItem>
                  <SelectItem value="5">5 attempts</SelectItem>
                  <SelectItem value="10">10 attempts</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="timeout" className="text-sm font-medium">
                Connection Timeout (seconds)
              </Label>
              <Input
                id="timeout"
                type="number"
                defaultValue="30"
                data-testid="input-timeout"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">API Integration</CardTitle>
            <CardDescription>Settings for using this tool in your applications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="api-endpoint" className="text-sm font-medium">
                API Endpoint
              </Label>
              <div className="flex gap-2">
                <Input
                  id="api-endpoint"
                  value="https://api.dbsync.local/v1"
                  readOnly
                  className="font-mono text-sm"
                  data-testid="input-api-endpoint"
                />
                <Button variant="outline" onClick={() => {
                  navigator.clipboard.writeText('https://api.dbsync.local/v1');
                  toast({ title: "Copied!", description: "API endpoint copied to clipboard." });
                }}>
                  Copy
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="api-key" className="text-sm font-medium">
                API Key
              </Label>
              <div className="flex gap-2">
                <Input
                  id="api-key"
                  value="sk_test_************************"
                  readOnly
                  className="font-mono text-sm"
                  data-testid="input-api-key"
                />
                <Button variant="outline">Regenerate</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={handleSave} data-testid="button-save-settings">
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  );
}
