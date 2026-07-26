
## 项目介绍

项目是基于sz-admin进行升级改造的开源项目，对此感谢sz-admin的开源支持。

项目新增了法律助手问答，案件分析，法律文书知识库挂载，法律文件类型字典功能。


## 技术栈

### 后端

| 技术 | 说明 |
|  | --- |
| Spring Boot 4.x | 核心框架，主线已从历史 Spring Boot 3.x 升级到 4.x |
| JDK 21 | 当前主线运行时，后续会在生态稳定后持续评估新的 Java LTS |
| Sa-Token | 轻量级 Java 权限认证框架 |
| MyBatis-Flex | MyBatis 增强框架，配合项目内数据库能力使用 |
| Liquibase | 数据库版本控制工具，替代历史 Flyway 主线 |
| PostgreSQL | 数据库 `sz-common-db-postgresql` |
| Redis | 登录态、缓存、字典和部分同步能力 |
| Springdoc OpenAPI | 当前接口文档主线，使用 Swagger UI / OpenAPI JSON |
| AWS S3 SDK | 兼容 S3 协议的对象存储接入，支持 MinIO、阿里云 OSS、腾讯云 OSS 等 |
| FastExcel | Excel 导入导出能力 |
| Spring AI | 对接使用智谱AI，使用文本模型及视觉分析模型   |

### 前端

| 技术 | 说明 |
| --- | --- |
| Vue 3.5.x | 前端核心框架 |
| Vite 7.3.3 | 前端开发与构建工具 |
| TypeScript 5.2.x | 类型约束和工程可维护性 |
| Element Plus 2.14.x | UI 组件库 |
| Pinia 3.x | 状态管理 |
| Vue Router 5.x | 路由管理 |
| Axios 1.16.x | HTTP 客户端，v2.0.0 使用 `adminHttp` / `auditHttp` / `generatorHttp` 区分接口域 |

## 项目结构

### 后端结构

```text
sz-boot-parent/
├── sz-build               # Spring Boot 父版本、第三方依赖版本与 Maven 插件管理
├── sz-common              # 通用能力模块集合，与业务无关
│   ├── sz-common-core
│   ├── sz-common-db-core
│   ├── sz-common-db-mysql
│   ├── sz-common-db-postgresql
│   ├── sz-common-excel
│   ├── sz-common-log
│   ├── sz-common-oss
│   ├── sz-common-resource
│   └── sz-common-security
├── sz-module              # 业务模块集合，不直接启动
│   ├── sz-module-common
│   ├── sz-module-admin
│   └── sz-module-generator
└── sz-service             # 可独立部署的服务
    ├── sz-service-admin
    └── sz-service-websocket
```

扩展业务时，推荐新增独立 `sz-module-*` 模块，例如 `sz-module-shop`、`sz-module-crm`，再由 `sz-service-admin` 或新的服务引入。这样可以让官方 RBAC、字典、资源、生成器等模块继续跟随版本升级，自有业务也能独立维护。

### 前端结构

```text
sz-admin/
├── src
│   ├── api                # API 请求与接口类型，按业务域组织
│   ├── core               # 登录适配、模块注册、菜单组件解析等底座能力
│   ├── editions           # 产品版本组合入口，决定启用哪些模块能力
│   ├── modules            # 可组合业务模块，如 toolbox / generator
│   ├── views              # 传统页面目录，适合普通 CRUD 和动态路由兜底
│   ├── components         # 全局组件
│   ├── hooks              # 组合式复用逻辑
│   ├── stores             # Pinia 状态
│   ├── router             # 路由与守卫
│   └── config             # 前端常量与配置
├── package.json
└── vite.config.mts
```

## 环境要求

| 环境 | 要求 |
| --- | --- |
| JDK | 21 |
| Maven | 3.8+，推荐 3.9.x |
| 数据库 | PostgreSQL 16+ |
| Redis | 7.x |
| Node.js | >= 20.19.0，推荐 20.19.5 |
| pnpm | 10.17.1 |


### 前端

```shell
git clone https://github.com/feiyuchuixue/sz-admin.git
cd sz-admin
corepack enable
corepack prepare pnpm@10.17.1 --activate
pnpm install
pnpm dev
```

本地开发常用 `.env.development.local`：

```properties
VITE_USER_NODE_ENV=development
VITE_PUBLIC_PATH=/
VITE_ADMIN_API_BASE=/api/admin
VITE_AUDIT_API_BASE=/api/audit
VITE_GENERATOR_API_BASE=/api/generator
VITE_API_PROXY_TARGET=http://127.0.0.1:9991
VITE_APP_CLIENT_ID=195da9fcce574852b850068771cde034
VITE_ADMIN_BYPASS_PERMISSION=true
# VITE_SOCKET_URL=ws://127.0.0.1:9993/socket
```

前端启动后访问：

```text
http://localhost:9848/
```

```
默认账号密码
admin / sz123456
```


