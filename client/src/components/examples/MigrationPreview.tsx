import { MigrationPreview } from '../MigrationPreview';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

export default function MigrationPreviewExample() {
  const [open, setOpen] = useState(false);

  const mockSql = `-- Add avatar_url column to users table
ALTER TABLE users ADD COLUMN avatar_url TEXT;

-- Create new posts table
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  content TEXT,
  user_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Drop sessions table
DROP TABLE sessions;`;

  return (
    <div className="p-6 flex items-center justify-center">
      <Button onClick={() => setOpen(true)} data-testid="button-open-preview">
        Open Migration Preview
      </Button>
      <MigrationPreview
        open={open}
        onOpenChange={setOpen}
        sql={mockSql}
        affectedTables={['users', 'posts', 'sessions']}
        hasDestructive={true}
        onExecute={() => console.log('Migration executed')}
      />
    </div>
  );
}
