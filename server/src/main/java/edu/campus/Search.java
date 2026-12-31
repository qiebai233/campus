package edu.campus;
import java.util.*;
import java.time.Duration;
import org.springframework.context.annotation.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.*;
import org.springframework.web.client.RestClient;
import org.springframework.http.MediaType;
import com.fasterxml.jackson.databind.JsonNode;
@RestController @Profile("search") @RequestMapping("/search")
class Search extends Base {
 final RestClient es=RestClient.create("http://es:9200");
 boolean ready;
 void sync(long id){
  var row=db.queryForMap("select * from items where id=?",id);
  es.put().uri("/market/_doc/"+id+"?version_type=external_gte&version="+row.get("ver"))
   .contentType(MediaType.APPLICATION_JSON).body(row).retrieve().toBodilessEntity();
 }
 @Scheduled(fixedDelay=3000) void index(){
  if(!ready){
   for(long id:db.queryForList("select id from items",Long.class))sync(id);
   ready=true;
  }
  for(var a:db.queryForList("select * from index_tasks order by id limit 80")){
   sync(((Number)a.get("item")).longValue());
   db.update("delete from index_tasks where id=?",a.get("id"));
  }
 }
 @GetMapping("/find") Object find(@RequestParam String q){
  clean(q,80);
  try{
   var match=Map.of("multi_match",Map.of("query",q,"fields",List.of("title^3","detail","category^2"),"operator","and"));
   var root=es.post().uri("/market/_search").contentType(MediaType.APPLICATION_JSON)
    .body(Map.of("size",60,"query",Map.of("bool",Map.of("must",List.of(match),"filter",List.of(Map.of("term",Map.of("state.keyword","LIVE")))))))
    .retrieve().body(JsonNode.class);
   var list=new ArrayList<Map<String,Object>>();
   for(var hit:root.path("hits").path("hits")){
    var a=hit.path("_source");
    if(has("items where id=? and state='LIVE' and ver=?",a.path("id").asLong(),a.path("ver").asLong()))list.add(json.convertValue(a,Map.class));
   }
   return list;
  }catch(org.springframework.web.client.RestClientException ex){
   return db.queryForList("select * from items where state='LIVE' and instr(concat(title,detail,category),?)>0 limit 30",q);
  }
 }
}
