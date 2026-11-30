import { MongoClient, MongoClientOptions } from 'mongodb';
import { after } from 'next/server';

const uri = process.env.MONGODB_URI;
const options: MongoClientOptions = {
  appName: "pluralbuddy",
};

let client: MongoClient = new MongoClient(uri ?? '', options);
let clientPromise: Promise<MongoClient> = client.connect();

after(async () => { await client.close() })

// Export a module-scoped MongoClient promise. By doing this in a
// separate module, the client can be shared across functions.
export default clientPromise; 