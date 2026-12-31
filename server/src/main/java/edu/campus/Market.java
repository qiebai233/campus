package edu.campus;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.time.Duration;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.*;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.context.request.*;
import org.springframework.http.HttpStatus;
import org.springframework.cloud.openfeign.EnableFeignClients;
import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootApplication
@EnableScheduling @EnableFeignClients
public class Market {
 public static void main(String[] args){SpringApplication.run(Market.class,args);}
}
@Component
class Base {
 @Autowired JdbcTemplate db;
 @Autowired StringRedisTemplate cache;
 @Autowired ObjectMapper json;
 long uid(){
  var r=((ServletRequestAttributes)RequestContextHolder.currentRequestAttributes()).getRequest();
  String token=r.getHeader("Authorization");
  if(token==null||token.isBlank())return 0;
  String id=cache.opsForValue().get("sess:"+token);
  if(id==null)return 0;
  long user=Long.parseLong(id);
  if(DemoPasswords.demo(user)){
   String current=cache.opsForValue().get("demo:generation:"+id);
   if(current!=null&&!current.equals(cache.opsForValue().get("demo:session:"+token)))return 0;
  }
  return user;
 }
 long login(){long u=uid();if(u==0)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"请登录");return u;}
 boolean has(String sql,Object... args){return db.queryForObject("select count(*) from "+sql,Long.class,args)>0;}
 void require(boolean ok,String msg){if(!ok)throw new ResponseStatusException(HttpStatus.CONFLICT,msg);}
 void admin(){require(has("accounts where id=? and admin=1",login()),"仅管理员可操作");}
 void seller(){require(has("accounts where id=? and verified=1 and score>=60",login()),"需通过实名审核且信用分至少60");}
 void note(long u,String b){db.update("insert into notices(uid,body) values(?,?)",u,b);}
 void event(long u,long i,String type,int w){if(u>0)db.update("insert into events(uid,item,kind,weight) values(?,?,?,?)",u,i,type,w);}
 void changed(long i){
  db.update("insert ignore into index_tasks(item,ver) select id,ver from items where id=?",i);
  cache.delete("detail:"+i);
 }
 String clean(String s,int max){require(s!=null&&!s.isBlank()&&s.length()<=max,"请检查输入长度");return s.strip();}
}
