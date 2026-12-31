package edu.campus;
import java.util.*;
import java.time.Duration;
import org.springframework.context.annotation.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.*;
@RestController @Profile("recommend") @RequestMapping("/recommend")
class Rank extends Base {
 @GetMapping("/feed") Object feed(){
  long u=uid();
  Map<Long,Map<Long,Double>> matrix=new HashMap<>();
  Map<Long,Double> history=new HashMap<>(); Map<Long,String> cats=new HashMap<>();
  for(var r:db.queryForList("select e.uid,e.item,i.category, max(e.weight) w from events e join items i on e.item=i.id where e.created>=now()-interval 30 day group by e.uid,e.item,i.category")){
   long v=((Number)r.get("uid")).longValue(),i=((Number)r.get("item")).longValue();double w=((Number)r.get("w")).doubleValue();
   matrix.computeIfAbsent(i,k->new HashMap<>()).put(v,w);
   if(v==u){history.put(i,w);cats.put(i,""+r.get("category"));}
  }
  var rows=db.queryForList("select * from items where state='LIVE' and seller<>? order by id desc limit 300",u);
  double sum=history.values().stream().mapToDouble(x->x).sum();
  var out=Recommendation.rank(rows,matrix,history,cats);
  for(var r:out)db.update("insert into impressions(uid,item,model) values(?,?,?)",u,r.get("id"),sum==0?"hot":"mix-v1");
  return out;
 }
}
