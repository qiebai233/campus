package edu.campus;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.nio.file.*;
import javax.tools.*;
import com.sun.source.util.JavacTask;

public class Check {
 static void check(boolean good,String msg){ if(!good)throw new AssertionError(msg); }
 static void parseSources() throws Exception {
  var compiler=ToolProvider.getSystemJavaCompiler();
  var diag=new DiagnosticCollector<JavaFileObject>();
  try(var files=compiler.getStandardFileManager(diag,null,java.nio.charset.StandardCharsets.UTF_8)){
   List<Path> src=new ArrayList<>();
   for(String folder:List.of("gateway/src","server/src"))
    try(var stream=Files.walk(Path.of(folder))){src.addAll(stream.filter(p->p.toString().endsWith(".java")).toList());}
   var t=(JavacTask)compiler.getTask(null,files,diag,List.of("--release","17","-proc:none"),null,files.getJavaFileObjectsFromPaths(src));
   t.parse();
   for(var entry:diag.getDiagnostics())check(entry.getKind()!=Diagnostic.Kind.ERROR,entry.toString());
   System.out.println("Java 17 source syntax: "+src.size()+" files (parse only)");
  }
 }
 static void recommend(){
  var history=Map.of(1L,1d);
  var matrix=Map.of(1L,Map.of(1L,1d,2L,1d),2L,Map.of(2L,1d),3L,Map.of(2L,1d,3L,1d));
  List<Map<String,Object>> rows=new ArrayList<>();
  for(long id:List.of(2L,3L,4L))rows.add(new HashMap<>(Map.of("id",id,"category",id==3?"books":"bike")));
  var r=Recommendation.rank(rows,matrix,history,Map.of(1L,"bike"));
  check(r.stream().map(e->e.get("id")).toList().equals(List.of(2L,4L,3L)),"wrong ranking");
  int i=0;for(var row:r)check(Math.abs((Double)row.get("score")-new double[]{.8142,.5500,.2036}[i++])<.00005,"score");
  System.out.println("Ranked IDs and scores: "+r);
  check(Recommendation.rank(rows,matrix,Map.of(),Map.of()).get(0).get("id").equals(3L),"cold start");
  System.out.println("Cold start: OK");
 }
 public static void main(String[] args)throws Exception{
  parseSources();recommend();
  var workers=Executors.newFixedThreadPool(16);
  try{
   for(int round=0;round<10;round++){
    var gate=new CountDownLatch(1);var stock=new AtomicInteger(1);var orders=ConcurrentHashMap.<Integer>newKeySet();
    var done=new ArrayList<Future<?>>();
    for(int i=0;i<100;i++){int buyer=i;done.add(workers.submit(()->{gate.await();if(stock.compareAndSet(1,0))orders.add(buyer);return null;}));}
    gate.countDown();for(var f:done)f.get();
    check(orders.size()==1&&stock.get()==0,"stock");
   }
   System.out.println("In-memory CAS example only: 10 rounds x 100 tasks, 16 workers; one winner each, zero stock. No HTTP or MQ.");
  }finally{workers.shutdownNow();}
 }
}
