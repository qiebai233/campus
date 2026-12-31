package edu.campus;
import java.util.*;
import java.time.Duration;
import org.springframework.context.annotation.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.*;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import java.util.concurrent.*;
import org.springframework.data.redis.core.StringRedisTemplate;

@RestController @Profile("user") @RequestMapping("/user")
class Users extends Base {
 @Value("${DEMO_KEY}") String key;
 @Value("${ADMIN_KEY}") String adminKey;
 @Autowired Live live;
 @Value("${LOCAL_DEMO_PASSWORDS:false}") boolean localDemo;

 @jakarta.annotation.PostConstruct
 void setupPasswords(){
  if(localDemo) db.execute("create table if not exists demo_passwords (uid bigint primary key, password_hash varchar(128) not null) engine=InnoDB");
 }

 private void lockAccount(long id) {
  require(!db.queryForList("select id from accounts where id=? for update",Long.class,id).isEmpty(),"账号或密码不正确");
 }

 @PostMapping("/login") @Transactional
 Map<String,Object> enter(@RequestParam long id,@RequestParam String code){
  if(localDemo && DemoPasswords.demo(id)){
   lockAccount(id);
   var hashes=db.queryForList("select password_hash from demo_passwords where uid=?",String.class,id);
   require(DemoPasswords.matches(id,code,hashes.isEmpty()?null:hashes.get(0)),"账号或密码不正确");
  } else {
   require(has("accounts where id=?",id)&&(has("accounts where id=? and admin=1",id)?adminKey:key).equals(code),"账号或密码不正确");
  }
  var t=UUID.randomUUID().toString();
  var lifetime=Duration.ofHours(2);
  if(DemoPasswords.demo(id)){
   var generation=cache.opsForValue().get("demo:generation:"+id);
   if(generation!=null) cache.opsForValue().set("demo:session:"+t,generation,lifetime);
  }
  cache.opsForValue().set("sess:"+t,""+id,lifetime);
  return Map.of("token",t,"id",id);
 }

 // Per-account PIN with five attempts. A wrong attempt never extends its lifetime.
 static final org.springframework.data.redis.core.script.DefaultRedisScript<Long> consume =
   new org.springframework.data.redis.core.script.DefaultRedisScript<>("""
    local value=redis.call('GET',KEYS[1])
    if not value then return 0 end
    local pin,tries=string.match(value,'^(%d+):(%d+)$')
    if not pin then return 0 end
    if pin==ARGV[1] then
      redis.call('DEL',KEYS[1])
      return 1
    end
    if tonumber(tries)<=1 then
      redis.call('DEL',KEYS[1])
    else
      redis.call('SET',KEYS[1],pin..':'..(tonumber(tries)-1),'KEEPTTL')
    end
    return 0
    """,Long.class);

