import { DataTransfer } from '../DataTransfer';

export default function DataTransferExample() {
  const mockTables = [
    { name: 'users', rowCount: 1250 },
    { name: 'posts', rowCount: 4820 },
    { name: 'comments', rowCount: 12340 },
    { name: 'categories', rowCount: 45 },
  ];

  return (
    <div className="max-w-2xl mx-auto p-6">
      <DataTransfer
        tables={mockTables}
        onTransfer={(tables) => console.log('Transferring data for tables:', tables)}
      />
    </div>
  );
}
