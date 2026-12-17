// Fills the database with demo users and events.
//   npm run seed    -> adds demo data only if the database is empty
//   npm run reset   -> deletes everything and starts again
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { db, get, run } from './db.js';

type SeedEvent = {
  title: string;
  description: string;
  category: string;
  inDays: number;
  hourUtc: number;
  venueName: string;
  latitude: number;
  longitude: number;
  price: number;
  audio?: number; // SoundHelix sample song number
};

const EVENTS: SeedEvent[] = [
  { title: 'Buea Jazz Night', description: 'Live jazz with local bands and a special guest from Douala. Food and drinks on site.', category: 'music', inDays: 2, hourUtc: 18, venueName: 'Mountain Hotel, Buea', latitude: 4.1527, longitude: 9.241, price: 3000, audio: 1 },
  { title: 'UB Developers Meetup', description: 'Lightning talks on mobile apps, payments APIs and getting your first tech job.', category: 'tech', inDays: 3, hourUtc: 14, venueName: 'University of Buea, Amphi 750', latitude: 4.153, longitude: 9.289, price: 0 },
  { title: 'Molyko Inter-Faculty Football Final', description: 'Engineering vs Health Sciences. Come and support your faculty!', category: 'sports', inDays: 5, hourUtc: 15, venueName: 'Molyko Stadium, Buea', latitude: 4.1575, longitude: 9.293, price: 500 },
  { title: 'Christmas Carol Service', description: 'Choirs from five churches, candles and carols for the whole family.', category: 'church', inDays: 6, hourUtc: 17, venueName: 'Presbyterian Church Great Soppo, Buea', latitude: 4.1665, longitude: 9.2335, price: 0, audio: 2 },
  { title: 'Limbe Beach Party', description: 'DJ sets from sunset till late on the black sand beach.', category: 'music', inDays: 7, hourUtc: 17, venueName: 'Down Beach, Limbe', latitude: 4.0105, longitude: 9.203, price: 2000, audio: 3 },
  { title: 'Botanic Garden Picnic & Poetry', description: 'Bring a blanket. Open mic for poets and storytellers in English and French.', category: 'culture', inDays: 8, hourUtc: 13, venueName: 'Limbe Botanic Garden', latitude: 4.0127, longitude: 9.2087, price: 1000 },
  { title: 'Douala Startup Pitch Night', description: 'Ten startups pitch to investors. Networking after the pitches.', category: 'business', inDays: 4, hourUtc: 17, venueName: 'Akwa, Douala', latitude: 4.0511, longitude: 9.7085, price: 5000 },
  { title: 'Mobile Money APIs Workshop', description: 'Hands-on workshop: accept MTN MoMo and Orange Money payments in your app.', category: 'tech', inDays: 9, hourUtc: 9, venueName: 'Bonapriso, Douala', latitude: 4.0275, longitude: 9.6945, price: 2500 },
  { title: 'Makossa Legends Live', description: 'An evening with makossa veterans and the new generation.', category: 'music', inDays: 12, hourUtc: 19, venueName: 'Canal Olympia Bessengue, Douala', latitude: 4.045, longitude: 9.713, price: 7000, audio: 4 },
  { title: 'Douala City Marathon', description: '10 km and 21 km races through the city. Registration on the day from 6 am.', category: 'sports', inDays: 20, hourUtc: 6, venueName: 'Boulevard de la Liberte, Douala', latitude: 4.0483, longitude: 9.7043, price: 1500 },
  { title: 'Yaounde Tech Summit', description: 'Two days of talks on AI, fintech and e-government in Central Africa.', category: 'tech', inDays: 14, hourUtc: 8, venueName: 'Palais des Congres, Yaounde', latitude: 3.8889, longitude: 11.5, price: 10000 },
  { title: 'Lions Fan Zone: Friendly Match', description: 'Watch the Indomitable Lions on a giant screen with thousands of fans.', category: 'sports', inDays: 10, hourUtc: 16, venueName: 'Stade Ahmadou Ahidjo, Yaounde', latitude: 3.8854, longitude: 11.541, price: 0 },
  { title: 'National Museum Night', description: 'Guided night tour of the National Museum with traditional dance performances.', category: 'culture', inDays: 11, hourUtc: 18, venueName: 'Musee National, Yaounde', latitude: 3.8667, longitude: 11.5167, price: 2000 },
  { title: 'Gospel Praise Concert', description: 'A night of praise and worship with gospel artists from across Cameroon.', category: 'church', inDays: 15, hourUtc: 18, venueName: 'Bastos, Yaounde', latitude: 3.8975, longitude: 11.5085, price: 3000, audio: 5 },
  { title: 'Women in Business Breakfast', description: 'Panel and networking for women entrepreneurs. Breakfast included.', category: 'business', inDays: 13, hourUtc: 7, venueName: 'Hilton, Yaounde', latitude: 3.8667, longitude: 11.5167, price: 8000 },
  { title: 'Bamenda Cultural Festival', description: 'Dances, crafts and food from the North West regions.', category: 'culture', inDays: 18, hourUtc: 11, venueName: 'Commercial Avenue, Bamenda', latitude: 5.9597, longitude: 10.146, price: 0 },
  { title: 'Bamenda Code Club', description: 'Weekly beginner-friendly coding session. Bring your laptop.', category: 'tech', inDays: 1, hourUtc: 15, venueName: 'Up Station, Bamenda', latitude: 5.9673, longitude: 10.1594, price: 0 },
  { title: 'Kribi Sunset Sessions', description: 'Acoustic music on the beach as the sun goes down.', category: 'music', inDays: 21, hourUtc: 17, venueName: 'Kribi Beach', latitude: 2.9406, longitude: 9.9077, price: 2500, audio: 6 },
  { title: 'Kribi Beach Volleyball Cup', description: 'Teams of four, all levels welcome. Prizes for the top three.', category: 'sports', inDays: 25, hourUtc: 9, venueName: 'Lobe Falls Beach, Kribi', latitude: 2.8786, longitude: 9.8956, price: 1000 },
  { title: 'Small Business Bookkeeping Clinic', description: 'Free advice on keeping accounts, taxes and pricing for small shops.', category: 'business', inDays: 6, hourUtc: 10, venueName: 'Clerks Quarter, Buea', latitude: 4.1595, longitude: 9.2365, price: 0 },
];

