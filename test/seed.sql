-- 仅在隔离演示库中运行
INSERT IGNORE INTO accounts(id,nick,verified)
WITH RECURSIVE seq AS (SELECT 1 AS n UNION ALL SELECT n+1 FROM seq WHERE n<500)
SELECT 1000+n,concat('测试买家',n),1 FROM seq;
INSERT INTO items(seller,title,detail,category,price,state) VALUES (2,'压测自行车','仅用于本轮压测','出行',80,'LIVE');
SELECT last_insert_id() AS item,1 AS ver;
