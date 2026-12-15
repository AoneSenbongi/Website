# 山近晴也の個人サイト

[サイトを開く](https://yamachikaseiya.com/) · [English README](README_EN.md)

山近晴也の研究発表や制作物を紹介するサイトです。ブラウザーで操作できるデモのほか、ブログと日記も公開しています。

## サイトを見る

- [研究](https://yamachikaseiya.com/research/) — VRやHCIに関する研究、学会発表、発表資料
- [プロジェクト](https://yamachikaseiya.com/project/) — 制作物の紹介とデモ
- [ブログ](https://yamachikaseiya.com/blog/)・[日記](https://yamachikaseiya.com/diary/) — 日本語のみ
- [連絡先](https://yamachikaseiya.com/contact/)

制作中の[4D Viewer](https://yamachikaseiya.com/project/cube/)では、4次元のルービックキューブを3次元でどう見せるかを探っています。[3D → 2D 試作集](https://yamachikaseiya.com/project/cube/3d-2d/)では、立方体を平面に投影したり、展開図に開いたりして、見え方の違いを比べられます。

## ローカルで動かす

Node.js 24以上を使います。

```sh
git clone https://github.com/AoneSenbongi/Website.git
cd Website
npm ci
npm run dev
```

ターミナルに表示された[プレビュー画面](http://127.0.0.1:4196/__preview/)を開きます。ローカルでの確認中、通知メールは確認用の受信箱に保存され、外部には送信されません。

- `npm test` でテストを実行します。
- `npm run check:worker` でサイトをビルドし、生成したWorkerの構文を確認します。

## サイトを更新する

ブログと日記は管理画面から投稿できます。[投稿・公開の手順](docs/PUBLISHING.md)を参照してください。

| 変更したい箇所 | 編集先 |
| --- | --- |
| トップページとお知らせ | [index.html](index.html) |
| 研究・プロジェクト・連絡先 | [research/](research/)・[project/](project/)・[contact/](contact/) |
| 英語版のページ | [en/](en/) |
| 共通のデザイン・動作・画像 | [css/](css/)・[js/](js/)・[images/](images/) |
| ブログ・日記の画面と操作 | [worker/pages.mjs](worker/pages.mjs)・[blog-ui/](blog-ui/) |
| 投稿やコメントの処理・データベース定義 | [worker/](worker/)・[migrations/](migrations/) |

研究ページやデモは静的ファイルとして配信します。ブログと日記はCloudflare Pages上のWorkerで処理し、記事やコメントはD1、写真はR2に保存します。詳しくは[ブログの仕様と構成](docs/BLOG_DYNAMIC.md)を参照してください。

## ライセンス

ソースコードには[MITライセンス](LICENSE)を適用します。別途明記がない限り、文章、画像、研究資料など、コード以外のコンテンツは対象外です。
