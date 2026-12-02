# ChemELN · 化学合成实验方案计算与导出工具

纯前端开源化学合成电子实验记录（ELN）方案计算与导出工具，解决有机/无机合成实验中的当量与质量换算、溶剂体积/质量/摩尔量计算、反应 Scheme 自动绘制与规范实验方案导出问题。

## 核心功能

- **反应底物 & 试剂**：
  - 支持 **Ketcher 类 ChemDraw 分子绘制**、**SMILES 粘贴解析**、**CAS 号 / 常用试剂名查询**（内置常用试剂库 + PubChem 在线检索）
  - 自动计算 IUPAC 分子量（默认保留 2 位小数，支持 0–4 位全局可调）与分子式
  - 支持任意底物设为质量基准，根据当量自动换算所有底物的质量与摩尔量；可选填写纯度（%）与液体密度（g/mL）自动换算体积
- **反应溶剂**：
  - 内置 50+ 常用实验室溶剂（支持常用缩写如 `THF` / `DCM` / `DMF` / `EA` / `Tol` / `MeCN` 及 CAS 号自动补全，并支持 PubChem 扩展查询）
  - 自动返回常用缩写、中英文全称、分子量与 25 °C 密度
  - 支持**体积（mL/L）与质量（g/mg）双向换算**，自动给出溶剂摩尔量及反应体系浓度（M）
- **目标产物**：
  - 同样支持绘制 / SMILES / CAS 映射与分子量计算
  - 自动按反应物基准计算 **100% 理论产率**对应的理论产量与摩尔量
- **实验方案预览与多格式导出**：
  - 自动生成包含**实验日期（默认当天）**、**矢量反应 Scheme（结构式 + 溶剂缩写）**、**用量/产量表**与**反应描述**的标准实验方案卡片
  - 支持一键导出 **Word (`.docx`)**、**PDF / 打印（A4 矢量排版）**、**高清 PNG 卡片**、**Markdown (`.md`)** 及 **JSON 工程存档（`.eln.json`）**

## 本地运行与试用

```bash
npm install
npm run dev
```

打开终端显示的本地地址（默认 `http://localhost:5173`）即可试用。

## 构建生产版本

```bash
npm run build
npm run preview
```

## 推送到 GitHub 并开启 GitHub Pages 在线访问

1. 在 GitHub 上新建一个仓库（例如 `ChemELN`）。
2. 在项目目录下推送代码到 `main` 分支：

```bash
git add .
git commit -m "feat: initial ChemELN protocol exporter"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

3. 在 GitHub 仓库的 **Settings → Pages → Build and deployment** 中将 Source 设为 **GitHub Actions**。
4. 内置的 `.github/workflows/deploy.yml` 将自动构建并发布静态网页，完成后即可直接在线使用。
