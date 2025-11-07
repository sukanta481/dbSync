import { SchemaDiffTable } from "@/components/SchemaDiffTable";
import { DataTransfer } from "@/components/DataTransfer";
import { MigrationPreview } from "@/components/MigrationPreview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

export default function Compare() {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedTables, setSelectedTables] = useState<string[]>(['users', 'posts']);

  const mockDiffs = [
    {
      tableName: 'users',
      changeType: 'modified' as const,
      selected: true,
      localColumns: [
        { name: 'id', type: 'uuid', nullable: false },
        { name: 'email', type: 'varchar(255)', nullable: false },
        { name: 'created_at', type: 'timestamp', nullable: false },
        { name: 'avatar_url', type: 'text', nullable: true },
      ],
      liveColumns: [
        { name: 'id', type: 'uuid', nullable: false },
        { name: 'email', type: 'varchar(255)', nullable: false },
        { name: 'created_at', type: 'timestamp', nullable: false },
      ],
    },
    {
      tableName: 'posts',
      changeType: 'added' as const,
      selected: true,
      localColumns: [
        { name: 'id', type: 'uuid', nullable: false },
        { name: 'title', type: 'varchar(255)', nullable: false },
        { name: 'content', type: 'text', nullable: true },
        { name: 'user_id', type: 'uuid', nullable: false },
      ],
    },
    {
      tableName: 'sessions',
      changeType: 'deleted' as const,
      selected: false,
      liveColumns: [
        { name: 'id', type: 'varchar(128)', nullable: false },
        { name: 'expires', type: 'timestamp', nullable: false },
        { name: 'data', type: 'text', nullable: true },
      ],
    },
  ];

  const mockTables = [
    { name: 'users', rowCount: 1250 },
    { name: 'posts', rowCount: 4820 },
    { name: 'comments', rowCount: 12340 },
  ];

  const mockSql = `-- Add avatar_url column to users table
ALTER TABLE users ADD COLUMN avatar_url TEXT;

-- Create new posts table
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  content TEXT,
  user_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Schema Comparison</h1>
          <p className="text-muted-foreground mt-1">
            Compare local and live database schemas
          </p>
        </div>
        <Button variant="outline" data-testid="button-refresh-comparison">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="outline" className="bg-chart-2/10 text-chart-2 border-chart-2/20">
          2 Added
        </Badge>
        <Badge variant="outline" className="bg-chart-4/10 text-chart-4 border-chart-4/20">
          1 Modified
        </Badge>
        <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
          1 Deleted
        </Badge>
      </div>

      <SchemaDiffTable
        diffs={mockDiffs}
        onSelectionChange={setSelectedTables}
      />

      <div className="grid md:grid-cols-2 gap-6">
        <DataTransfer tables={mockTables} />
      </div>

      <div className="flex justify-end">
        <Button
          size="lg"
          onClick={() => setPreviewOpen(true)}
          disabled={selectedTables.length === 0}
          data-testid="button-preview-migration"
        >
          Preview Migration ({selectedTables.length} {selectedTables.length === 1 ? 'table' : 'tables'})
        </Button>
      </div>

      <MigrationPreview
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        sql={mockSql}
        affectedTables={selectedTables}
        hasDestructive={true}
      />
    </div>
  );
}
