import { ConnectionCard } from '../ConnectionCard';

export default function ConnectionCardExample() {
  return (
    <div className="grid md:grid-cols-2 gap-6 max-w-7xl mx-auto p-6">
      <ConnectionCard
        title="Local Database"
        description="Your development database"
        isLocal={true}
        defaultValues={{
          name: "Local Development",
          type: "postgresql",
          host: "localhost",
          port: "5432",
          database: "myapp_dev",
          username: "postgres",
        }}
        onSave={(data) => console.log('Local connection saved:', data)}
      />
      <ConnectionCard
        title="Live Database"
        description="Your production database"
        isLocal={false}
        defaultValues={{
          name: "Production Server",
          type: "postgresql",
          host: "prod.example.com",
          port: "5432",
          database: "myapp_prod",
          username: "prod_user",
        }}
        onSave={(data) => console.log('Live connection saved:', data)}
      />
    </div>
  );
}
