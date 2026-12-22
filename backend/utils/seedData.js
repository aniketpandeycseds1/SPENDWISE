const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { seedDemoUserData } = require('./seedHelper');

dotenv.config();

const runSeed = async () => {
  try {
    await connectDB();
    const user = await seedDemoUserData(null, true);
    console.log('--------------------------------------------------');
    console.log('SpendWise Demo Data Seeded Successfully!');
    console.log(`Demo Account Email: ${user.email}`);
    console.log('Demo Password:      Demo@1234');
    console.log('--------------------------------------------------');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding demo data:', error);
    process.exit(1);
  }
};

runSeed();
