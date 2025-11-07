import { ConnectionCard } from "@/components/ConnectionCard";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

export default function Connections() {
  const [localSaved, setLocalSaved] = useState(false);
  const [liveSaved, setLiveSaved] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Database Connections</h1>
        <p className="text-muted-foreground mt-1">
          Configure your local and live database connections
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <ConnectionCard
          title="Local Database"
          description="Your development database"
          isLocal={true}
          onSave={() => setLocalSaved(true)}
        />
        <ConnectionCard
          title="Live Database"
          description="Your production database"
          isLocal={false}
          onSave={() => setLiveSaved(true)}
        />
      </div>

      {localSaved && liveSaved && (
        <div className="flex justify-end">
          <Button size="lg" data-testid="button-continue-to-compare">
            Continue to Schema Comparison
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
