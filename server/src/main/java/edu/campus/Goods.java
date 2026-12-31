package edu.campus;
import java.util.*;
import java.time.Duration;
import org.springframework.context.annotation.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.*;
import java.math.BigDecimal;
import java.util.concurrent.ThreadLocalRandom;
@RestController @Profile("goods") @RequestMapping("/goods")
class Goods extends Base {
 @PostMapping("/save") @Transactional long save(@RequestParam(defaultValue="0") long id,@RequestParam String title,@RequestParam String detail,@RequestParam String category,@RequestParam BigDecimal price,@RequestParam(defaultValue="") String photo){
  seller();long u=uid();
  require(price.signum()>0&&price.scale()<=2&&has("categories where name=?",category),"价格或分类无效");
  require(photo.isBlank()||photo.startsWith("https://")&&photo.length()<=500,"请使用 HTTPS 图片链接");
  title=clean(title,70);detail=clean(detail,500);
  if(id==0){
   db.update("insert into items(seller,title,detail,category,price,photo) values(?,?,?,?,?,?)",u,title,detail,category,price,photo);
   id=db.queryForObject("select last_insert_id()",Long.class);
  }else require(db.update("update items set title=?,detail=?,category=?,price=?,photo=?,state='REVIEW',ver=ver+1 where id=? and seller=? and stock=1 and state in ('REVIEW','REJECTED','LIVE')",title,detail,category,price,photo,id,u)==1,"无法编辑");
  db.update("delete from photos where item=?",id);
  if(!photo.isBlank())db.update("insert into photos(item,src,seq) values(?,?,1)",id,photo);
  changed(id);return id;
 }
 @PostMapping("/audit") @Transactional void audit(@RequestParam long id,@RequestParam boolean pass){
  admin();require(db.update("update items set state=?,ver=ver+1 where id=? and state='REVIEW'",pass?"LIVE":"REJECTED",id)==1,"不在审核中");
  changed(id);note(db.queryForObject("select seller from items where id=?",Long.class,id),pass?"商品已上架":"商品未通过审核");
 }
 @GetMapping("/list") Object list(@RequestParam(defaultValue="") String category,@RequestParam(defaultValue="0") long before){
  return db.queryForList("select * from items where state='LIVE' and (?='' or category=?) and (?=0 or id<?) order by id desc limit 30",category,category,before,before);
 }
 @GetMapping("/mine") Object mine(){return db.queryForList("select * from items where seller=? order by id desc",login());}
 @GetMapping("/detail") Object detail(@RequestParam long id)throws Exception{
  String key="detail:"+id;String s=cache.opsForValue().get(key);
  if(s==null){
   var a=db.queryForList("select * from items where id=? and state='LIVE'",id);
   s=a.isEmpty()?"null":json.writeValueAsString(a.get(0));
   cache.opsForValue().set(key,s,Duration.ofSeconds(a.isEmpty()?10:90+ThreadLocalRandom.current().nextInt(30)));
  }
  require(!s.equals("null"),"商品不可用");event(uid(),id,"VIEW",1);return json.readTree(s);
 }
 @PostMapping("/mark") @Transactional void mark(@RequestParam long id,@RequestParam String type,@RequestParam(defaultValue="true") boolean add){
  long u=login();String t=type.equals("cart")?"cart":"favorites";
  if(!add){db.update("delete from "+t+" where uid=? and item=?",u,id);return;}
  require(has("items where id=? and state='LIVE' and seller<>?",id,u),"商品不可选");
  if(db.update("insert ignore into "+t+" values(?,?)",u,id)==1&&t.equals("favorites"))event(u,id,"FAV",3);
 }
 @GetMapping("/marks") Object marks(@RequestParam String type){
  String t=type.equals("cart")?"cart":"favorites";
  return db.queryForList("select i.*,a.nick as sellerNick from items i join "+t+" f on f.item=i.id left join accounts a on a.id=i.seller where f.uid=? order by i.id desc",login());
 }
}
