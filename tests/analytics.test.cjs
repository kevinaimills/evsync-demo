'use strict';
process.env.TZ='America/Toronto';
const test=require('node:test'),assert=require('node:assert/strict'),D=require('../domain'),A=require('../analytics');
const T=Date.parse('2026-05-30T10:00:00Z'),M=D.MINUTE;
const fresh=()=>D.newState(T,{seedDemo:false}),tx=(s,a,d={},at=s.settings.now)=>D.transact(s,a,d,at);
const request=(s=fresh(),extra={})=>tx(s,'request',{room_id:'2150',...extra});
function completed(){let s=request();s=tx(s,'start',{job_id:'J001',ppe_confirmed:true},T+5*M);return tx(s,'complete',{job_id:'J001',checks_confirmed:true},T+30*M);}

test('statistics show median, mean, population standard deviation and nearest-rank P90',()=>{
 const m=A.stats([1,2,3,20,null,NaN]);assert.equal(m.n,4);assert.equal(m.median,2.5);assert.equal(m.mean,6.5);assert.ok(Math.abs(m.sd-Math.sqrt(61.25))<1e-10);assert.equal(m.p90,20);
 assert.deepEqual(A.stats([]),{n:0,median:null,mean:null,sd:null,p90:null});assert.equal(A.stats([5]).sd,0);assert.equal(A.stats([0]).median,0);
});
test('time distributions retain duplicate and zero-valued jobs and respect the cleaning category',()=>{
 const rows=[{job:{id:'J1',cleaning_class:'basic'},wait:0,clean:20},{job:{id:'J2',cleaning_class:'basic'},wait:0,clean:20},{job:{id:'J3',cleaning_class:'extra'},wait:30,clean:40},{job:{id:'J4',cleaning_class:'extra'},wait:null,clean:null}],before=JSON.stringify(rows),d=A.distribution(rows,'wait');assert.equal(d.points.length,3);assert.deepEqual(d.points.map(p=>p.value),[0,0,30]);assert.equal(d.median,0);assert.equal(d.min,0);assert.equal(d.max,30);assert.deepEqual(A.distribution(rows,'basic').points.map(p=>p.id),['J1','J2']);assert.equal(A.distribution(rows,'extra').points.length,A.measure(rows,'extra').n);assert.equal(A.distribution([],'wait').median,null);assert.equal(JSON.stringify(rows),before);
});
test('floor breakdowns count the selected jobs without changing their dataset',()=>{
 const s=fresh(),data=A.sample(s),rows=A.rows(data,{timeframe:'all'},T),before=JSON.stringify(data),counts=A.floorCounts(rows);assert.deepEqual(counts.map(row=>row.unit),['Cardiology','Oncology','Pediatrics']);assert.equal(counts.reduce((n,row)=>n+row.count,0),rows.length);assert.deepEqual(A.floorCounts(rows.filter(row=>row.unit==='Oncology')),[{unit:'Oncology',count:24}]);assert.deepEqual(A.floorCounts([]),[]);assert.equal(JSON.stringify(data),before);
});
test('retired instruction-draft actions cannot change standing instructions',()=>{
 const s=fresh(),before=JSON.stringify(s);for(const action of ['instruction-draft','save-instruction-draft'])assert.throws(()=>tx(s,action,{unit:'Pediatrics',type:'reports',ids:['R1'],text:'Changed',mode:'revise'}),/Unknown action/);assert.equal(JSON.stringify(s),before);assert.equal(D.FLOOR_MAX,300);
});
test('availability rather than scheduled lead time anchors wait and turnaround',()=>{
 let s=request(fresh(),{availability_mode:'later',available_from:T+60*M});s=tx(s,'start',{job_id:'J001',ppe_confirmed:true},T+65*M);s=tx(s,'complete',{job_id:'J001',checks_confirmed:true},T+90*M);
 const q=A.overview(A.session(s),{timeframe:'all'},s.settings.now);assert.equal(q.wait.median,5);assert.equal(q.clean.median,25);assert.equal(q.turnaround.median,30);assert.equal(s.jobs[0].first_ready_at,T+60*M);
});
test('all closed attempts contribute cleaning time while turnaround includes queue interruptions',()=>{
 let s=request();s=tx(s,'start',{job_id:'J001',ppe_confirmed:true},T+5*M);s=tx(s,'release',{job_id:'J001'},T+15*M);s=tx(s,'start',{job_id:'J001',ppe_confirmed:true},T+25*M);s=tx(s,'complete',{job_id:'J001',checks_confirmed:true},T+40*M);
 const r=A.rows(A.session(s),{timeframe:'all'},s.settings.now)[0];assert.equal(r.wait,5);assert.equal(r.clean,25);assert.equal(r.turnaround,40);assert.equal(r.atStart.issued_at,T+5*M);
});
test('completed cohorts use actual completion rather than late recording or request time',()=>{
 let s=request();s=tx(s,'start',{job_id:'J001',ppe_confirmed:true},T+M);s=tx(s,'complete',{job_id:'J001',checks_confirmed:true,completed_at:T+10*M},T+DAY());
 const q=A.overview(A.session(s),{timeframe:'all'},s.settings.now);assert.equal(q.clean.median,9);assert.equal(q.turnaround.median,10);assert.equal(A.rows(A.session(s),{timeframe:'today'},s.settings.now).length,0);
 assert.ok(A.timeline(A.session(s),q.rows[0]).some(e=>e.label==='Completion recorded'&&e.at===T+DAY()));
 function DAY(){return 24*60*M;}
});
test('unfinished and cancelled requests are excluded, with no zero placeholders for empty data',()=>{
 let s=request();assert.equal(A.overview(A.session(s),{timeframe:'all'},T).count,0);s=tx(s,'cancel',{job_id:'J001'});const q=A.overview(A.session(s),{timeframe:'all'},T);assert.equal(q.count,0);assert.equal(q.wait.median,null);assert.equal(q.clean.n,0);
});
test('forecast snapshots survive revisions and clock-only views without growing on refresh',()=>{
 let s=request();s=tx(s,'assign',{job_id:'J001',worker_id:'maya'},T+M);const first=JSON.stringify(s.jobs[0].forecast_history[0]),count=s.jobs[0].forecast_history.length;
 D.snapshot(s,T+3*M);assert.equal(s.jobs[0].forecast_history.length,count);s=tx(s,'start',{job_id:'J001',ppe_confirmed:true},T+5*M);s=tx(s,'estimate',{job_id:'J001',minutes:40,reason:'Supplies were unavailable.'},T+10*M);
 assert.equal(JSON.stringify(s.jobs[0].forecast_history[0]),first);assert.equal(s.jobs[0].forecast_history.find(f=>f.stage==='cleaning').finish,T+25*M);assert.equal(s.jobs[0].forecast_history.at(-1).source,'estimate');
 s=tx(s,'complete',{job_id:'J001',checks_confirmed:true},T+35*M);const r=A.rows(A.session(s),{timeframe:'all'},s.settings.now)[0];assert.equal(r.start_error,10);assert.ok(Number.isFinite(r.before_error));
});
test('60+ forecasts remain lower bounds even when later revised to an exact forecast',()=>{
 let s=request();s=tx(s,'estimate',{job_id:'J001',minutes:60,at_least:true,reason:'Extra equipment requires cleaning.'});s=tx(s,'assign',{job_id:'J001',worker_id:'maya'});s=tx(s,'start',{job_id:'J001',ppe_confirmed:true},T+M);s=tx(s,'estimate',{job_id:'J001',minutes:10,reason:'Only final checks remain.'},T+65*M);s=tx(s,'complete',{job_id:'J001',checks_confirmed:true},T+75*M);
 const q=A.overview(A.session(s),{timeframe:'all'},s.settings.now);assert.equal(q.before.n,0);assert.equal(q.start.n,0);assert.equal(q.rows[0].atStart.at_least,true);
});
test('floor analysis uses room location rather than a worker’s current floor assignment',()=>{
 let s=completed();s=tx(s,'worker-floor',{worker_id:'maya',floor:'Oncology'});assert.equal(A.rows(A.session(s),{unit:'Pediatrics',timeframe:'all'},s.settings.now).length,1);assert.equal(A.rows(A.session(s),{unit:'Oncology',timeframe:'all'},s.settings.now).length,0);
 assert.throws(()=>A.rows(A.session(s),{unit:'Invalid'},s.settings.now),D.DomainError);assert.throws(()=>A.rows(A.session(s),{timeframe:'Invalid'},s.settings.now),D.DomainError);
});
test('recurring problems count unique jobs and distinguish extensions from reduced estimates',()=>{
 let s=request();s=tx(s,'estimate',{job_id:'J001',minutes:40,reason:'Supplies were unavailable.'});s=tx(s,'estimate',{job_id:'J001',minutes:50,reason:'Supplies still have not arrived.'});s=tx(s,'estimate',{job_id:'J001',minutes:10,reason:'Final checks only.'});s=tx(s,'start',{job_id:'J001',ppe_confirmed:true});s=tx(s,'complete',{job_id:'J001',checks_confirmed:true},T+15*M);
 s=tx(s,'report',{reporter_role:'nurse',job_id:'J001',description:'Equipment was discarded.'});s=tx(s,'report',{reporter_role:'nurse',job_id:'J001',description:'Another equipment issue.'});s=tx(s,'report',{reporter_role:'nurse',description:'A general issue.'});
 const p=A.problems(A.session(s),A.rows(A.session(s),{timeframe:'all'},s.settings.now));assert.equal(p.reported_jobs,1);assert.equal(p.extended_jobs,1);assert.equal(p.reports.length,2);assert.equal(p.delays.length,3);assert.equal(p.extensions.length,2);assert.ok(p.groups.some(g=>g.items.length===2&&g.job_ids.length===1));
});
test('linked sources follow completed-job cohorts even if reported outside the selected period',()=>{
 let s=request(D.newState(T-D.DAY,{seedDemo:false}));s=tx(s,'report',{reporter_role:'nurse',job_id:'J001',description:'Equipment issue.'},T-D.DAY+M);s=tx(s,'start',{job_id:'J001',ppe_confirmed:true},T-10*M);s=tx(s,'complete',{job_id:'J001',checks_confirmed:true},T+5*M);const data=A.session(s),p=A.problems(data,A.rows(data,{timeframe:'today'},T+40*M));assert.equal(p.reports.length,1);
});
test('sample analytics is deterministic, coherent, linked and isolated from the demo',()=>{
 const s=completed(),before=JSON.stringify(s),data=A.sample(s);assert.equal(JSON.stringify(s),before);assert.equal(data.jobs.length,72);assert.deepEqual(A.sample(s),data);assert.ok(data.jobs.every(j=>j.requested_at<=j.available_from&&j.available_from<=j.first_started_at&&j.completed_at<=s.settings.now));
 const ids=new Set(data.jobs.map(j=>j.id));assert.equal(ids.size,72);assert.ok([...data.reports,...data.delays].every(r=>ids.has(r.job_id)));assert.ok(data.delays.every(d=>d.reason.trim()));assert.ok(data.jobs.some(j=>j.attempts.length>1));
 for(const worker of data.workers){const intervals=data.jobs.filter(j=>j.worker_id===worker.id).map(j=>[j.first_started_at,j.completed_at]).sort((a,b)=>a[0]-b[0]);for(let i=1;i<intervals.length;i++)assert.ok(intervals[i-1][1]<=intervals[i][0]);}
 assert.equal(A.overview(A.session(s),{timeframe:'all'},s.settings.now).count,1);assert.equal(A.overview(data,{timeframe:'all'},s.settings.now).count,72);
});
test('loading sample statistics adds history and shared reports without changing active operations',()=>{
 const base=D.newState(T),data=A.sample(base),before=JSON.stringify({jobs:base.jobs,rooms:base.rooms,workers:base.workers,nurses:base.nurses,notifications:base.notifications});const s=tx(base,'sample-statistics',{history:data});
 assert.equal(s.settings.sample_statistics_loaded,true);assert.equal(s.analytics_history.jobs.length,72);assert.equal(s.reports.length,data.reports.length);assert.equal(s.delays.length,data.delays.length);assert.equal(JSON.stringify({jobs:s.jobs,rooms:s.rooms,workers:s.workers,nurses:s.nurses,notifications:s.notifications}),before);
 assert.ok([...s.reports,...s.delays].every(r=>r.origin==='statistics'&&r.status==='open'&&D.CATEGORIES[r.category]));assert.equal(A.overview(A.session(s),{timeframe:'all'},T).count,72);assert.equal(base.analytics_history.jobs.length,0);
});
test('invalid or repeated sample-history imports fail atomically',()=>{
 const s=fresh(),data=A.sample(s),before=JSON.stringify(s);for(const alter of[d=>{d.jobs[0].first_ready_at=d.jobs[0].completed_at+M;},d=>{d.reports[0].job_id='missing';},d=>{d.events[0].at=T+M;},d=>{d.delays[0].reason='';}]){const invalid=JSON.parse(JSON.stringify(data));alter(invalid);assert.throws(()=>tx(s,'sample-statistics',{history:invalid}),D.DomainError);assert.equal(JSON.stringify(s),before);}
 const loaded=tx(s,'sample-statistics',{history:data}),saved=JSON.stringify(loaded);assert.throws(()=>tx(loaded,'sample-statistics',{history:data}),/already loaded/);assert.equal(JSON.stringify(loaded),saved);
});
test('historical reports support grouped review without changing history',()=>{
 let s=tx(fresh(),'sample-statistics',{history:A.sample(fresh())});const history=JSON.stringify(s.analytics_history),report=s.reports[0];s=tx(s,'summarize-feedback',{filters:{type:'reports',timeframe:'all'}});const summary=s.feedback_summaries.at(-1),index=summary.groups.findIndex(g=>g.report_ids.includes(report.id));
 s=tx(s,'review-summary-group',{summary_id:summary.id,group_index:index,status:'reviewed'});assert.equal(s.reports.find(r=>r.id===report.id).status,'reviewed');assert.equal(JSON.stringify(s.analytics_history),history);assert.equal(s.jobs.length,0);
});
test('Statistics combines new completed work with history and exports and resets its shared data',()=>{
 let s=completed();s=tx(s,'sample-statistics',{history:A.sample(s)});assert.equal(A.overview(A.session(s),{timeframe:'all'},s.settings.now).count,73);assert.equal(s.jobs.length,1);const out=D.exportData(s);out.analytics_history.jobs[0].room_id='changed';assert.notEqual(s.analytics_history.jobs[0].room_id,'changed');s=tx(s,'reset');assert.equal(s.analytics_history.jobs.length,0);assert.equal(s.settings.sample_statistics_loaded,false);assert.equal(s.reports.length,0);assert.equal(s.delays.length,0);
});
test('sample timeframes, Basic/Extra and trend buckets use actual local completions',()=>{
 const s=fresh(),data=A.sample(s),all=A.overview(data,{timeframe:'all'},T),today=A.overview(data,{timeframe:'today'},T);assert.ok(today.count>0&&today.count<all.count);assert.ok(A.overview(data,{timeframe:'year'},T).count<72);assert.ok(all.basic.n>0&&all.extra.n>0);
 assert.equal(A.trend(all.rows,'count','all').reduce((n,b)=>n+b.value,0),72);assert.ok(A.trend(today.rows,'wait','today').every(b=>new Date(b.at).getDate()===new Date(T).getDate()));
});