const USERS = [
  { name: 'Event Organiser', email: 'organiser@eventradar.test' },
  { name: 'Demo Student', email: 'student@eventradar.test' },
  { name: 'Amina Fon', email: 'amina@eventradar.test' },
  { name: 'Brice Ndi', email: 'brice@eventradar.test' },
];

export async function seed({ reset = false } = {}) {
  if (reset) {
    db.exec('DELETE FROM rsvps; DELETE FROM events; DELETE FROM users;');
  } else if (get('SELECT 1 FROM users LIMIT 1')) {
    console.log('Database already has data. Use "npm run reset" to start again.');
    return;
  }

  const hash = await bcrypt.hash('password123', 10);
  const now = new Date().toISOString();
  const userIds = USERS.map((u) => {
    const id = randomUUID();
    run('INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)', id, u.name, u.email, hash, now);
    return id;
  });
  const organiserId = userIds[0];

  EVENTS.forEach((e, i) => {
    const id = randomUUID();
    const start = new Date();
    start.setUTCDate(start.getUTCDate() + e.inDays);
    start.setUTCHours(e.hourUtc, 0, 0, 0);
    run(
      `INSERT INTO events (id, organiser_id, title, description, category, starts_at, venue_name,
         latitude, longitude, cover_url, audio_url, price, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, organiserId, e.title, e.description, e.category, start.toISOString(), e.venueName,
      e.latitude, e.longitude, `https://picsum.photos/seed/eventradar${i}/800/400`,
      e.audio ? `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${e.audio}.mp3` : null,
      e.price, now,
    );
    // a few attendees on each event (not the student, so they can RSVP themselves)
    for (const uid of [userIds[2], userIds[3]].slice(0, (i % 3))) {
      run(
        'INSERT INTO rsvps (id, event_id, user_id, ticket_code, created_at) VALUES (?, ?, ?, ?, ?)',
        randomUUID(), id, uid, randomBytes(6).toString('hex').toUpperCase(), now,
      );
    }
  });

  console.log(`Seeded ${USERS.length} users and ${EVENTS.length} events.`);
}

if (process.argv[1]?.endsWith('seed.ts')) {
  await seed({ reset: process.argv.includes('--reset') });
}
