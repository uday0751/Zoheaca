import mongoose from 'mongoose';

// Allow up to 5 minutes for operations to be buffered (covers MongoMemoryServer download)
mongoose.set('bufferTimeoutMS', 300000);

export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/zoheaca';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    console.log('MongoDB connected to local instance:', uri);
    return;
  } catch (err) {
    if (process.env.NODE_ENV === 'production') {
      console.error('Failed to connect to MongoDB in production. Refusing to start on an ephemeral in-memory DB.', err);
      throw err;
    }
    console.log('Local MongoDB connection failed. Starting embedded in-memory MongoDB fallback (development only)...');
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create({
        instance: { dbName: 'zoheaca' },
        binary: { version: '6.0.14' },
      });
      const memUri = mongod.getUri();
      await mongoose.connect(memUri);
      console.log('In-memory MongoDB connected successfully at:', memUri);
    } catch (memErr) {
      console.error('Failed to start in-memory MongoDB', memErr);
      throw err;
    }
  }
}








