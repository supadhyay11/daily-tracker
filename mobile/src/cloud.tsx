import { authMessage } from './authMessage';
import { facebookConfigured, facebookCredential } from './facebookAuth';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import {
  GoogleAuthProvider, OAuthProvider, User, deleteUser, onAuthStateChanged, signInWithCredential, signOut as fbSignOut,
} from 'firebase/auth';
import { collection, doc, getDocs, onSnapshot, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebase';
import { googleConfigured, googleIdToken } from './googleAuth';
import { CloudDoc, docId, ensureMeta, toDoc } from './sync';
import { useStore } from './store';

type Ctx = {
  user: User | null;
  /** 'native' = real sign-in is possible; 'preview' = web preview, buttons are placeholders; 'none' = hide sign-in. */
  mode: 'native' | 'preview' | 'none';
  appleOk: boolean;
  facebookOk: boolean;
  signInFacebook: () => Promise<boolean>;
  googleOk: boolean;
  busy: boolean;
  error: string | null;
  signInApple: () => Promise<boolean>;
  signInGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
  syncing: boolean;
  syncError: boolean;
  retrySync:()=>void;
};
const C = createContext<Ctx | null>(null);
export const useCloud = () => {
  const c = useContext(C);
  if (!c) throw new Error('CloudProvider missing');
  return c;
};

const itemsRef = (uid: string) => collection(db, 'users', uid, 'items');

export function CloudProvider({ children }: { children: React.ReactNode }) {
  const store = useStore();
  const [user, setUser] = useState<User | null>(null);
  const [appleOk, setAppleOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError,setSyncError]=useState(false);
  const [revision,retry]=React.useReducer((n:number)=>n+1,0);
  const [error, setError] = useState<string | null>(null);
  const storeRef = useRef(store);
  storeRef.current = store;

  const native = Platform.OS !== 'web';
  const facebookOk = native && facebookConfigured;
  const googleOk = native && googleConfigured;
  const mode: Ctx['mode'] = Platform.OS === 'web' ? 'preview' : appleOk || googleOk || facebookOk ? 'native' : 'none';

  useEffect(() => {
    if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setAppleOk).catch(() => setAppleOk(false));
  }, []);
  useEffect(() => onAuthStateChanged(auth, setUser), []);

  // Upload what's pending (debounced), keeping failures queued for next time.
  const flush = useCallback(async (uid: string) => {
    const s = storeRef.current.sync;
    const keys = s.takeDirty();
    if (!keys.length) return;
    setSyncing(true);
    const docs = keys.map((k) => toDoc(s.live(), s.meta(), k)).filter((d): d is CloudDoc => !!d);
    try {
      for (let i = 0; i < docs.length; i += 400) {
        const batch = writeBatch(db);
        for (const d of docs.slice(i, i + 400)) batch.set(doc(itemsRef(uid), docId(d.c, d.id)), JSON.parse(JSON.stringify(d)));
        await batch.commit();
      }
      setSyncError(false);
    } catch {
      setSyncError(true);
      keys.forEach((k) => s.requeue(k)); // try again on the next change or app foreground
    } finally {setSyncing(false)}
  }, []);

  // On sign-in: stamp older local data, then listen for cloud changes.
  useEffect(() => {
    if (!user || !store.ready) {setSyncError(false);return;}
    setSyncError(false);
    const s = storeRef.current.sync;
    s.adoptLocal();
    setSyncing(true);
    const unsub = onSnapshot(
      itemsRef(user.uid),
      (snap) => {
        const docs: CloudDoc[] = snap.docs.map((d) => d.data() as CloudDoc).filter((d) => d && d.c && d.id);
        storeRef.current.sync.applyCloud(docs);
        setSyncing(false);
        setSyncError(snap.metadata.fromCache);
        flush(user.uid);
      },
      () => {setSyncing(false);setSyncError(true)},
    );
    return unsub;
  }, [user?.uid, store.ready, flush, revision]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => flush(user.uid), 800);
    return () => clearTimeout(t);
  }, [user?.uid, store.sync.tick, flush]);

  useEffect(()=>{if(!user)return;const sub=AppState.addEventListener("change",s=>{if(s==="active")retry()});return()=>sub.remove()},[user?.uid]);
  const signingIn = useRef(false);
  const wrap = async (provider: string, fn: () => Promise<void>) => {
    if (signingIn.current || busy) return false;
    signingIn.current = true;
    setBusy(true); setError(null);
    try { await fn(); return true; }
    catch (e) {
      setError(authMessage(provider, e));
      return false;
    } finally { signingIn.current = false; setBusy(false); }
  };

  const signInApple = () => wrap('Apple', async () => {
    const raw = Crypto.randomUUID();
    const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
    const cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    });
    if (!cred.identityToken) throw new Error('No identity token');
    const provider = new OAuthProvider('apple.com');
    await signInWithCredential(auth, provider.credential({ idToken: cred.identityToken, rawNonce: raw }));
    // Apple shares the name only the first time.
    const given = cred.fullName?.givenName?.trim();
    if (given && !storeRef.current.settings.name) storeRef.current.setSettings((x) => ({ ...x, name: given }));
  });

  const signInGoogle = () => wrap('Google', async () => {
    const idToken = await googleIdToken();
    await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
  });

  const signInFacebook = () => wrap('Facebook', async () => {
    await signInWithCredential(auth, await facebookCredential());
  });

  const signOut = async () => { await fbSignOut(auth); };

  // Deletes the cloud copy and the sign-in record. Local data is cleared by the caller.
  const deleteAccount = async () => {
    const u = auth.currentUser;
    if (!u) return true;
    setBusy(true); setError(null);
    try {
      const snap = await getDocs(itemsRef(u.uid));
      for (let i = 0; i < snap.docs.length; i += 400) {
        const batch = writeBatch(db);
        snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
      await deleteUser(u);
      return true;
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      setError(code === 'auth/requires-recent-login' ? 'For your security, sign out, sign in again, then delete your data.' : 'Could not delete your cloud data. Please try again.');
      return false;
    } finally { setBusy(false); }
  };

  return (
    <C.Provider value={{ user, mode, appleOk, googleOk, facebookOk, signInFacebook, busy, error, signInApple, signInGoogle, signOut, deleteAccount, syncing,syncError,retrySync:retry }}>
      {children}
    </C.Provider>
  );
}
