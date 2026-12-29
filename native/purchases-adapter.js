// Bundle this source with the installed @revenuecat/purchases-capacitor version compatible
// with the actual native project. Do not load this bare-import source directly in index.html.
import {Purchases} from '@revenuecat/purchases-capacitor';

// Server confirmation is the only authority for granting coins or VIP benefits.
export function createNativePurchases({pendingPrefix,getUser,platform,publicApiKey,products,api,onConfirmed,beforePurchase}) {
 let configured=false,identity=null,inFlight=false,queue=Promise.resolve();
 if(!['ios','android'].includes(platform))throw Error('native platform required');
 const store=platform==='ios'?'APP_STORE':'PLAY_STORE';
 const user=()=>{const u=getUser();if(!u?.uid||u.isAnonymous)throw Error('سجّل الدخول بحساب محفوظ قبل الشراء');return u;};
 const guard=uid=>{const u=getUser();if(u?.uid!==uid||u.isAnonymous)throw Error('تغير الحساب؛ تُسجل العملية للحساب الذي بدأ الشراء');};
 function serial(fn){const next=queue.then(fn,fn);queue=next.catch(()=>{});return next;}
 async function identify(uid){
  guard(uid);
  if(!configured){
   if(typeof publicApiKey!=='string'||!(platform==='ios'?publicApiKey.startsWith('appl_'):publicApiKey.startsWith('goog_')))throw Error('المشتريات لم تُجهز بعد');
   await Purchases.configure({apiKey:publicApiKey,appUserID:uid});configured=true;identity=uid;
  }else if(identity!==uid){await Purchases.logIn({appUserID:uid});identity=uid;}
  guard(uid);
 }
 async function list(kind){const uid=user().uid;return serial(async()=>{
  await identify(uid);guard(uid);
  const ids=Object.entries(products).filter(([,p])=>p.kind===kind).map(([id])=>id);
  const result=await Purchases.getProducts({productIdentifiers:ids,type:kind==='gold'?'NON_SUBSCRIPTION':'SUBSCRIPTION'});guard(uid);
  // Use priceString returned by Apple/Google. Never substitute planned SAR prices.
  return result.products.filter(p=>ids.includes(p.identifier));
 });}
 // Capture the original namespace for receipts returned after a sign-out or routing change.
 if(!['mjabid-ios-production-pending-','mjabid-ios-sandbox-pending-'].includes(pendingPrefix))throw Error('متجر غير متاح');
 const pendingKey=uid=>pendingPrefix+uid;
 function pending(uid){try{return JSON.parse(localStorage.getItem(pendingKey(uid))||'[]');}catch(_){return [];}}
 function remember(uid,transactionId){const all=pending(uid);if(!all.includes(transactionId)){all.push(transactionId);localStorage.setItem(pendingKey(uid),JSON.stringify(all));}}
 async function verify(uid,transactionId){
  guard(uid);const result=await api('/purchase-status',{store,transactionId});guard(uid);
  if(['completed','subscription_recorded','refund_review','subscription_cancelled'].includes(result.status)){
   localStorage.setItem(pendingKey(uid),JSON.stringify(pending(uid).filter(id=>id!==transactionId)));
   if(['completed','subscription_recorded'].includes(result.status)){
    try{await onConfirmed?.(result);}catch(_){/* An authoritative receipt survives a failed UI refresh. */}
    guard(uid);
   }
  }
  return {...result,transactionId};
 }
 async function purchase(product,onTransaction){
  if(inFlight)throw Error('توجد عملية شراء قيد التنفيذ');
  const uid=user().uid;if(!Object.prototype.hasOwnProperty.call(products,product?.identifier||''))throw Error('باقة غير معروفة');
  inFlight=true;
  try{return await serial(async()=>{
   await identify(uid);guard(uid);await beforePurchase?.();guard(uid);
   // Always purchase a freshly fetched store object, not arbitrary UI-supplied pricing.
   const kind=products[product.identifier].kind;
   const result=await Purchases.getProducts({productIdentifiers:[product.identifier],type:kind==='gold'?'NON_SUBSCRIPTION':'SUBSCRIPTION'});
   const found=result.products.find(p=>p.identifier===product.identifier);guard(uid);if(!found)throw Error('الباقة غير متاحة في متجر جهازك');
   if(found.priceString!==product.priceString)throw Error('تغير السعر؛ أعد فتح الباقة لمراجعته');
   let paid;
   try{paid=await Purchases.purchaseStoreProduct({product:found});}
   catch(error){
    if(error?.userCancelled===true||String(error?.code)==='1')return {status:'cancelled'};
    if(String(error?.code)==='20')return {status:'awaiting_confirmation'};
    throw Error('تعذّر إكمال العملية لدى Apple. راجع حالة الشراء قبل إعادة المحاولة.');
   }
   const transactionId=paid.transaction?.transactionIdentifier;
   if(typeof transactionId!=='string'||!transactionId)return {status:'awaiting_confirmation'};
   onTransaction?.(transactionId);remember(uid,transactionId);guard(uid);
   return await verify(uid,transactionId);
  });}catch(e){if(e?.userCancelled===true||String(e?.code)==='1')return {status:'cancelled'};throw e;}finally{inFlight=false;}
 }
 async function resume(onlyTransaction){
  const uid=user().uid;
  return serial(async()=>{
   await identify(uid);guard(uid);
   const results=[];
   for(const id of onlyTransaction?[onlyTransaction]:pending(uid))results.push(await verify(uid,id));
   return results;
  });
 }
 async function restore(){if(inFlight)throw Error('انتظر اكتمال عملية الشراء');const uid=user().uid;return serial(async()=>{
  await identify(uid);guard(uid);await Purchases.restorePurchases();guard(uid);
  // SDK customerInfo is not accepted as server authority, and consumed gold isn't reissued.
  return api('/vip-status',{});
 });}
 return {list,purchase,resume,restore,isBusy:()=>inFlight};
}
