import { MigrationHistory } from '../MigrationHistory';

export default function MigrationHistoryExample() {
  const mockMigrations = [
    {
      id: '1',
      timestamp: '2025-11-07 10:30:45',
      affectedTables: ['users', 'posts'],
      status: 'success' as const,
      sql: `ALTER TABLE users ADD COLUMN avatar_url TEXT;\n\nCREATE TABLE posts (\n  id UUID PRIMARY KEY,\n  title VARCHAR(255) NOT NULL,\n  user_id UUID REFERENCES users(id)\n);`,
      canRollback: true,
    },
    {
      id: '2',
      timestamp: '2025-11-06 14:22:10',
      affectedTables: ['comments'],
      status: 'success' as const,
      sql: `CREATE TABLE comments (\n  id UUID PRIMARY KEY,\n  content TEXT NOT NULL,\n  post_id UUID REFERENCES posts(id)\n);`,
      canRollback: true,
    },
    {
      id: '3',
      timestamp: '2025-11-05 09:15:33',
      affectedTables: ['users'],
      status: 'failed' as const,
      sql: `ALTER TABLE users ADD COLUMN email_verified BOOLEAN;`,
      canRollback: false,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h2 className="text-lg font-semibold mb-4">Migration History</h2>
      <MigrationHistory
        migrations={mockMigrations}
        onRollback={(id) => console.log('Rollback migration:', id)}
      />
    </div>
  );
}
