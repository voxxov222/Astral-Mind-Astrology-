import {doc,getDocFromServer,runTransaction,serverTimestamp} from 'firebase/firestore';
import {auth,db} from '../firebase';
import {LivingStateSchema,emptyState,type LivingState} from '../lib/living-blueprint/core';
const ref=(uid:string)=>doc(db,'living_blueprints',uid);
function owner(uid:string){if(auth.currentUser?.uid!==uid)throw Error('Account changed. Reopen your archive.');}
export async function loadLiving(uid:string){
 owner(uid);const snap=await getDocFromServer(ref(uid));owner(uid);
 if(!snap.exists())return {state:emptyState(),revision:0};
 const d=snap.data();if(d.ownerId!==uid||!Number.isSafeInteger(d.revision)||d.revision<1)throw Error('Invalid archive metadata');
 return {state:LivingStateSchema.parse(d.state),revision:d.revision as number};
}
export async function saveLiving(uid:string,state:LivingState,revision:number){
 owner(uid);const validated=LivingStateSchema.parse(state);
 if(new TextEncoder().encode(JSON.stringify(validated)).length>650000)throw Error('Archive size limit reached. Export and remove older entries before saving.');
 return runTransaction(db,async tx=>{
  owner(uid);const snap=await tx.get(ref(uid));owner(uid);
  const current=snap.exists()?snap.data().revision:0;
  if(current!==revision)throw Error('Archive changed on another device. Export unsaved work, then reload.');
  tx.set(ref(uid),{ownerId:uid,revision:revision+1,state:validated,updatedAt:serverTimestamp()});
  return revision+1;
 });
}
export async function deleteLiving(uid:string,revision:number){
 owner(uid);await runTransaction(db,async tx=>{owner(uid);const snap=await tx.get(ref(uid));owner(uid);if(snap.exists()&&snap.data().revision!==revision)throw Error('Archive changed. Reload before deleting.');if(snap.exists())tx.delete(ref(uid));});
}
