const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

dotenv.config();

const MOCK_USERS = [
  {
    username: 'demo_athlete',
    email: 'athlete@example.com',
    full_name: 'Demo Athlete',
    role: 'athlete',
    bio: 'Professional Athlete | Cricket | Football',
    avatar: 'https://github.com/shadcn.png',
    password: 'demo123'
  },
  {
    username: 'demo_scout',
    email: 'scout@example.com',
    full_name: 'Demo Scout',
    role: 'scout',
    bio: 'Talent Scout looking for next big star',
    avatar: 'https://github.com/shadcn.png',
    password: 'demo123'
  },
  {
    username: 'demo_fan',
    email: 'fan@example.com',
    full_name: 'Demo Fan',
    role: 'fan',
    bio: 'Sports Enthusiast',
    avatar: 'https://github.com/shadcn.png',
    password: 'demo123'
  }
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing users with these usernames/emails to avoid duplicates
    for (const user of MOCK_USERS) {
      await User.deleteOne({ email: user.email });
      await User.deleteOne({ username: user.username });
    }

    for (const userData of MOCK_USERS) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(userData.password, salt);

      const user = new User({
        ...userData,
        password: hashedPassword
      });

      await user.save();
      console.log(`User ${user.username} created`);
    }

    console.log('Database seeded successfully');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding database:', err);
    process.exit(1);
  }
};

seedDB();
