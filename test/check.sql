-- 等待队列、补发及消费者均稳定后执行。每条查询都应返回空集
SELECT item,COUNT(*) n FROM orders WHERE state<>'CANCELLED' GROUP BY item HAVING n>1;
SELECT i.id,i.stock,i.state,COUNT(o.rid) n FROM items i LEFT JOIN orders o ON i.id=o.item AND o.state<>'CANCELLED'
GROUP BY i.id,i.stock,i.state HAVING i.stock+n<>1 OR (i.stock=1 AND i.state IN ('HELD','SOLD')) OR (i.stock=0 AND i.state NOT IN ('HELD','SOLD'));
SELECT r.rid,r.state,o.state FROM requests r LEFT JOIN orders o ON o.rid=r.rid
WHERE r.state='PENDING' OR (r.state='CREATED' AND o.rid IS NULL) OR (r.state='REJECTED' AND o.rid IS NOT NULL);
SELECT o.rid FROM orders o LEFT JOIN requests r ON r.rid=o.rid LEFT JOIN payments p ON p.rid=o.rid
WHERE r.rid IS NULL OR r.uid<>o.uid OR r.item<>o.item OR (o.state IN ('PAID','DONE'))<>(p.rid IS NOT NULL) OR p.amount<>o.amount;
SELECT p.rid FROM payments p LEFT JOIN orders o ON o.rid=p.rid WHERE o.rid IS NULL;
SELECT a.id FROM accounts a LEFT JOIN credit_log l ON l.uid=a.id GROUP BY a.id,a.score HAVING a.score<>100+coalesce(sum(l.delta),0);
