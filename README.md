首次使用请通过 ResetCode.cmd 设置演示密码，或在本机 .env 中设置 DEMO_INITIAL_1 至 DEMO_INITIAL_4。小程序需在微信开发者工具中配置自己的 AppID 并构建 npm。

# 林间集 · 校园闲置交易平台

## 换电脑与前端开发

双击 Open-Web.cmd 打开 Docker 网页。5174 为默认入口，5173 兼容旧书签。修改前端后双击 Update-Web.cmd，只更新网页容器。开发时使用 Dev-Web.cmd 在 5175 查看热更新。

请先阅读 START-HERE.txt。双击 full.cmd 构建 Docker 演示版并打开 5174（兼容 5173）。保留后端运行，双击 Dev-Web.cmd 打开 5175 热更新版，也可进入 web 执行 npm install、npm test 和 npm run build。前端通过 /api 和 /ws 访问网关，开发版与演示版共享数据。新电脑首次安装依赖需要联网，建议使用 Node.js 22 或更新的 LTS。

## Windows 部署向导

请完整解压到普通文件夹。双击 Setup.cmd 打开中文菜单。该入口使用现有 Node.js 运行，支持系统 PATH 并兼容原电脑 D 盘路径。菜单 6 检查环境并生成本地 .env。已有配置会保留。请勿把口令贴在聊天或公开的代码仓库中。

1. **只要运行完整服务，先选 2**。安装需要访问 Microsoft 与 Docker 的软件源。若找不到 WinGet，请在 Microsoft Store 更新“应用安装程序”。Windows 10 专业版 22H2 已结束常规支持，Docker Desktop 是否可用需结合官方支持条件、虚拟化与系统实际状态判断。向导不升级操作系统。
2. 若未启用 WSL 和虚拟机平台，可右键 Enable-WSL.cmd 选择“以管理员身份运行”。仅此文件需要以管理员身份手动启动。确认后通过 Windows 自带的 DISM 启用上述两项功能，无自动重启。按 Windows 提示保存工作并自行重启，再以普通用户运行 Setup.cmd 选择 2 安装或更新 WSL，检查版本后安装 Docker Desktop。若提示硬件虚拟化未启用，应先查阅设备厂家说明。不可用时请保留错误信息。
3. 首次打开 Docker Desktop 时自行确认许可与所需的系统授权，等待 Linux 引擎运行。在 Setup.cmd 选择 3，启动五个服务、网关、网页、MySQL、Redis、RabbitMQ、Nacos 和 Elasticsearch。该步骤需要联网拉取镜像、Java 和前端依赖。通过基础路由检查后访问 http://127.0.0.1:5174 。账号 1 至 4 的初始密码见 START-HERE.txt。完整服务的界面和数据与离线版分开。用 docker compose stop 停止，不会移除卷。
4. 选 1 下载 Maven 和 JMeter。可事先把 Apache 官方发布的 apache-maven-3.9.16-bin.zip 和 apache-jmeter-5.6.3.zip 放到“下载”目录或项目的 .tools 目录。向导核验后解压到项目内，不改全局 PATH。若需在本机编译，选 5 安装 JDK 17 后重新打开命令提示符，在项目目录执行 build.cmd。只使用 Docker 构建时无需单独安装 Maven 或 JDK。
5. 选 4 安装微信开发者工具，导入 mini 文件夹并配置测试账号。菜单不会代为接受许可、登录账号或自动重启。

启动成功仅说明页面和基础路由可用。实际订单、并发和小程序请分别联调。

## 现在看演示

解压到普通文件夹后双击 start.cmd，或直接用 Edge / Chrome 打开 offline/index.html。无需安装软件。页面右上角可切换角色，底部按钮可以恢复本机样例数据。请不要输入真实身份、支付资料或私人信息。

- 选择小赵，在市场中搜索自行车，点查看后加入购物车。下单后可取消、模拟支付、确认交接和提交评价。
- 用小赵给小林议价，切换到小林，打开消息并回复。切换到新同学，提交模拟认证。管理员通过后，新同学即可发布，商品通过审核后才会出现。
- 选择抢购实验。每次都在一个独立的 IndexedDB 实验记录上提交 100 次读写事务。橙色标记展示胜出者。该实验不能证明真实网络接口吞吐量、消息可靠性或数据库一致性。

离线版内嵌商品图片和客户端逻辑，使用原网页的部分操作方法，由浏览器本地数据和独立界面模拟接口、身份与消息。数据仅供同一浏览器中的演示，不含 Vue 运行时、远程推送或真实服务端。切换身份请在当前操作完成后进行。下方完整工程使用独立的数据源、Vue 网页与小程序。

## Windows 工具入口

