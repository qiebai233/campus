'use strict';
module.exports=function buildApps(docker,compose,read,run,say){
 function resolve(tag){
  const sources=['public.ecr.aws/docker/library/'+tag,'docker.io/library/'+tag];
  for(const image of sources){
   if(read(docker,['image','inspect','--format','{{.Id}}',image])){
    say('使用本地镜像 '+image);
    return image;
   }
  }
  for(const image of sources){
   say('正在下载 '+image);
   if(run(docker,['pull',image]))return image;
   say('下载失败 '+image);
  }
  throw Error(tag+' 两个来源均下载失败。已保留下载成功的镜像，请检查网络或换用手机热点后重新选 3。');
 }
 say('检查构建镜像（本地缓存 → Amazon ECR Public → Docker Hub）');
 const java={JRE_IMAGE:resolve('eclipse-temurin:17-jre'),MAVEN_IMAGE:resolve('maven:3.9-eclipse-temurin-17')};
 const web={NODE_IMAGE:resolve('node:22-alpine'),NGINX_IMAGE:resolve('nginx:alpine')};
 for(const [service,images] of [['user',java],['gateway',java],['web',web]]){
  const args=Object.entries(images).flatMap(([k,v])=>['--build-arg',k+'='+v]);
  if(!compose(['build',...args,service]))throw Error(service+' 构建失败，请查看上方编译或下载错误。');
 }
 if(!compose(['up','-d','--no-build','--pull','never','--no-deps','user','goods','trade','search','recommend','gateway','web'])){
  throw Error('应用容器启动失败，请查看上方 Docker 错误。');
 }
};
