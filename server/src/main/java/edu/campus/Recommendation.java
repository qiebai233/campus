package edu.campus;
import java.util.*;
/** Shared by the Spring endpoint and offline regression tests. */
public final class Recommendation {
 private Recommendation(){}
 static double cosine(Map<Long,Double> a,Map<Long,Double> b){
  double dot=0,x=0,y=0;
  for(var e:a.entrySet()){double t=e.getValue();dot+=t*b.getOrDefault(e.getKey(),0d);x+=t*t;}
  for(double t:b.values())y+=t*t;
  return x*y==0?0:dot/Math.sqrt(x*y);
 }

 public static List<Map<String,Object>> rank(List<Map<String,Object>> rows,
      Map<Long,Map<Long,Double>> matrix,Map<Long,Double> history,Map<Long,String> cats){
  double sum=history.values().stream().mapToDouble(x->x).sum();
  for(var r:rows){
   long id=((Number)r.get("id")).longValue();
   var vec=matrix.getOrDefault(id,Map.of());
   double cf=0,content=0;
   for(var e:history.entrySet()){
    long i=e.getKey();double w=e.getValue();
    if(i!=id)cf+=w*cosine(vec,matrix.get(i));
    if(cats.get(i).equals(r.get("category")))content+=w;
   }
   double hot=vec.size()/(5.0+vec.size());
   double score=sum==0?hot:(0.55*content+0.35*cf)/sum+0.10*hot;
   r.put("score",score);r.put("why",sum==0?"校内热度":content>0?"同类兴趣":cf>0?"相似行为":"近期上架");
  }
  rows.sort(Comparator.comparingDouble((Map<String,Object> r)->(Double)r.get("score")).reversed());
  var out=rows.subList(0,Math.min(10,rows.size()));

  return out;
 }
}