| 文件 | 用途 |
| --- | --- |
| start.cmd | 本机打开离线页 |
| env.cmd | 在当前命令提示符会话接入 D 盘的 Node、Git、PyCharm JBR 及本项目工具目录，不修改系统环境变量 |
| check.cmd | 按 Java 17 编译共享推荐类，解析 Java 源码语法，运行推荐、冷启动、并发示例和订单状态模型 |
| full.cmd | 检查 Docker Linux 引擎与 Compose，首次启动生成 .env，在本机构建完整服务并检查商品列表、推荐接口 |
| tools.cmd | 可选，联网下载 Maven 3.9.16 和 JMeter 5.6.3 到 .tools 并按 Apache 公布的 SHA-512 核验。已有安装目录会保留 |
| build.cmd | 用本机 Maven 编译网关及后端，建议使用 JDK 17，首次需联网。使用容器构建时不必执行 |
| test/ui.cjs | 开发者可选的离线页自动化测试。需 Node、Playwright 和 Edge，从项目根目录执行 node test/ui.cjs |

Spring 工程完整启动推荐用 Docker Desktop 的 Linux 容器和 Compose v2，无需另装宿主机 Maven 和 MySQL 等服务。请先核对操作系统支持条件、WSL 版本、硬件虚拟化和网络。在符合条件的设备上装好并启动 Docker 后运行 full.cmd。脚本不改动 Windows 功能或执行策略，不会自动重启主机。首次构建会下载镜像和依赖，占用本地磁盘。测试完毕可在项目目录执行 docker compose stop。不要公开 .env 或把测试环境暴露在公网。

- Docker 官方安装要求 https://docs.docker.com/desktop/setup/install/windows-install/
- WSL 官方说明 https://learn.microsoft.com/windows/wsl/install
- Maven 官方发布 https://maven.apache.org/download.cgi
- JMeter 官方发布 https://jmeter.apache.org/download_jmeter.cgi

本机验证了离线页面交互、推荐计算及状态模型。完整 Spring 依赖构建、数据库和消息中间件联调、微信开发者工具、JMeter 均待验证。下文为完整工程的手动运行说明。若已用 full.cmd 自动生成 .env，请保留该文件，跳过重新生成口令步骤。

## 网页端操作

- 消息中心左侧按联系人整理会话，系统通知置顶。可以搜索联系人、商品或消息内容。右侧选择关联商品后，按 Enter 发送，Shift + Enter 换行。已读位置按账号保存在当前浏览器。
- 管理中心仅管理员可见。校园认证和商品审核按申请时间从早到晚排列，举报与纠纷按编号升序排列。点击表头可以切换排序，提交审核前请核对弹窗详情。
- 我的订单默认从新到旧显示，支持区分买入、卖出，按状态筛选并搜索。点击交易对象可进入私信。我的收藏可以按价格排序，购物车只合计在售商品，逐件下单。
- 更新已有 Docker 环境时，在项目根目录双击 full.cmd 重新构建。旧版订单接口未提供商品标题和交易双方昵称时，网页会显示对应编号。

## 微服务工程
本项目是供本机实验的源码草稿。不能直接面向公网。Web 端 http://127.0.0.1:5174 ，网关 http://127.0.0.1:8080 。仅网关和 Web 绑定本机端口。无真实支付、真实学籍接口或生产登录。不要输入真实个人信息。LOCAL_DEMO_PASSWORDS 仅在本机 Compose 中启用。账号 1 至 4 使用简单的演示密码，禁止公网使用。压测账号沿用 DEMO_KEY。仅用可信测试图片，默认数据无外链。
## 启动
需要 Docker Desktop（Linux 容器和 Compose v2，建议可用内存 10 GB 以上），首次构建需要访问 Maven、npm 和镜像仓库。用 PowerShell 进入解压目录，执行
    node deploy.cjs 6
已存在的 .env 会保留。先启动基础设施，待 MySQL、Nacos、RabbitMQ 和 ES 均正常后再启动其余容器。
    docker compose up -d mysql redis mq nacos es
    docker compose logs --tail 30 mysql nacos mq es
    docker compose up -d --build
    docker compose ps
    docker compose logs --tail 60 gateway goods trade user search recommend
