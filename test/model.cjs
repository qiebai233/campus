// 仅对照事务状态与排序公式，非 Spring/JMeter 集成测试。node test/model.cjs
function run(){
 let paths=0, rejected=0, accepted=0, checks=0
 const fail=(s)=>{throw Error(s)}
 function explore(a,rest){
  if(!rest.length){paths++;if(a.sold===null)fail("missing");return}
  for(let j=0;j<rest.length;j++){
   let r=rest[j],b={...a,result:{...a.result}}
   if(!b.result[r]){
     if(b.stock===1){b.stock--;b.sold=r;b.result[r]='CREATED';accepted++}
     else{b.result[r]='REJECTED';rejected++}
   }
   checks++
   let n=Object.values(b.result).filter(x=>x==='CREATED').length
   if(n>1||b.stock+n!==1||b.stock<0)fail("stock")
   explore(b,rest.filter((_,k)=>j!==k))
  }
 }
 explore({stock:1,sold:null,result:{}},['A','B','C','D','A','B'])
 function cos(x,y){return x.reduce((s,t,i)=>s+t*y[i],0)/(Math.hypot(...x)*Math.hypot(...y)||1)}
 const scores=[[1,[0,1,0]],[0,[0,1,1]],[1,[0,0,0]]].map(([c,y])=>{
  const n=y.filter(Boolean).length
  return +(.55*c+.35*cos([1,1,0],y)+.10*n/(5+n)).toFixed(4)
 })
 let race=[]
 for(const ops of [['PAY','CANCEL'],['CANCEL','PAY']]){
  let s='UNPAID',stock=0
  for(const op of ops)if(s==='UNPAID'){s=op==='PAY'?'PAID':'CANCELLED';if(s==='CANCELLED')stock++}
  if(stock!==+(s==='CANCELLED'))fail("race")
  race.push([s,stock])
 }
 return {paths,checks,accepted,rejected,scores,race}
}
console.log(JSON.stringify(run(),null,2))
