SET NAMES utf8mb4;
CREATE TABLE accounts (id bigint primary key auto_increment, nick varchar(40) unique not null, verified bool default false, score int default 100, admin bool default false) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE identities (uid bigint primary key, realname varchar(40), student_no varchar(32) unique, state varchar(16), created timestamp default current_timestamp, index(state)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE cases_log (id bigint primary key auto_increment, reporter bigint, target bigint, item bigint, kind varchar(16), reason varchar(300), state varchar(12) default 'OPEN', unique(reporter,item,kind), index(state)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE credit_log (case_id bigint primary key, uid bigint, delta int, created timestamp default current_timestamp, index(uid)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE categories (name varchar(32) primary key) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE items (id bigint primary key auto_increment, seller bigint, title varchar(70), detail varchar(500), category varchar(32), price decimal(10,2), photo varchar(500), state varchar(16) default 'REVIEW', stock int default 1, ver bigint default 1, created timestamp default current_timestamp, check(stock in (0,1)), check(price>0), index(state,category,id), index(seller)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE photos (id bigint primary key auto_increment, item bigint, src varchar(500), seq int, unique(item,seq)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE favorites (uid bigint, item bigint, primary key(uid,item)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE cart (uid bigint, item bigint, primary key(uid,item)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE requests (version_no bigint not null, rid varchar(48) character set ascii collate ascii_bin primary key, uid bigint, item bigint, state varchar(16) default 'PENDING', created timestamp default current_timestamp, index(state,created), index(uid,item)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE orders (rid varchar(48) character set ascii collate ascii_bin primary key, uid bigint, item bigint, seller bigint, amount decimal(10,2), state varchar(16) default 'UNPAID', created timestamp default current_timestamp, active_item bigint generated always as (if(state='CANCELLED',NULL,item)) stored, unique(active_item), index(uid,created), index(seller,created)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE payments (rid varchar(48) character set ascii collate ascii_bin primary key, amount decimal(10,2), paid_at timestamp default current_timestamp) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE reviews (rid varchar(48) character set ascii collate ascii_bin primary key, stars int, body varchar(300), check(stars between 1 and 5)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE events (id bigint primary key auto_increment, uid bigint, item bigint, kind varchar(12), weight int, created timestamp default current_timestamp, index(uid,item), index(item,uid)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE impressions (id bigint primary key auto_increment, uid bigint, item bigint, model varchar(24), created timestamp default current_timestamp, index(uid,created)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE messages (id bigint primary key auto_increment, sender bigint, recipient bigint, item bigint, body varchar(500), created timestamp default current_timestamp, index(recipient,id), index(sender,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE notices (id bigint primary key auto_increment, uid bigint, body varchar(300), created timestamp default current_timestamp, index(uid,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE order_log (id bigint primary key auto_increment, rid varchar(48) character set ascii collate ascii_bin, state varchar(16), created timestamp default current_timestamp, index(rid,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE index_tasks (id bigint primary key auto_increment, item bigint, ver bigint, unique(item,ver)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE audit_log (id bigint primary key auto_increment, actor bigint, action_name varchar(50), subject bigint, created timestamp default current_timestamp, index(actor,created)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE risk_appeals (id bigint primary key auto_increment, case_id bigint unique, body varchar(500), state varchar(16), index(state)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE mq_attempts (id bigint primary key auto_increment, rid varchar(48) character set ascii collate ascii_bin, confirmed bool, created timestamp default current_timestamp, index(rid,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO accounts(nick,verified,admin) VALUES ('管理',1,1),('小林',1,0),('小赵',1,0),('新同学',0,0);
INSERT INTO categories VALUES ('出行'),('教材'),('数码'),('生活');
INSERT INTO items(seller,title,detail,category,price,state) VALUES
(2,'蓝色通勤自行车','后刹车需调整，图书馆东门交接','出行',80,'LIVE'),
(2,'数据结构 第三版','有少量笔记，理工楼面交','教材',12,'LIVE'),
(3,'可折叠台灯','三档调光，附充电线','生活',18,'LIVE'),
(2,'自行车锁','带两把钥匙','出行',8,'LIVE');
INSERT INTO events(uid,item,kind,weight) VALUES(2,2,'VIEW',1),(2,4,'FAV',3),(3,2,'VIEW',1);

