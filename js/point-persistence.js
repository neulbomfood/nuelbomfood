// Quiz actions are replayed from the local queue. Only the service computes
// the transferable amount. The identities remain on this installation.
const base = 'https://asia-northeast3-neulbom-healt-quiz.cloudfunctions.net/';
export function installPointPersistence(target) {
  const storage=target.localStorage, manager=target.pointsManager;
  const userId=manager.userId();
  const lock=(label,fn)=>target.navigator.locks
    ? target.navigator.locks.request(label+'-'+userId,fn) : fn();
  function secret(name) {
    const k=name+userId;
    let s=storage.getItem(k);
    if(!s){
      s=Array.from(target.crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
      storage.setItem(k,s);
    }
    return s;
  }
  function identity(){
    if(manager.userId()!==userId)throw Error('device');
    return {userId,key:secret('nb_wallet_key_'),proof:secret('neulbom_kakao_proof_')};
  }
  let running=null,attempts=0,retry,state;
  const call=async(path,extra={})=>{
    const controller=new AbortController();
    const timer=target.setTimeout(()=>controller.abort(),22000);
    try {
      const response=await target.fetch(base+'neulbomWallet/'+path,{method:'POST',redirect:'error',
        credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({...identity(),...extra})});
      const result=await response.json();
      if(!response.ok||!Number.isSafeInteger(result.points)||result.points<0||
         !Number.isSafeInteger(result.eligible)||result.eligible<0||result.eligible>result.points)throw Error('sync');
      return result;
    }finally{target.clearTimeout(timer);}
  };
  function notice(result){
    state=result;
    const banner=target.document.getElementById('wallet-settlement-notice');
    if(!banner)return;
    let message='';
    if(result.hold)message=result.hold.toLocaleString('ko-KR')+'P · 늘봄몰 지급 확인 중이에요. 다시 신청하지 않아도 돼요.';
    else if(result.latest && Date.now()-result.latest.at<86400000)
      message='최근 전환 완료 · 늘봄몰 '+result.latest.amount.toLocaleString('ko-KR')+'원 적립';
    else if(result.legacy>0&&result.points>=5000&&result.eligible<5000)
      message='기존 포인트는 쿠폰으로 신청할 수 있어요. 자동 전환 가능 '+result.eligible.toLocaleString('ko-KR')+'P';
    banner.hidden=!message;
    banner.textContent=message;
    if(target.location.search==='?wallet=refresh')target.history.replaceState(target.history.state,'',target.location.pathname+target.location.hash);
  }
  async function apply(result,operation){
    await lock('neulbom-points-local',()=>{
      if(manager.userId()!==userId)return;
      const pending=manager.readQueue();
      if(operation){
        const index=pending.findIndex(row=>row.id===operation.id);
        if(index<0)return;
        pending.splice(index,1);
        storage.setItem(manager.queueKey(),JSON.stringify(pending));
      }
      if(!pending.length){
        if(manager.readBalance()!==result.points){
          storage.setItem('points',String(result.points));
          manager.refreshFromStorage();
        }
        storage.removeItem('offlineActions');
        notice(result);
      }
    });
  }
  function flush(){
    if(running)return running;
    if(target.navigator.onLine===false)return Promise.resolve(false);
    running=lock('nb-wallet-sync',async()=>{
      let read=false;
      for(;;){
        const operation=manager.readQueue()[0];
        if(!operation&&read)break;
        const result=operation?await call('earn',{operation}):await call('status');
        await apply(result,operation);
        read=true;
      }
      attempts=0;
      return true;
    }).catch(()=>{
      target.clearTimeout(retry);
      if(attempts++<4)retry=target.setTimeout(flush,2000*(2**attempts));
      return false;
    }).finally(()=>{running=null;});
    return running;
  }
  async function coupon(id,amount){
    return lock('nb-wallet-sync',async()=>{
      const result=await call('coupon',{id,amount});
      await apply(result);
      return result;
    });
  }
  function start(){
    if(!state?.enabled||state.hold||state.eligible<5000||manager.readQueue().length||manager.getPoints()!==state.points)
      throw Error('refresh');
    const form=target.document.createElement('form');
    form.method='post';
    form.action=base+'cafe24Member/start';
    for(const [name,value] of Object.entries({...identity(),amount:state.eligible})){
      const item=target.document.createElement('input');
      item.type='hidden';item.name=name;item.value=value;form.append(item);
    }
    target.document.body.append(form);
    form.submit();
    form.remove();
  }
  async function foodGame({mode,token,answer}){
    if(manager.readQueue().length&&!await flush())throw Error('sync');
    return lock('nb-wallet-sync',async()=>{
      const result=await call('foodGame',{mode,token,answer});
      if(!result.game)throw Error('sync');
      await apply(result);
      return result.game;
    });
  }
  target.pointsPersistence={flush,coupon,start,foodGame,snapshot:()=>state};
  void flush();
  return target.pointsPersistence;
}
