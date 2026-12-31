package edu.campus;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.data.redis.core.ReactiveStringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import java.util.List;
@SpringBootApplication
public class Gateway {
 public static void main(String[] args){SpringApplication.run(Gateway.class,args);}
 @Bean GlobalFilter protect(ReactiveStringRedisTemplate redis){
  var script=new DefaultRedisScript<Long>("""
   local a=redis.call('hmget',KEYS[1],'t','n')
   local now=tonumber(ARGV[1])
   local n=math.min(10,(tonumber(a[2]) or 10)+math.max(0,now-(tonumber(a[1]) or now))*0.005)
   if n<1 then return 0 end
   redis.call('hset',KEYS[1],'n',n-1,'t',now)
   redis.call('expire',KEYS[1],10)
   return 1
   """,Long.class);
  return (e,c)->{
   String p=e.getRequest().getURI().getPath();
   if(!p.equals("/trade/buy"))return c.filter(e);
   String token=e.getRequest().getHeaders().getFirst("Authorization");
   return redis.opsForValue().get("sess:"+token).defaultIfEmpty("guest")
    .flatMap(uid->redis.execute(script,List.of("bucket:"+uid),List.of(""+System.currentTimeMillis())).next())
    .flatMap(ok->{if(ok==1)return c.filter(e);
     e.getResponse().setStatusCode(HttpStatus.TOO_MANY_REQUESTS);return e.getResponse().setComplete();});
  };
 }
}
