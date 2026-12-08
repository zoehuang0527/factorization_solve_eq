const sdkBase = 'https://www.gstatic.com/firebasejs/11.10.0';

export async function openCloudProgress({ readSolved, mergeSolved, onStatus }) {
  const response = await fetch('/__/firebase/init.json');
  if (!response.ok) throw new Error('Firebase Hosting configuration unavailable');

  const config = await response.json();
  const [{ initializeApp }, auth, firestore] = await Promise.all([
    import(`${sdkBase}/firebase-app.js`),
    import(`${sdkBase}/firebase-auth.js`),
    import(`${sdkBase}/firebase-firestore.js`),
  ]);

  const app = initializeApp(config);
  const session = auth.getAuth(app);
  await session.authStateReady();
  const user = session.currentUser ?? (await auth.signInAnonymously(session)).user;
  const record = firestore.doc(firestore.getFirestore(app), 'practiceProgress', user.uid);
  const snapshot = await firestore.getDocFromServer(record);
  const previous = snapshot.data()?.solved;
  const synced = new Set(Array.isArray(previous) ? previous : []);
  mergeSolved(synced);

  let syncing = false;
  const connection = {
    status: '已連線至 Firebase',
    async sync() {
      if (syncing) return;
      syncing = true;
      try {
        let pending = readSolved().filter((id) => !synced.has(id));
        while (pending.length) {
          connection.status = '正在同步練習進度';
          onStatus();
          await firestore.setDoc(record, { solved: firestore.arrayUnion(...pending) }, { merge: true });
          for (const id of pending) synced.add(id);
          pending = readSolved().filter((id) => !synced.has(id));
        }
        connection.status = '練習進度已同步至 Firebase';
      } catch {
        connection.status = '雲端同步失敗，請確認網路連線';
      } finally {
        syncing = false;
        onStatus();
      }
    },
  };

  window.addEventListener('online', connection.sync);
  return connection;
}