 @PostMapping("/reset-password") @Transactional
 void resetPassword(@RequestParam long id,@RequestParam String pin,@RequestParam String password){
  require(localDemo && DemoPasswords.demo(id),"仅支持本机演示账号 1 至 4");
  require(pin.matches("[0-9]{6}"),"请输入六位验证码");
  require(password.length()>=3 && password.length()<=64 && password.equals(password.strip()),"密码需为 3 至 64 位，首尾不能包含空格");
  lockAccount(id);
  require(Long.valueOf(1).equals(cache.execute(consume,List.of("demo:reset:"+id),pin)),"验证码不正确或已失效，请核对账号与验证码");
  String hash=DemoPasswords.hash(password);
  db.update("insert into demo_passwords(uid,password_hash) values(?,?) on duplicate key update password_hash=?",id,hash,hash);
  cache.opsForValue().set("demo:generation:"+id,UUID.randomUUID().toString());
 }
 @GetMapping("/me") Map<String,Object> me(){
  long u=login();
  var profile=db.queryForMap("select id,nick,verified,score,admin from accounts where id=?",u);
  profile.put("creditHistory",db.queryForList("""
    select l.case_id,l.delta,l.created,c.kind from credit_log l
    join cases_log c on c.id=l.case_id where l.uid=?
    order by l.created desc,l.case_id desc limit 10
    """,u));
  return profile;
 }
 @PostMapping("/nickname") @Transactional
 Map<String,Object> rename(@RequestParam String nick){
  long u=login();
  String name=nick.strip().replaceAll("^[\\p{Z}]+|[\\p{Z}]+$","");
  require(!name.isBlank() && name.codePointCount(0,name.length())<=16 &&
          name.codePoints().noneMatch(c -> Character.isISOControl(c) || Character.getType(c)==Character.FORMAT),
          "昵称需为 1 至 16 个可见字符");
  require(!List.of("系统","系统通知","系统消息","林间集官方").contains(name),"请换一个非系统昵称");
  try{
   db.update("update accounts set nick=? where id=?",name,u);
  }catch(org.springframework.dao.DuplicateKeyException e){
   throw new org.springframework.web.server.ResponseStatusException(
     org.springframework.http.HttpStatus.CONFLICT,"这个昵称已被使用，请换一个");
  }
  return me();
 }
 @PostMapping("/verify") @Transactional void verify(@RequestParam String name,@RequestParam String no){
  long u=login();
  require(!has("accounts where id=? and verified=1",u),"已通过");
  db.update("delete from identities where uid=? and state='REJECTED'",u);
  db.update("insert into identities(uid,realname,student_no,state) values(?,?,?,'WAIT')",u,clean(name,40),clean(no,32));
 }
 @GetMapping("/queue") Object queue(){
  admin();
  return Map.of("people",db.queryForList("""
    select i.*,a.nick from identities i left join accounts a on a.id=i.uid
    where i.state='WAIT' order by i.created,i.uid
    """),"cases",db.queryForList("""
    select c.*,a.nick as reporterNick,b.nick as targetNick,i.title as itemTitle
    from cases_log c left join accounts a on a.id=c.reporter
    left join accounts b on b.id=c.target left join items i on i.id=c.item
    where c.state='OPEN' order by c.id
    """),"goods",db.queryForList("""
    select i.*,a.nick as sellerNick from items i left join accounts a on a.id=i.seller
    where i.state='REVIEW' order by i.created,i.id
    """),
  "stats",db.queryForMap("select (select count(*) from orders where state='DONE') completed,(select count(*) from impressions) impressions,(select count(*) from events where kind='VIEW') views"));
 }
 @PostMapping("/audit") @Transactional void audit(@RequestParam long id,@RequestParam boolean pass){
  admin();require(db.update("update identities set state=? where uid=? and state='WAIT'",pass?"OK":"REJECTED",id)==1,"已处理");
  db.update("update accounts set verified=? where id=?",pass,id);
  db.update("insert into audit_log(actor,action_name,subject) values(?,?,?)",uid(),"VERIFY_"+pass,id);
  note(id,pass?"校园认证通过":"认证未通过，请核对信息");
 }
 @PostMapping("/report") void report(@RequestParam long item,@RequestParam String reason,@RequestParam String kind){
  long u=login();long target=db.queryForObject("select seller from items where id=?",Long.class,item);
  require(target!=u&&List.of("REPORT","DISPUTE").contains(kind),"举报对象或类型有误");
  if(kind.equals("DISPUTE"))require(has("orders where uid=? and item=? and state in ('PAID','DONE')",u,item),"需要已支付订单");
  db.update("insert into cases_log(reporter,target,item,kind,reason) values(?,?,?,?,?)",u,target,item,kind,clean(reason,300));
 }
 @PostMapping("/judge") @Transactional void judge(@RequestParam long id,@RequestParam boolean pass){
  admin();require(db.update("update cases_log set state=? where id=? and state='OPEN'",pass?"UPHELD":"DISMISSED",id)==1,"已处理");
  var c=db.queryForMap("select * from cases_log where id=?",id);
  long u=((Number)c.get("target")).longValue();
  if(pass){
   int d="DISPUTE".equals(c.get("kind"))?20:10;
   int old=db.queryForObject("select score from accounts where id=? for update",Integer.class,u);
   db.update("update accounts set score=greatest(score-?,0) where id=?",d,u);
   db.update("insert into credit_log values(?,?,?,now())",id,u,-Math.min(d,old));
   note(u,"核实案件 "+id+"，信用分扣减 "+Math.min(d,old));
  }
  db.update("insert into audit_log(actor,action_name,subject) values(?,?,?)",uid(),"JUDGE_"+pass,id);
  note(((Number)c.get("reporter")).longValue(),"案件 "+id+(pass?" 已成立":" 未成立"));
 }
 @GetMapping("/inbox") Object inbox(){
  long u=login();
  var chats=db.queryForList("""
    select m.*,a.nick as peerNick,i.title as itemTitle
    from messages m
    left join accounts a on a.id=case when m.sender=? then m.recipient else m.sender end
    left join items i on i.id=m.item
    where m.recipient=? or m.sender=? order by m.id desc limit 60
    """,u,u,u);
  return Map.of("chat",chats,"notes",db.queryForList(
    "select * from notices where uid=? order by id desc limit 40",u));
 }
 @PostMapping("/ticket") String ticket(){
  String k=UUID.randomUUID().toString();cache.opsForValue().set("ws:"+k,""+login(),Duration.ofSeconds(30));return k;
 }
 @PostMapping("/send") void send(@RequestParam long item,@RequestParam long to,@RequestParam String body){
  long u=login();require(u!=to&&has("accounts where id=?",to)&&has("items where id=? and seller in (?,?)",item,u,to),"会话不匹配");
  db.update("insert into messages(sender,recipient,item,body) values(?,?,?,?)",u,to,item,clean(body,500));
  live.push(to);live.push(u);
 }
}
@Component @Profile("user")
class Live extends TextWebSocketHandler {
 @Autowired StringRedisTemplate cache;
 final Map<WebSocketSession,String> sessions=new ConcurrentHashMap<>();
 public void afterConnectionEstablished(WebSocketSession s)throws Exception{
  String q=s.getUri().getQuery();
  String u=q!=null&&q.startsWith("t=")?cache.opsForValue().getAndDelete("ws:"+q.substring(2)):null;
  if(u==null){s.close(CloseStatus.POLICY_VIOLATION);return;}
  sessions.put(s,u);
 }
 public void afterConnectionClosed(WebSocketSession s,CloseStatus status){sessions.remove(s);}
 void push(long uid){sessions.forEach((s,u)->{if(u.equals(""+uid))try{synchronized(s){s.sendMessage(new TextMessage("refresh"));}}catch(Exception e){sessions.remove(s);}});}
}
@Configuration @Profile("user") @EnableWebSocket
class Sockets implements WebSocketConfigurer {
 @Autowired Live live;
 public void registerWebSocketHandlers(WebSocketHandlerRegistry r){r.addHandler(live,"/ws").setAllowedOriginPatterns("*");}
}