数据库仅首次创建数据卷时执行 schema.sql。保留旧卷时须先核对表结构。出现 503 时检查 Nacos 注册、网关日志和服务启动时序。若 ES 未就绪，检索服务降级为数据库子串匹配，压测前务必确认索引可用。停止用 docker compose stop。
## 联调顺序
1. 网页和小程序使用同一套账号密码。两端均可点“忘记密码”，通过电脑端 ResetCode.cmd 的验证码重置密码。网页和小程序默认进入游客首页。浏览、搜索、筛选和查看在售商品无需登录，交易和个人信息需要登录。用账号 3 和初始密码 [本地设置] 登录，查看账号 2 的 80 元自行车，收藏、议价、加购。另开浏览器以 2 登录查看消息。管理账号 1 的初始密码为 [本地设置]。重置后使用新密码。
2. 账号 4 在个人中心提交虚构姓名学号，管理员核对模拟名册后审核，再由 4 重新登录并发布图文。图片使用 HTTPS 链接。管理员审核上架，等待同步后搜索。信用初始 100，核实举报扣 10，交易纠纷扣 20，低于 60 禁发。发布权限以服务端为准。
3. 买家抢购后看订单，先测试取消再刷新商品重新买，模拟支付、确认交接、评价。付款后可按订单提交纠纷。管理员在“管理”查看统计和审核。消息实时推送刷新信号，正文从收件箱读取。
4. 微信开发者工具导入 mini 目录，使用测试号或本人的 AppID。仅本机模拟器允许调试 HTTP/WS；真机需自行配置合法 HTTPS/WSS 域名并修改 mini/api.js 的 base。小程序在首页右上角提供登录入口，账号 3 初始密码为 [本地设置]。游客从商品详情登录后可继续浏览原商品，抢购需再次确认。忘记密码时在电脑运行 ResetCode.cmd，输入同一账号，再在小程序输入一次性验证码和两次新密码。该流程以本机 Docker 操作权限作为验证依据，不依赖短信或邮箱。登录后点击商品卡片可议价、收藏、加购或抢购。订单、购物车、收藏和退出登录在“我的”里。小程序与网页端可互发私信。审核在网页端进行。
5. 在小程序“消息”查看系统通知和每位交易对象的会话。未读标记按本机账号保存，系统通知最近 40 条、私信最近 60 条。进入“我的”点昵称，可以修改昵称、查看发布条件和最近 10 笔信用记录。修改昵称不会更改登录账号和认证姓名。更新旧工程请先运行 full.cmd，完成后在微信开发者工具重新编译。
## 压测
先用全新测试商品验证单次流程。JMeter 5.6.3 和 Java 17 在宿主机运行，保持网关地址不变。下面是 PowerShell 示例，每轮重新生成单件商品，记下输出 item 和 ver。登录线程账号依次为 1001 至 1500。
    Get-Content -Encoding UTF8 -Raw test/seed.sql | docker compose exec -T mysql sh -c 'mysql -ucampus -p"$MYSQL_PASSWORD" campus'
如 Windows PowerShell 管道出现中文乱码，先设置 $OutputEncoding = [System.Text.UTF8Encoding]::new($false)。等待索引同步，将下面的 5 换成输出商品号，口令换成 DEMO_KEY，文件名每轮唯一。
    jmeter -n -t test/hot.jmx -Jn=50 -Jramp=3 -Jitem=5 -Jver=1 -Jcode=DEMO_KEY -Jsample_variables=rid,state -l hot50.jtl -e -o report-hot50
    Get-Content -Encoding UTF8 -Raw test/check.sql | docker compose exec -T mysql sh -c 'mysql -ucampus -p"$MYSQL_PASSWORD" campus'
替换为 test/mixed.jmx 运行混合流程，分别尝试 50、100、200、500 线程。计时器最长等待 30 秒，若线程提前失败，检查实际到达数。hot 包含登录，统计下单只取 05-buy。混合流程确保开始时同一商品可见。BUSY 表示业务竞争，PENDING 为排队，不能作为成交。JTL 的状态列配合数据库 requests、orders 统计受理至完成的分布。check.sql 每条查询应为空，且本轮目标应恰有一张有效订单。无订单也可能通过守恒检查，所以须另查目标订单数。单轮完成后等待队列清空、PENDING 清零，再对账。不要在真实校园网络进行压力实验。
## 结构与边界
gateway 为 Spring Cloud Gateway + Nacos，server 由 ROLE 选择五种 Spring Profile，独立进程共享同一构建产物和逻辑分区的 MySQL。用户域承载审核、通知、议价；商品域含图片链接；交易域写库存。Spring JDBC 为主，MyBatis-Plus、OpenFeign、Sentinel 仅引入依赖，未完成专用规则或映射。搜索用 ES REST 接口，推荐用 Java 计算。只有单用户服务实例持有 WebSocket 会话。演示网关按会话用户限流，需补齐全局鉴权、会话撤销、分布式推送、生产证书、持久化口令策略、日志脱敏和审核凭据保管。索引首次全量同步、推荐实时聚合和逐条曝光写入仅适合小样本。
## 可复算检查
node test/model.cjs 仅跑规则模型，model-result.json 是该模型的输出。paths 是带编号排列数，checks 是遍历树中的状态转移次数。accepted 和 rejected 统计共享前缀树上首次处理的边，不代表订单量。未执行 Maven 构建、容器联调、微信真机测试和 JMeter。请勿把模型输出作为实测吞吐量或上线效果。
