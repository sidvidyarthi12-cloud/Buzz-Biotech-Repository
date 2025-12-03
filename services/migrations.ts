import { db } from '../firebaseConfig';

/**
 * Convert all medicine times from 12-hour format (HH:MM AM/PM) to 24-hour format (HH:MM)
 * This is a one-time migration that runs when the app loads
 */
export async function migrateTimeTo24HourFormat(userId: string): Promise<void> {
  try {
    console.log('🔄 Starting time format migration for user:', userId);
    
    const medicinesRef = db.collection('users').doc(userId).collection('medicines');
    const snapshot = await medicinesRef.get();
    
    if (snapshot.empty) {
      console.log('✅ No medicines to migrate');
      return;
    }
    
    const batch = db.batch();
    let migrationCount = 0;
    
    snapshot.forEach((doc) => {
      const medicine = doc.data();
      const times = medicine.times || [];
      
      // Check if any time needs conversion (contains AM/PM)
      const needsMigration = times.some((time: string) => 
        time.includes('AM') || time.includes('PM')
      );
      
      if (needsMigration) {
        const convertedTimes = times.map((time: string) => {
          // If already in 24-hour format, return as-is
          if (!time.includes('AM') && !time.includes('PM')) {
            return time;
          }
          
          // Convert from 12-hour to 24-hour format
          const match = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
          if (match) {
            let hour = parseInt(match[1]);
            const minute = match[2];
            const period = match[3].toUpperCase();
            
            if (period === 'PM' && hour !== 12) {
              hour += 12;
            } else if (period === 'AM' && hour === 12) {
              hour = 0;
            }
            
            return `${hour.toString().padStart(2, '0')}:${minute}`;
          }
          
          return time; // Return original if parsing fails
        });
        
        batch.update(doc.ref, { times: convertedTimes });
        migrationCount++;
        console.log(`✅ Migrating medicine "${medicine.name}": ${times.join(', ')} → ${convertedTimes.join(', ')}`);
      }
    });
    
    if (migrationCount > 0) {
      await batch.commit();
      console.log(`✅ Migration complete! Converted ${migrationCount} medicine(s) to 24-hour format`);
    } else {
      console.log('✅ All medicines already in 24-hour format');
    }
  } catch (error) {
    console.error('❌ Time format migration failed:', error);
    // Don't throw - migration failure shouldn't break the app
  }
}
