# 一隅 Corner

> 斯是小室，亦有清欢

一个分享宿舍角落的小社区：发照片，写写设计理念和小巧思，点赞、收藏、评论。不用注册，起个昵称就能用。

- 前端：React + Vite
- 后端：Supabase（数据库、匿名身份、图片存储）
- 部署：Vercel（或任何静态托管）

---

## 一、创建 Supabase 项目（约 10 分钟）

1. 打开 [supabase.com](https://supabase.com)，用 GitHub 账号登录，点 **New project**。
   - 名字随便填，比如 `yiyu`
   - 数据库密码自己设一个，记下来
   - Region 选美国的区域，离同学们近，比如 East US
2. 项目建好后，左侧点 **SQL Editor** → **New query**，把本项目里 `supabase/schema.sql` 的全部内容粘贴进去，点 **Run**。看到 “Success” 就说明表、权限和图片存储都建好了。
3. 打开匿名登录：左侧 **Authentication** → 设置里找到 **Allow anonymous sign-ins**，打开并保存。
   （网站的“免登录身份”靠它实现。没打开的话，起昵称时会报错。）
4. 拿到两个值：左侧 **Project Settings** → **API**（新版控制台叫 **API Keys**），复制：
   - **Project URL**，形如 `https://xxxx.supabase.co`
   - **anon public** key（新版控制台可能叫 **publishable key**，以 `sb_publishable_` 开头，也可以用）

   这两个值是公开的，放在网页里没关系。**不要**用 `service_role` / `secret` key。

## 二、在自己电脑上跑起来

需要先装 [Node.js](https://nodejs.org)（18 或更新的版本）。

```bash
cd yiyu
npm install
cp .env.example .env      # Windows 用：copy .env.example .env
```

用编辑器打开 `.env`，把上一步复制的两个值填进去：

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=你复制的key
```

然后：

```bash
npm run dev
```

浏览器打开终端里显示的地址（一般是 http://localhost:5173）。先发一篇帖子试试。

> 如果 `npm install` 或 `npm run dev` 报错，把终端里的报错整段复制给我就行。

## 三、上线（Vercel，免费）

1. 把整个 `yiyu` 文件夹传到 GitHub 上一个新仓库。`.env` 不会被上传，`.gitignore` 已经排除了它。
   ```bash
   git init
   git add .
   git commit -m "一隅 Corner 第一版"
   git branch -M main
   git remote add origin https://github.com/你的用户名/yiyu.git
   git push -u origin main
   ```
2. 打开 [vercel.com](https://vercel.com)，用 GitHub 登录 → **Add New… → Project** → 选这个仓库。
3. Framework 会自动识别成 **Vite**，不用改。展开 **Environment Variables**，添加和 `.env` 里一样的两项：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. 点 **Deploy**。一两分钟后会得到一个 `xxx.vercel.app` 的网址，发到群里就能用了。

以后改了代码，只要 `git push`，Vercel 会自动重新部署。

## 四、日常管理

- **删不合适的帖子或评论**：Supabase 控制台 → **Table Editor** → 选 `posts` 或 `comments` 表 → 勾选那一行 → 删除。删帖子时，它的评论、点赞、收藏会一起删掉。
- **删照片文件**：Supabase 控制台 → **Storage** → `post-images`。照片按用户 id 分文件夹放。
- **改风格标签**：编辑 `src/lib/constants.js` 里的 `TAGS`。
- **改配色**：`src/styles.css` 最上面的颜色变量。

## 五、需要知道的几件事

- **身份存在浏览器里。** 清除浏览器数据、换手机或电脑、用无痕模式，都会变成一个新身份，之前的帖子还在，但不能再删改，收藏也看不到了。网站在起昵称时和“我的”页面里都提示了这一点。
- **防刷。** Supabase 对匿名身份的创建有按 IP 的频率限制。如果以后遇到有人大量刷帖，可以接入人机验证（Cloudflare Turnstile），需要时告诉我。
- **照片会先压缩再上传。** 最长边 1600 像素，转成 JPG，单张通常只有几百 KB，加载快，也省存储空间。
- **免费额度。** 对一个同学社区来说，Supabase 和 Vercel 的免费额度够用。Supabase 免费项目长时间没人访问可能会被暂停，到控制台点一下就能恢复。

## 目录结构

```
yiyu/
├── supabase/schema.sql     数据库表、权限规则、图片存储（在 SQL Editor 里运行）
├── index.html
├── public/favicon.svg      「隅」字印章图标
└── src/
    ├── main.jsx / App.jsx  入口和页面切换
    ├── styles.css          全部样式
    ├── lib/
    │   ├── supabase.js     连接 Supabase
    │   ├── api.js          所有读写数据的函数
    │   ├── session.jsx     免登录身份（昵称 + 匿名登录）
    │   ├── router.js       页面路由（#/、#/post/12、#/new、#/me）
    │   ├── image.js        上传前压缩图片
    │   ├── constants.js    风格标签、字数限制等
    │   └── format.js       时间、数字显示
    ├── components/         卡片、瀑布流、底部导航、昵称弹窗等
    └── pages/
        ├── Home.jsx        首页：推荐/最新、风格筛选、瀑布流
        ├── PostDetail.jsx  帖子详情：图片、正文、点赞收藏、评论回复
        ├── Compose.jsx     发布
        └── Me.jsx          我的：改昵称、我发的、我收藏的
```
