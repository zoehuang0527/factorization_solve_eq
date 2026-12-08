import { historyRecord } from './round-progress.mjs';

const sdkBase = 'https://www.gstatic.com/firebasejs/11.10.0';

export async function openCloudProgress({ readHistory, onHistory, onLegacy, onStatus }) {
  const response = await fetch('/__/firebase/init.json');
  if (!response.ok) throw new Error('Firebase Hosting configuration unavailable');

  const config = await response.json();
  const [{ initializeApp }, auth, firestore] = await Promise.all([
    import(`${sdkBase}/firebase-app.js`),
    import(`${sdkBase}/firebase-auth.js`),
    import(`${sdkBase}/firebase-firestore-lite.js`),
  ]);
  const app = initializeApp(config);
  const session = auth.getAuth(app);
  await session.authStateReady();
  const user = session.currentUser ?? (await auth.signInAnonymously(session)).user;
  const profile = firestore.doc(firestore.getFirestore(app), 'practiceProgress', user.uid);
  const rounds = firestore.collection(profile, 'roundResults');
  const [legacy, results] = await Promise.all([firestore.getDoc(profile), firestore.getDocs(rounds)]);
  const previous = legacy.data()?.solved;
  if (Array.isArray(previous)) onLegacy(previous);
  const records = results.docs.map((doc) => historyRecord(doc.id, doc.data())).filter(Boolean);
  const synced = new Map(records.map((record) => [record.id, new Set(record.levels)]));
  onHistory(records);

  const pendingRecords = () => readHistory().filter(({ id, levels }) => levels.some((level) => !synced.get(id)?.has(level)));
  let syncing = false;
  const connection = {
    status: '已連線至 Firebase',
    async sync() {
      if (syncing) return;
      syncing = true;
      try {
        let pending = pendingRecords();
        while (pending.length) {
          connection.status = '正在同步通關紀錄';
          onStatus();
          for (const { id, at, levels } of pending) {
            await firestore.setDoc(firestore.doc(rounds, id), { at, levels: firestore.arrayUnion(...levels) }, { merge: true });
            synced.set(id, new Set(levels));
          }
          pending = pendingRecords();
        }
        connection.status = '通關紀錄已同步至 Firebase';
      } catch {
        connection.status = '通關紀錄暫未同步';
      } finally {
        syncing = false;
        onStatus();
      }
    },
  };

  window.addEventListener('online', connection.sync);
  return connection;
}
