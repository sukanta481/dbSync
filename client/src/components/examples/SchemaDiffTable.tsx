import { SchemaDiffTable } from '../SchemaDiffTable';

export default function SchemaDiffTableExample() {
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

  return (
    <div className="max-w-7xl mx-auto p-6">
      <SchemaDiffTable
        diffs={mockDiffs}
        onSelectionChange={(tables) => console.log('Selected tables:', tables)}
      />
    </div>
  );
}
