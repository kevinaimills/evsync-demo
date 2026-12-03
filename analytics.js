/* Read-only analytics over a chosen dataset. No network, timers, or persistence. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./domain.js'));else root.EVSyncAnalytics=factory(root.EVSyncDomain);
})(typeof globalThis!=='undefined'?globalThis:this,function(D){
  'use strict';
  const M=D.MINUTE,clone=v=>JSON.parse(JSON.stringify(v));
  const finite=Number.isFinite,units=['Cardiology','Oncology','Pediatrics'];
  function stats(values){
    const v=values.filter(finite).sort((a,b)=>a-b),n=v.length;if(!n)return {n:0,median:null,mean:null,sd:null,p90:null};
    const mean=v.reduce((a,b)=>a+b,0)/n,m=Math.floor(n/2);
    return {n,median:n%2?v[m]:(v[m-1]+v[m])/2,mean,sd:Math.sqrt(v.reduce((sum,x)=>sum+(x-mean)**2,0)/n),p90:v[Math.ceil(.9*n)-1]};
  }
  function session(s){return {kind:'session',jobs:[...s.jobs,...(s.analytics_history?.jobs||[])],rooms:s.rooms,workers:s.workers,nurses:s.nurses,reports:s.reports,delays:s.delays,events:[...s.events,...(s.analytics_history?.events||[])]};}
  function describeJob(data,job){
    const attempts=job.attempts||[],first=attempts[0],start=job.first_started_at??first?.started_at;
    const ready=job.first_ready_at??first?.ready_at??Math.max(job.requested_at,job.available_from);
    const wait=finite(start)&&finite(ready)&&start>=ready?(start-ready)/M:null;
    const intervals=attempts.map(a=>finite(a.started_at)&&finite(a.ended_at)&&a.ended_at>=a.started_at?(a.ended_at-a.started_at)/M:null);
    const clean=intervals.length&&intervals.every(finite)?intervals.reduce((a,b)=>a+b,0):null;
    const turnaround=finite(ready)&&job.completed_at>=ready?(job.completed_at-ready)/M:null;
    const history=job.forecast_history||[],pre=history.find(f=>f.stage==='assigned'&&f.issued_at<start);
    const atStart=history.find(f=>f.stage==='cleaning'&&f.issued_at===start)||(first&&finite(first.initial_estimated_finish)?{issued_at:start,finish:first.initial_estimated_finish,at_least:!!first.initial_at_least,stage:'cleaning'}:null);
    const error=q=>q&&!q.at_least&&finite(q.finish)?Math.abs(job.completed_at-q.finish)/M:null;
    return {job,unit:data.rooms.find(r=>r.id===job.room_id)?.unit,ready,start,wait,clean,turnaround,pre,atStart,before_error:error(pre),start_error:error(atStart)};
  }
  function rows(data,{unit='all',timeframe='month'}={},at=Date.now()){
    if(unit!=='all'&&!units.includes(unit))throw new D.DomainError('Choose a valid analytics floor.');D.timeframeStart(at,timeframe);
    return data.jobs.filter(j=>j.status==='complete'&&D.inTimeframe(j.completed_at,at,timeframe)).map(j=>describeJob(data,j)).filter(r=>unit==='all'||r.unit===unit).sort((a,b)=>b.job.completed_at-a.job.completed_at||a.job.id.localeCompare(b.job.id));
  }
  function value(row,metric){
    if(metric==='count')return 1;if(metric==='basic'||metric==='extra')return row.job.cleaning_class===metric?row.clean:null;
    return ({wait:row.wait,clean:row.clean,turnaround:row.turnaround,'before-error':row.before_error,'start-error':row.start_error})[metric]??null;
  }
  function measure(list,metric){return stats(list.map(r=>value(r,metric)));}
  function distribution(list,metric){
    const points=list.map(row=>({id:row.job.id,value:value(row,metric)})).filter(p=>finite(p.value)&&p.value>=0).sort((a,b)=>a.value-b.value||a.id.localeCompare(b.id));
    return {points,min:points.length?points[0].value:null,max:points.length?points.at(-1).value:null,median:stats(points.map(p=>p.value)).median};
  }
  function floorCounts(list){return units.map(unit=>({unit,count:list.filter(row=>row.unit===unit).length})).filter(row=>row.count>0);}
  function overview(data,filters,at){
    const list=rows(data,filters,at);return {rows:list,count:list.length,wait:measure(list,'wait'),clean:measure(list,'clean'),basic:measure(list,'basic'),extra:measure(list,'extra'),turnaround:measure(list,'turnaround'),before:measure(list,'before-error'),start:measure(list,'start-error')};
  }
  function trend(list,metric,timeframe){
    const bins=new Map();for(const row of list){const v=value(row,metric);if(!finite(v))continue;const date=new Date(row.job.completed_at);date.setMinutes(0,0,0);
      if(timeframe!=='today')date.setHours(0);if(['year','all'].includes(timeframe))date.setDate(1);
      const key=date.getTime();if(!bins.has(key))bins.set(key,[]);bins.get(key).push(v);
    }return [...bins].sort((a,b)=>a[0]-b[0]).map(([at,values])=>({at,n:values.length,value:metric==='count'?values.length:stats(values).median}));
  }
  function reasonKey(item){
    const text=item.description.toLowerCase();if(/stethoscope/.test(text))return 'stethoscope';if(/suppl|shortage/.test(text))return 'supplies';if(/unavailable|access|occupied/.test(text))return 'access';if(/under (the )?bed|missed|dirty/.test(text))return 'cleaning';if(/reusable|discard|equipment/.test(text))return 'equipment';return 'reported';
  }
  function problems(data,list){
    const ids=new Set(list.map(r=>r.job.id)),reports=data.reports.filter(r=>ids.has(r.job_id)),delays=data.delays.filter(r=>ids.has(r.job_id)),extensions=delays.filter(d=>d.direction==='extended');
    const titles={stethoscope:'Stethoscope handling',supplies:'Supply availability',access:'Room access',cleaning:'Cleaning details',equipment:'Reusable equipment',reported:'Reported concerns'},groups=[];
    for(const[type,items]of[['reports',reports],['delays',delays]])for(const item of items){const topic=reasonKey(item),key=[type,item.unit,topic].join(':');let group=groups.find(g=>g.key===key);if(!group){group={key,type,unit:item.unit,title:titles[topic],items:[],job_ids:[]};groups.push(group);}group.items.push(item);if(!group.job_ids.includes(item.job_id))group.job_ids.push(item.job_id);}
    groups.sort((a,b)=>b.job_ids.length-a.job_ids.length||a.key.localeCompare(b.key));
    return {reports,delays,extensions,reported_jobs:new Set(reports.map(r=>r.job_id)).size,extended_jobs:new Set(extensions.map(r=>r.job_id)).size,groups};
  }
  function timeline(data,row){
    const j=row.job,out=[],add=(at,label,detail='')=>{if(finite(at))out.push({at,label,detail});};
    add(j.requested_at,'Requested',data.nurses.find(n=>n.id===j.requester_id)?.name||'Nurse');add(row.ready,'Room available');
    for(const event of data.events.filter(e=>e.job_id===j.id&&e.kind==='assignment'))add(event.at,'Assigned',data.workers.find(w=>w.id===event.changes?.worker_id?.after)?.name||event.actor);
    for(const[index,a]of (j.attempts||[]).entries()){
      add(a.started_at,index?'Cleaning restarted':'Cleaning started',data.workers.find(w=>w.id===a.worker_id)?.name||'EVS worker');
      if(a.outcome!=='complete')add(a.ended_at,'Returned to queue');
    }
    for(const change of j.estimate_history||[])add(change.at,'Estimate changed',change.reason);
    add(j.completed_at,'Cleaning completed');if(j.completion_recorded_at>j.completed_at)add(j.completion_recorded_at,'Completion recorded');
    return out.sort((a,b)=>a.at-b.at);
  }
  function sample(s,at=s.settings.now){
    const data={kind:'sample',generated_at:at,jobs:[],rooms:clone(s.rooms),workers:clone(s.workers),nurses:clone(s.nurses),reports:[],delays:[],events:[]},lastStart=new Map();let index=0;
    for(const days of [0,1,2,3,5,8,12,18,25,40,80,400]){
      const day=new Date(at);day.setHours(0,0,0,0);day.setDate(day.getDate()-days);const begin=day.getTime(),next=new Date(begin);next.setDate(next.getDate()+1);const end=days===0?at:next.getTime()-1;
      for(let slot=0;slot<6;slot++,index++){
        const unit=units[index%3],rooms=data.rooms.filter(r=>r.unit===unit),room=rooms[index%rooms.length],worker=data.workers[index%data.workers.length],type=index%2?'extra':'basic',base=D.CLASSES[type].minutes,bound=index%13===0;
        const cleaning=bound?70+index%3*5:base-3+(index%6)*2,interrupted=index%11===0,gap=interrupted?9:0,wait=(unit==='Cardiology'?12:unit==='Oncology'?5:3)+index%5*3;
        const planned=Math.floor(begin+(end-begin)*(slot+.5)/6),completed=Math.min(planned,(lastStart.get(worker.id)??Infinity)-5*M),started=completed-(cleaning+gap)*M,ready=started-wait*M,requested=ready-(index%4===0?45:0)*M,assigned=Math.max(requested,started-8*M);
        lastStart.set(worker.id,started);
        const id=`AP${String(index+1).padStart(3,'0')}`,quoted=bound?started+60*M:completed+[-7,-4,5,-10,2,8][index%6]*M,firstFinish=started+(bound?60:base)*M;
        const attempts=[{started_at:started,ready_at:ready,worker_id:worker.id,initial_estimated_finish:firstFinish,last_estimated_finish:firstFinish,initial_at_least:bound,last_at_least:bound,ended_at:interrupted?started+8*M:completed,outcome:interrupted?'cancelled':'complete'}];
        if(interrupted)attempts.push({started_at:started+17*M,ready_at:ready,worker_id:worker.id,initial_estimated_finish:started+17*M+(cleaning-8)*M,last_estimated_finish:completed,initial_at_least:false,last_at_least:false,ended_at:completed,outcome:'complete'});
        const job={id,sample:true,status:'complete',room_id:room.id,worker_id:worker.id,requester_id:data.nurses[index%3].id,priority:index%7===0?'urgent':'routine',cleaning_class:type,duration:base,ppe:index%3===0?['Gloves']:[],notes:'',requested_at:requested,available_from:ready,availability_mode:index%4===0?'later':'now',assigned_at:assigned,first_started_at:started,first_ready_at:ready,started_at:attempts.at(-1).started_at,completed_at:completed,completion_recorded_at:completed,instructions_at_start:s.settings.floor_instructions[unit],attempts,estimate_history:[],forecast_history:[{issued_at:assigned,finish:quoted,at_least:bound,stage:'assigned',source:'assign'},{issued_at:started,finish:firstFinish,at_least:bound,stage:'cleaning',source:'start'}]};
        data.events.push({at:assigned,kind:'assignment',job_id:id,actor:'EVS Admin',changes:{worker_id:{before:null,after:worker.id}}});
        if(index%3===0||index%4===0){
          const changed=started+5*M,extend=index%4!==1,newFinish=extend?Math.max(firstFinish+10*M,completed+2*M):Math.max(changed+M,Math.min(firstFinish-5*M,completed)),reason=extend?(unit==='Cardiology'?'Required cleaning supplies were unavailable.':unit==='Oncology'?'The room was unavailable at the scheduled start.':'Additional reusable equipment needs cleaning.'):'Fewer areas required cleaning than expected.';
          const delayId=`AD${String(data.delays.length+1).padStart(3,'0')}`,direction=bound?'revised':newFinish>firstFinish?'extended':'reduced',minutes=Math.round((newFinish-changed)/M);
          data.delays.push({id:delayId,sample:true,at:changed,job_id:id,room_id:room.id,unit,worker_id:worker.id,reporter_name:worker.name,reporter_role:'evs',description:reason,reason,kind:'remaining',before:firstFinish,after:newFinish,minutes,before_at_least:bound,at_least:false,direction,status:'open'});
          job.estimate_history.push({at:changed,kind:'remaining',before:firstFinish,after:newFinish,minutes,reason,before_at_least:bound,at_least:false,delay_id:delayId});job.forecast_history.push({issued_at:changed,finish:newFinish,at_least:false,stage:'cleaning',source:'estimate'});attempts[0].last_estimated_finish=newFinish;attempts[0].last_at_least=false;
        }
        if(index%5===0){const description=unit==='Pediatrics'?'A reusable stethoscope was discarded instead of being retained for cleaning.':'The area under the bed was missed during cleaning.';
          data.reports.push({id:`AR${String(data.reports.length+1).padStart(3,'0')}`,sample:true,at:Math.min(at,completed+5*M),job_id:id,room_id:room.id,unit,reporter_name:data.nurses[index%3].name,reporter_role:'nurse',description,category:unit==='Pediatrics'?'equipment':'cleaning',status:'open'});
        }data.jobs.push(job);
      }
    }return data;
  }
  return Object.freeze({stats,session,describeJob,rows,value,measure,distribution,floorCounts,overview,trend,problems,timeline,sample});
});
