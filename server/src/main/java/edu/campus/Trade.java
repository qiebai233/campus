package edu.campus;
import java.util.*;
import java.time.Duration;
import org.springframework.context.annotation.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.*;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.rabbit.connection.CorrelationData;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import java.util.concurrent.TimeUnit;

@RestController @Profile("trade") @RequestMapping("/trade")
class Trade extends Base {
 static final String Q="campus.buy";
 @Bean org.springframework.amqp.core.Queue buyQueue(){return new org.springframework.amqp.core.Queue(Q,true);}
 @Autowired RabbitTemplate mq;
 @Autowired Settlement settle;
 static final DefaultRedisScript<Long> reserve=new DefaultRedisScript<>("""
   if redis.call('exists',KEYS[1])==0 then return -1 end
   if tonumber(redis.call('get',KEYS[1]))<1 then return 0 end
   redis.call('decr',KEYS[1])
   redis.call('set',KEYS[2],ARGV[1],'EX',120)
   redis.call('expire',KEYS[1],120)
   return 1
   """,Long.class);
 static final DefaultRedisScript<Long> release=new DefaultRedisScript<>("""
   if redis.call('get',KEYS[2])==ARGV[1] then
     redis.call('del',KEYS[1],KEYS[2])
     return 1
   end
   return 0
   """,Long.class);
 List<String> keys(long i){return List.of("stock:{"+i+"}","owner:{"+i+"}");}
 @PostMapping("/buy") Object buy(@RequestParam long item,@RequestParam String rid,@RequestParam long ver){
  long u=login();require(rid.matches("[a-zA-Z0-9-]{8,48}"),"请求号无效");
  if(cache.hasKey("seen:"+rid))return result(rid);
  var k=keys(item);
  Long ok=cache.execute(reserve,k,rid);
  if(ok==-1){
   if(has("requests where rid=? and uid=?",rid,u))return result(rid);
   require(has("items where id=? and ver=? and state='LIVE' and stock=1 and seller<>?",item,ver,u),"价格或库存已变");
   cache.opsForValue().setIfAbsent(k.get(0),"1",Duration.ofSeconds(120));
   ok=cache.execute(reserve,k,rid);
  }
  if(ok!=1){
   if(rid.equals(cache.opsForValue().get(k.get(1)))&&has("requests where rid=? and uid=?",rid,u))return result(rid);
   return Map.of("state","BUSY","rid",rid);
  }
  try{
   if(db.update("insert ignore into requests(rid,uid,item,version_no) values(?,?,?,?)",rid,u,item,ver)==0){
    cache.execute(release,k,rid);return result(rid);
   }
  }catch(RuntimeException ex){cache.execute(release,k,rid);throw ex;}
  cache.opsForValue().set("seen:"+rid,"1",Duration.ofHours(12));
  publish(rid);return Map.of("state","PENDING","rid",rid);
 }
 void publish(String rid){
  var cd=new CorrelationData(UUID.randomUUID().toString());
  try{
   mq.convertAndSend("",Q,rid,cd);
   cd.getFuture().thenAccept(a->db.update("insert into mq_attempts(rid,confirmed) values(?,?)",rid,a.isAck()&&cd.getReturned()==null));
  }catch(Exception ex){db.update("insert into mq_attempts(rid,confirmed) values(?,0)",rid);}
 }
 @Scheduled(fixedDelay=5000) void sweep(){
  for(String id:db.queryForList("select rid from requests where state='PENDING' and created<now()-interval 5 second order by created limit 100",String.class))publish(id);
  for(String id:db.queryForList("select rid from orders where state='UNPAID' and created<now()-interval 15 minute limit 100",String.class))settle.expire(id);
 }
 @RabbitListener(queues=Q) void consume(String rid){
  long i=settle.create(rid);
  if(i>0)cache.execute(release,keys(i),rid);
 }
 @GetMapping("/result") Object result(@RequestParam String rid){return db.queryForMap("select rid,item,state from requests where rid=? and uid=?",rid,login());}
 @GetMapping("/orders") Object orders(){long u=login();return db.queryForList("""
    select o.*,i.title,i.category,i.photo,b.nick as buyerNick,s.nick as sellerNick
    from orders o
    left join items i on i.id=o.item
    left join accounts b on b.id=o.uid
    left join accounts s on s.id=o.seller
    where o.uid=? or o.seller=? order by o.created desc,o.rid desc
    """,u,u);}
 @PostMapping("/step") @Transactional void step(@RequestParam String rid,@RequestParam String action){
  long u=login();
  var row=db.queryForMap("select * from orders where rid=? and uid=? for update",rid,u);
  long i=((Number)row.get("item")).longValue();
  if(action.equals("cancel")){require(settle.cancel(rid),"无法取消");return;}
  boolean pay=action.equals("pay");require(pay||action.equals("finish"),"未知操作");
  String next=pay?"PAID":"DONE";
  require(db.update("update orders set state=? where rid=? and state=? and (?=0 or created>now()-interval 15 minute)",next,rid,pay?"UNPAID":"PAID",pay?1:0)==1,"订单状态已改变");
  if(pay)db.update("insert into payments(rid,amount) values(?,?)",rid,row.get("amount"));
  else {event(u,i,"BUY",5);db.update("update items set state='SOLD',ver=ver+1 where id=?",i);changed(i);}
  db.update("insert into order_log(rid,state) values(?,?)",rid,next);
  String title="「"+db.queryForObject("select title from items where id=?",String.class,i)+"」";
  note(u,pay?title+"已模拟支付，请与卖家约好交接时间。":title+"已确认交接，交易完成。");
  note(((Number)row.get("seller")).longValue(),pay?"买家已支付"+title+"，请安排交接。":"买家已确认收到"+title+"，交易完成。");
 }
 @PostMapping("/review") void review(@RequestParam String rid,@RequestParam int stars,@RequestParam String body){
  require(has("orders where rid=? and uid=? and state='DONE'",rid,login()),"仅成交买家可评价");
  db.update("insert into reviews values(?,?,?)",rid,stars,clean(body,300));
 }
}
@Component @Profile("trade")
class Settlement extends Base {
 @Transactional public long create(String rid){
  var a=db.queryForMap("select * from requests where rid=? for update",rid);
  if(!"PENDING".equals(a.get("state")))return 0;
  long i=((Number)a.get("item")).longValue(),u=((Number)a.get("uid")).longValue();
  boolean ok=db.update("update items set stock=stock-1,state='HELD',ver=ver+1 where id=? and ver=? and stock=1 and state='LIVE' and seller<>?",i,a.get("version_no"),u)==1;
  if(ok){
   db.update("insert into orders(rid,uid,item,seller,amount) select ?,?,id,seller,price from items where id=?",rid,u,i);
   db.update("delete from cart where uid=? and item=?",u,i);
   db.update("insert into order_log(rid,state) values(?,'UNPAID')",rid);
   db.update("insert into notices(uid,body) select seller,concat('「',title,'」有新订单，等待买家支付。') from items where id=?",i);
   db.update("insert into notices(uid,body) select ?,concat('「',title,'」订单已生成，请在 15 分钟内模拟支付。') from items where id=?",u,i);
   changed(i);
  }
  db.update("update requests set state=? where rid=?",ok?"CREATED":"REJECTED",rid);
  if(!ok)note(u,"库存或版本已变化，订单未生成");
  return ok?0:i;
 }
 @Transactional public void expire(String rid){if(has("orders where rid=? and state='UNPAID' and created<=now()-interval 15 minute",rid))cancel(rid);}
 public boolean cancel(String rid){
  if(db.update("update orders set state='CANCELLED' where rid=? and state='UNPAID'",rid)!=1)return false;
  long i=db.queryForObject("select item from orders where rid=?",Long.class,rid);
  require(db.update("update items set stock=1,state='LIVE',ver=ver+1 where id=? and state='HELD' and stock=0",i)==1,"库存状态冲突");
  db.update("insert into order_log(rid,state) values(?,'CANCELLED')",rid);
  db.update("""
    insert into notices(uid,body)
    select o.uid,concat('「',i.title,'」订单已取消，商品重新上架。')
    from orders o join items i on i.id=o.item where o.rid=?
    """,rid);
  changed(i);cache.execute(Trade.release,List.of("stock:{"+i+"}","owner:{"+i+"}"),rid);return true;
 }
}
