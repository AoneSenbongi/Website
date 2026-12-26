# 現在の状態

更新: 2026-12-27 JST

## Blog管理画面のスマホ表示

760px以下では投稿一覧の幅に合わせて編集欄が広がらないよう、グリッド列の最小幅を0にした。2026-12-27に tools/admin-auth-recovery-check.mjs で記事・日記・コメントを320、390、760、768、1366pxで検証。PC幅で保存・プレビューの再試行も確認。実機未確認、未公開。

## トップページのBlog紹介

日英とも「SFCの合格体験記，筑波の不合格体験記」「マシーンラブ」の順に固定リンクを掲載。Newsの自動更新とは独立。2026-12-15に公開一覧のタイトル・URLと照合し、ローカルで96テストとビルドに成功。本番未反映。

## トップページのNews自動更新

main 6945040を基に codex/blog-news で実装。日英トップの取得時にWorkerが公開中のブログをD1から読み、手動のNewsと合わせて直近3件と過去分に分ける。以前の2026.11.02の手書き告知は削除し、実際の記事から生成する。投稿時のGit操作は不要。2026-12-15にローカルで96テスト、ビルド、Worker構文、生成したWorkerで日英の4件の振り分けを確認。本番未反映。公開後に実際のPagesで日英の表示を確認する。

## 目的
Blogに加えて日記も管理画面から投稿できるようにする。日記にもいいね・コメント・通知を付け、本人コメントは認証に基づくバッジで識別する。説明文を減らして記事・日記・管理画面をデザインし直す。公開は内容確認後。

直近の依頼は、日記のコメント入力欄の折りたたみ、日付の重複と見出しドットの削除、写真の暗さの調整、およびBlogのデザイン評価。Blogの一覧や記事冒頭の大きな再設計はまだ行っていない。

## 作業場所
`E:/prog/worktrees/website-blog-interactions-20261022`、ブランチ `feature/blog-interactions-20261022`。基点5339553。主チェックアウトの未公開変更には触れない。

## 決定
仕様はBLOG_DYNAMIC.md。Workers + D1 + R2、管理者はAccess JWT検証、読者はCookie識別。コメント承認制、通知はメール確認制。今回の日記は日付ごとに同じ保存基盤で管理し、以前のローカルデータは自動移行しない。

## 現在
日記用migration 0002と、日記の投稿・公開・反応・本人バッジを実装済み。記事・日記・管理画面を落ち着いた色と文字組みに変更し、説明文を削減した。管理画面は記事／日記／コメントのタブ式。不要になった旧静的日記の3ファイルは削除し、Workerで配信する。

2026-10-22にセキュリティ・主要機能試験29件、今回の表示回帰試験3件、既存試験6件、合計38件が成功。Workerのdry-runビルド、ローカルD1のmigration 0002適用が成功。依存は追加していない（前回監査の報告0件）。

記事・日記共通のコメントフォームを閉じたdetailsへ移し、返信操作で自動展開する。匿名認証は初回展開時のみ読み込む。日記は日付を1回表示し、ほかの日記はアーカイブにまとめた。見出しのドットと説明文を除き、写真の暗幕を文字のある範囲だけに限定した。Edgeで初期折りたたみ、遅延読み込み、返信時のフォーカス、キャンセル、キーボード、入力保持、PC/390px/暗色を確認。コメント投稿・承認・返信・通知解除の回帰試験も成功。`.local/review/reading-result.json` と画像に記録。

Edgeで日記の下書き・公開・写真・音楽、いいね保持、認証済み本人の公開フォームからのコメントとバッジを確認。PC幅・390px・ダークモードで表示確認済み。記事とコメント・メール確認・通知解除の回帰試験も新UIで成功。外部Turnstileの読込が不安定だったため、回帰試験ではウィジェットだけをfixtureに置換した。サーバー側Siteverifyは公式テストsecretで実行。本番コードに認証省略はない。読み込み失敗時の再試行と本文保持もブラウザーで確認。詳細はSECURITY_VERIFICATION.md。

試作URLは `http://127.0.0.1:4196/__preview/`、日記は `/diary/`。`npm run dev` で再起動できる。確認用記事は従来の `/blog/local-review-1792631459677/`、日記の表示例は `/diary/2026-10-21/`。追加試験用の記事はローカルDBのバックアップ後に削除した。以前のローカル執筆データには触れていない。画像と試験結果は `.local/review/`。ローカルWorker検証用4197は終了済み。

本番のサービス設定・公開操作はしていない。ローカルの管理認証はローカル生成RSA鍵を使い、メールは確認用受信箱へ保存する。本番用Workerにはローカル認証の回避処理を入れていない。

## 残作業
ユーザーによる新しいデザインと日記の試作確認。本番Access/Turnstile/D1/R2/メール設定、Cloudflareのビルド設定との接続、本番検証は未実施。外部Turnstileの実ウィジェットと本番キーでの接続確認も残る。管理者メール、Accessアプリ、D1のID、Turnstile本番キー、メール配信元等は未確定。公開前にユーザーの確認が必要。

## 現在の依頼と今回の検証

本人がCodexへ毎回依頼せず、Blog・日記をワンクリックで公開できるようにする（2026-11-01の明示依頼）。管理画面の公開確認ダイアログを除き、「公開」1回で未保存内容を含めて保存・公開する。公開後の更新も同じ操作。初回の仕組みの本番反映は具体的な候補への確認が必要。日々の投稿は本人の管理画面操作で完結する。

Edgeの実ブラウザー試験でBlog・日記の下書き404、追加ダイアログなしの公開、未保存編集の反映、公開後更新、未認証読者の閲覧を確認。既存試験38件とWorker dry-runが成功。試験は4198、専用DB `.local/publish-check` を使用し、従来の下書きは変更していない。手順はPUBLISHING.md、試験は `npm run test:publish`。

Wranglerの権限更新とCloudflare MCP認証が完了。MCP whoamiで本人アカウントを確認。Cloudflare公式スキル19件を `.agents/skills` へ導入し、MCPをCodexの設定に登録済み。

2026-11-02 JSTにCloudflare APIで本番構成を確認。公開ドメインはPagesプロジェクト `website`（`website-575.pages.dev`）に接続。GitHub `AoneSenbongi/Website` のmainを自動デプロイし、現在のbuild_commandとdestination_dirは空。DNSのapex CNAMEもPagesを指す。別途Worker `website` は存在するが、Worker routesとcustom domainsは空。既存Pages連携を維持し、Pages advanced modeのentryとビルドを実装済み。wrangler.jsoncもPages用に変更し、previewには本番DB/R2を継承しない。承認後にPagesのbuild_commandを `npm run build`、destination_dirを `dist` に切り替えてmainへ反映する。

本人がR2とZero Trustの初回登録を完了。D1 `yamachika-blog`（3cf63f07-fbe4-4883-9f90-b28274909f21）、R2 `yamachika-blog-photos`、Turnstile `Website comments` を作成し、D1 migration 0001/0002を本番へ適用済み（新規空DB）。Access app c02fa3e7-d527-4f34-96f2-9924b7baab46で `/admin` と `/api/admin` 以下を保護。既存Cloudflare IdPを使い、本人のメールだけを許可する再利用可能ポリシーを関連付けた。Pages productionのSESSION_SECRET・MAIL_ENCRYPTION_KEY・TURNSTILE_SECRETを生成・登録済みで、値は出力していない。サイト本体のデプロイ・pushは未実施。

本番接続向けの検証は40試験成功、Pages bundleのビルド・構文確認成功。Wrangler Pages devのローカルD1/R2環境でHome/Blog/日記200、未認証管理API/管理画面401、非公開ファイル404を確認。実ブラウザーで記事と日記のワンクリック公開・更新・下書き非公開を再確認。npm audit fixでWranglerを4.156.1へ更新し、監査0件。レビュー画像は `.local/review/publish-*.png`。メール通知は送信元未設定のため初回公開では無効。Pagesの期限切れ記録削除はアクセス契機・インスタンスごと10分間隔に実装。旧ローカル下書きは自動移行していない。

2026-11-02 JST、ユーザーが公開候補07dc3baを「いいよ」と承認。Pages build_commandを `npm run build`、destination_dirを `dist` に変更しmainへpush。Pages組み込みWrangler 3.114.17がaccount_idを拒否したため、同項目だけ除いた修正760af63をpush。最終mainは760af635c7504fae4d75b38cc112829887c867b5。本番deployment 141c926e-516d-4d21-8d2a-7064e8f51d77は成功。

本番Blog/日記200と新しい空状態、セッションAPI200、admin.js200、管理画面と管理APIのAccessログインへの302、秘密ファイル・ソース・_worker.jsの404を確認。本番へ確認用記事は追加していない。管理画面 `https://yamachikaseiya.com/admin/` をユーザー向けに開く。本人の実ログイン後の管理画面・投稿操作と、本番キーでの読者Turnstile完了操作は未確認。日々の投稿は本人が管理画面で行う。旧ローカル下書き・写真は保持済み、自動移行なし。メール通知は無効。

## 現在の追加依頼（Markdown、本番反映済み）

本人が小見出し・太字を使いたいと明示しMarkdown対応を依頼。markdown-it 15.0.3を導入し、記事・日記の本文だけをHTML無効のMarkdownとして描画する。プレビューと公開表示で共通。改行を保持し、HTMLは文字表示、危険なリンクは拒否。コメントはプレーンテキスト。編集欄のplaceholderに基本記法を示し、リスト・コード・表のCSSを追加した。DB形式変更なし。

44試験とビルド、依存監査0件を確認。Edgeの実ブラウザーで下書き保存、プレビュー、ローカル公開、匿名読者表示の一致、スクリプトが実行されないこと、390pxでの横溢れなしを確認。レビュー画像 `.local/review/markdown-{desktop,mobile,dark}.png`。4201は試験専用DB使用。

2026-11-02 JSTに本人がMarkdown対応の本番反映を明示承認。候補26e9f85dab42a7b112ec047249e7acb5d88c0d42をmainへpush。本番deployment 1215651b-a107-4ba7-9386-d99a7115f154が成功。Home/Blog/日記/セッション200、新しいMarkdown用CSS配信、管理画面と管理APIのAccessログインへの302、_worker.jsの404を確認。結果は `.local/review/production-markdown-check.json`。本番への試験記事追加は行っていない。本人の本番ログイン後の投稿操作は引き続き未確認。

料金の相談もあり、公式料金説明を確認。R2は無料枠超過で従量課金、D1/Pages FunctionsのFree枠は上限で処理を拒否する。課金回避の対策は超過前に必要。過去記事の静的化でDB負荷を減らす案を説明するが、静的化・ローカルへの自動移動は未実装で今回の変更範囲に含めない。Billing APIは現在のOAuth接続では利用不可のため、契約プランの現状を断定しない。

本人の意図は、Heroと同じく写真をPC内のサイト用imagesフォルダーへ配置し、サイトと一緒に静的配信してURLを本文へ貼ること、と訂正を受けた。`![説明](/images/blog/photo.jpg)` 形式で参照可能。この方式なら対象写真はR2を使わない。PC単独での自宅サーバー配信や記事アーカイブへの移行依頼とは扱わない。画像の自動移動は未実装。

## 現在の修正（未保存プレビュー、本番反映済み）

本人がプレビューボタンを押せないと報告。新規記事を保存するまでdisabledにし、保存後も保存済み内容だけを開く実装が原因と確認。保存前でも押せるようにし、認証・Origin・CSRF検証付きPOST `/api/admin/preview` で現在の入力だけをHTML化して新しいタブへ表示する。保存・公開状態を変更せず、編集フォームと未保存状態を保持する。公開用の必須入力は通常のフォーム検証で確認する。

API再現試験は修正前404で失敗することを確認後に修正。全45試験とビルドが成功。Edge実ブラウザーでBlog・日記とも保存前ボタン有効、未保存入力のMarkdown表示、入力変更後の再プレビュー、CSS読み込み、opener遮断、DB変更なしを確認（`tools/unsaved-preview-browser-check.mjs`、専用DB・4202）。写真調整と合わせて本人が「公開して」と承認し、本番反映済み。

## 写真サイズの追加調整（本番反映済み）

本人から「写真，サイズあわせるようにして」と依頼。本文幅・高さ38rem以内へ縦横比を維持して縮小し、全体を表示、小さい画像は拡大せず中央配置する方針で調整。記事本文と日記本文のMarkdown画像に適用し、日記背景は維持。元CSSは横幅100%・高さ上限・coverによる切り抜きで、縦長画像の表示枠の比率が原寸と異なることを再現確認。

Edgeの画像寸法試験で1280px/390pxそれぞれ、記事・日記本文の横長・縦長・正方形・小画像について、比率維持、幅・高さ制限、拡大なし、横溢れなしを確認（tools/photo-layout-check.mjs）。画像は `.local/review/photo-fit-{1280,390}.png`。

2026-11-02 JSTに本人が「公開して」と承認。プレビュー修正56c5c3aと写真調整861d68fをmainへpush。本番deployment a76a972c-27e8-4c31-95d9-67506fd14666が成功。最終mainは861d68f1c67fa09c3cedc0e35b05e12584aaa3b7。本番で新プレビューAPIを呼ぶadmin.jsと画像contain/autoのCSS配信、Home/Blog/日記200、管理画面と新プレビューAPIのAccessログインへの302、_worker.jsの404を確認。結果は `.local/review/production-preview-photo-check.json`。認証後の本人操作は未確認で、本番へ試験記事は作成していない。残作業は本人による管理画面の再読み込みと操作確認。

## 現在の依頼（共通配色・書体、本番反映済み）

本人がBlogとContactの配色の違い、書体の違いを指摘し修正を依頼。Blog・日記・管理画面のjournal変数を共通style.cssのtext/surface/muted/border/accentへ接続し、明朝体・Georgiaの専用指定を除いて本文の共通書体を継承する。コードだけは等幅を維持。主ボタンも共通button-bg/button-textを使う。日記の写真なし背景も共通subtle/text、写真ありの文字保護は中立な黒と白。ContactはJA/ENとも、濃色固定背景・白固定文字・Twitter専用青を共通背景・文字・ボタン色に統一し、不要なmodifierクラスを除いた。

修正前にライトBlogの背景がHomeと異なることをブラウザー再現試験で確認。全45試験・ビルド成功。tools/theme-consistency-check.mjsでライト/ダークのBlog背景・文字・見出し/日付の書体、JA/EN Contact背景・文字・見出し・ボタン色を確認。実ページのPC・390px・ライト/ダークも確認し横溢れなし。画像は `.local/review/unified-{blog,contact}-{light,dark,mobile}.png`。共有カード修正と合わせた本番反映後、実ページHome/Blog/Contactの背景と書体がライト・ダーク両方で一致することをEdgeで確認。画像は `.local/review/production-theme-*.png`。

## 現在の追加依頼（X共有カード、本番反映済み）

本人がBlog URL共有時のプレビューを要望し、対象はXと回答。現行の公開記事と共通OG画像はTwitterbot User-Agent付きHTTP取得で200。robots.txtは許可。基本OGPはすでにあるが、画像は共通、概要は生Markdown、X個別タグはcardだけだった。実際のXクローラーから取得できたことや、キャッシュが唯一の原因だとは断定しない。

公開記事のOG:typeをarticleとし、OGPとXのタイトル・概要・画像・画像alt、twitter:siteをサーバーHTMLへ出力。概要はMarkdownトークンからプレーンテキストを生成し160文字以内。画像は登録写真、本文の最初のサイト内images/media/research/files画像、共通OG画像の順。認証が必要なパス、外部画像、data URLを自動選択しない。既存メタタグと重複させず属性値をエスケープ。本文や保存データの変更なし。

全49試験とビルド成功。実テンプレートのタグ内容・重複なし・特殊文字、画像選択、公開記事のX用応答と下書き404を確認。

2026-11-02 JSTに本人が「公開して」と承認。配色・書体0ba6912と共有カード74f5409をmainへpushし、本番deployment 88783721-6a04-4411-9a99-8e0800f971daが成功。最終mainは74f5409c6792864dc54f1fc617e41e351bdd0343。公開記事 `/blog/post-20261102-505bc8/` のTwitterbot User-Agent付き取得で、記事固有のX/OGタイトル・整形概要・article型・画像タグ一致と登録写真の200を確認。記事本文を変更せず、試験投稿もしていない。結果は `.local/review/production-sharing-theme-check.json`。実際のX画面でのカード表示とキャッシュ更新は未確認。X投稿は別途依頼がない限り行わない。

本人がXの画面画像を提示。カードは表示されているが、画像が旧サイト共通OG画像だった。再取得した本番HTMLはog:image/twitter:imageとも `/media/eab83396c21b4e8a932be96aa68abc25.png` を指定し、画像自体は記事の合格結果の画像で、1343x607・23440 bytes・PNG・HTTP200。本文HTMLと画像ともno-store。Xの旧カード保持の可能性が高いが、Xキャッシュそのものは取得できず原因確定ではない。`?share=20261102-2` を付けた記事URLもリダイレクトなし200と同じ新メタ情報を確認し、別URLとして再取得するかの切り分けに提示する。X投稿操作や本番コード変更は行っていない。

本人からパラメーター付きURLで新しい画像が表示できたと報告を受けた。X側に古いカードが残っていたと判断し、今回の共有には同URLを案内済み。

## 現在の依頼（Blog一覧画像の拡大、本番反映済み）

本人がスマートフォンのBlog一覧画像を提示し、サムネイルを大きくするよう依頼。従来はモバイル5.5rem（390px試験で88px）、PC11rem。PCでは行幅の38%、モバイルは一列で画像を本文幅いっぱいに配置し、その下へ日付・タイトルを並べる。16:9枠・containで全体を表示する。本文画像のサイズ指定は変更しない。

tools/blog-thumbnail-check.mjsで修正前の88px表示を再現して失敗確認後、390pxと1280pxの画像拡大、モバイル画像先頭、切り抜きなし、横溢れなしを確認。画像は `.local/review/blog-thumbnail-{390,1280}.png`。本番は74f5409のまま、今回の変更は未反映。次は画像と公開候補を提示して承認を得る。

## 現在の追加修正（空白付き太字、本番反映済み）

2026-11-02、本人の画面画像で `** 文章 **` と `** 2.6 **` がそのまま表示される問題を確認。標準Markdownでは記号の内側の空白が太字を妨げる。再現試験2件の失敗確認後、Markdownのインライン規則に空白付き太字を追加した。Blog・日記の公開表示とプレビューで共通処理を使用し、保存本文は変更しない。コード・エスケープ記号・HTML無効化・危険リンク拒否は維持する。

全51試験、Workerビルド・構文確認、Edgeの390pxで太字2箇所と横溢れなしを確認。画像 `.local/review/spaced-bold-390.png`。一覧画像拡大cbcae54も未公開のまま保持。次は両変更を具体的に提示し、承認後にmainへ反映する。本番記事の本文・DBは変更していない。

## 現在の追加依頼（記事末尾の日記リンク、本番反映済み）

本人は日記が目立つ点を指摘した後、「今みたいな感じでもいいけど、各Blog記事の下の方から日記に飛べるように」と訂正。現在のタブ・日記画面は維持し、公開Blog記事の反応・コメント欄の下に12pxの小さな「日記」リンクを追加する。下書きプレビューには表示しない。

追加試験でリンク未存在を再現後に実装し、全53試験・Workerビルド・構文確認成功。Edgeの390px/1280pxで小さい表示、横溢れなし、クリック後の `/diary/` 遷移をローカルfixtureで確認。画像 `.local/review/article-diary-link-{390,1280}.png`。一覧画像拡大・空白付き太字も公開承認待ちであり、今回は3変更を提示する。push・本番変更は未実施。

2026-11-02 JST、本人が3変更を「いいよ」と承認。cbcae54・040ed09・095cf74をmainへpushし、Pages deployment `7f530b8d-43d0-4a0f-9cef-001d7fd68192` は成功。本番mainは `095cf74429cdc72c963cd346bc50476b98dca3db`。上記の承認待ち・未反映記述はこの反映で解消済み。

Edgeで本番Blog一覧の画像幅が390px時350px（行幅350px）、1280px時約413pxになり、モバイルの画像先頭・contain・横溢れなしを確認。本番記事の2.6を含む太字要素と、末尾の日記リンクから `/diary/` へのクリック遷移を確認。結果 `.local/review/production-thumbnail-bold-diary-check.json`、画像 `.local/review/production-thumbnail-{390,1280}.png` と `.local/review/production-article-diary-link.png`。本番記事本文やDBへの変更・試験投稿は行っていない。現在の依頼は反映・検証まで完了。

## 現在の依頼（日記の折り返しとNews、本番反映済み）

本人の下書きプレビュー画面で、写真なしの日記の右側に余白を残して本文が折り返される問題を確認。CSSのdiary-copyが32rem上限かつ二重paddingを持ち、1280px試験で利用可能832pxに対して本文464pxになっていた。再現試験の失敗確認後、写真なしの場合だけ内側の幅全体を使うよう修正。手動改行・段落と写真付きの日記の従来の文字幅は維持する。tools/diary-text-layout-check.mjsで1280px/390pxの幅・改行保持・横溢れなしと、写真付き文字幅の維持を確認。画像 `.local/review/diary-text-width-{1280,390}.png`。

続いて本人がNewsへBlog投稿のお知らせを依頼。HomeのNews先頭に2026.11.02「Blogを投稿しました。」を追加し、`/blog/post-20261102-505bc8/` にリンクする。英語Homeも「Published a new Blog post.」を追加。既存の直近3件表示を維持し、2026.09.29は過去の更新へ移動した。EdgeのJA/EN・390px/1280pxで先頭文言、3件表示、アーカイブ先頭、記事URLを確認。記事へのHTTP200とWorkerビルド・構文確認成功。画像 `.local/review/news-blog-{ja,en}-{390,1280}.png`。

今回の2変更はまだpush・本番反映していない。具体的なNews本文と日記の修正を提示し、承認後に公開する。本番の記事・日記本文やDBへの変更はしない。

2026-11-02 JST、本人が2変更を「いいよ」と承認。`ff7e7a1ec7f2157033ccb9020ffd1da2eb4d8971` をmainへpushし、Pages deployment `f166ebc2-19b5-4bd4-b18f-aca48bcb9423` 成功。上記の承認待ち・未反映は解消済み。JA/ENの本番Homeを390px/1280pxで表示し、News先頭文言・記事リンク・3件表示・アーカイブ先頭を確認。画像 `.local/review/production-news-{ja,en}-{390,1280}.png`。

本番 `/diary/` は公開日記なしの空状態だったため、実日記本文の幅は確認できない。本番配信CSSを取得してローカルfixtureへ適用し、390pxで本文318px/利用可能318px、1280pxで本文832px/利用可能832px、手動改行保持と横溢れなしを確認。結果 `.local/review/production-news-diary-check.json`、画像 `.local/review/production-css-diary-width-{390,1280}.png`。本人の認証済み未保存プレビューは操作していない。プレビューを開き直して本人が確認する。本番投稿・DB内容への変更はしていない。

## 現在の依頼（プレビューのCSS更新と日付横の音楽、本番反映済み）

本人がプレビュー側にも折り返し修正を反映するよう依頼し、この修正と追加の音楽位置変更は確認なしの公開を明示許可。配信CSSは `Cache-Control: public, max-age=14400, must-revalidate` で、プレビューのCSS URLが固定だったため古いCSSを使用できた。入力中POSTと保存済みGETプレビューの両方で、各表示ごとに全CSSへランダムなpreviewクエリを付ける。公開画面のblog.cssにも版番号を付けて今回のCSSを取得させる。保存本文・DB・認証方式は変更しない。

音楽リンクは日記の末尾から日付の隣へ移動。横並びとし、長い曲名や狭い幅では折り返しを許す。不要になった区切り線・上余白を削除。再現試験2件の失敗確認後に実装し、全55試験とビルド・構文確認成功。tools/preview-cache-check.mjsで4時間有効な旧CSSを実ブラウザーに保持させ、document.writeで開く実テンプレートの新プレビューが最新CSSを取得することを確認。tools/unsaved-preview-browser-check.mjsで認証付き入力中Blog/日記のプレビュー・CSS更新URL・390px/1280pxの本文幅・日付横の曲名・opener遮断・DB変更なしを確認（専用ローカル4203、publish-check DB）。画像 `.local/review/preview-old-cache-fixed.png` と `.local/review/unsaved-diary-preview-{390,1280}.png`。次は承認済み範囲をmainへpushし、本番デプロイと配信内容を確認する。

2026-11-02 JST、本人の確認なし公開許可に従い `ed7bd46ad0939083bb4c0cba69336b349a8ff5c2` をmainへpush。Pages deployment `e3bc8092-2bc1-49e7-903c-920b490837c7` 成功。本番Blogの版番号付きCSSリンク、配信CSS200、新プレビューAPIの未認証302を確認。本番CSSをfixtureへ適用した390px/1280pxの表示で本文幅318px/832pxと日付横の曲名、横溢れなしを確認。結果 `.local/review/production-preview-music-check.json`、画像 `.local/review/production-preview-music-css-{390,1280}.png`。本番の認証済み未保存プレビュー自体は操作していないため、本人には管理画面の再読み込みではなくプレビューボタンで開き直すよう案内する。投稿本文・本番DBは変更していない。依頼の修正・公開は完了。

## 現在の調整（日付と音楽の間隔、本番反映済み）

本人が間隔をもう少し広げるよう依頼し、確認なし公開を明示許可。横間隔を1.5rem（24px）から2.5rem（40px）へ変更し、公開画面のCSS版番号を20261102dへ更新。Edgeの390px/1280pxで40px間隔・同じ行・横溢れなしを確認し、ビルドと構文確認成功。次はmainへpushし本番配信を確認する。

2026-11-02 JST、`b81e934603b5b274a44d2ae388555f9a67277266` をmainへpushし、Pages deployment `ac25ca7f-07b2-40d4-aa4e-54b67df7de56` 成功。本番日記HTMLのCSS版番号と配信CSSの2.5rem間隔を確認。今回の調整は公開まで完了。未保存のプレビューは開き直せば新CSSを取得する。

## 現在の調整（音楽の視認性、本番反映済み）

本人が音楽とひと目で分かる書体等の変更と、音符・曲名間の半角スペース1つ追加を依頼。直前から継続している音楽表示調整の確認なし公開許可の範囲で進める。音符を20pxへ拡大、曲名をセリフ体・斜体・600の太さへ変更し、写真なしではアクセント色、写真ありでは白を維持。従来の音符横余白0.4remを維持して半角スペースを実際に描画し、日付との40px間隔も維持。CSS版番号は20261102e。

全55試験・ビルド・構文確認、旧CSSキャッシュ付きの実プレビュー試験成功。Edgeの390px/1280px・写真あり/なし・短い/長い曲名で、文字スタイル・実スペース・短い曲名の横並び・横溢れなしを確認。長い曲名は狭い写真付き枠などで次の行へ自然に折り返す。確認画像 `.local/review/music-typography-390.png`。次はmainへpushし本番デプロイと配信内容を確認する。

2026-11-02 JST、`61b6a7bbf1319cb1b4dacac68cf426d1d34f016e` をmainへpushし、Pages deployment `9ecfc505-d114-48e9-b046-eb9e5780e036` 成功。本番日記HTMLの20261102e版CSSリンクと、配信CSS200・音符拡大・曲名斜体指定を確認。公開まで完了。

## 現在の調整（音楽の色と書体の訂正、本番反映済み）

本人の訂正に従い、音楽リンクの色は本文継承へ戻し、曲名の斜体を解除。曲名はYu Minchoを先頭とする明朝系書体で区別する。拡大した音符、半角スペース、日付との40px間隔は維持。重複した写真上の色指定を削除し、CSS版番号20261102fへ更新。継続する音楽表示調整の確認なし公開許可に従って反映する。

Edgeの390px/1280px・写真あり/なしで本文と同色、normalスタイル、本文と異なるfont-family、半角スペースと横溢れなしを確認。ビルド・構文確認成功。画像 `.local/review/music-normal-font-{390,1280}.png`。次はmainへpushし本番配信を確認する。

2026-11-02 JST、`d51076ee7a3d355c1920fc1cb16bde04db989b3f` をmainへpushし、Pages deployment `9c9fc234-8846-4f87-8324-6f38fdbdf9bb` 成功。本番日記HTMLの20261102f版CSSリンク、配信CSS200・本文色継承・normal指定を確認。公開まで完了。

## 現在の依頼（公開Blogの誤字修正、反映済み）

本人が「勝手に誤字直して」と依頼し、特に「メディア創成」の訂正を指定。冒頭の正しい学部名は本人へ確認し「環境情報学部」と回答を得た。公開Blogは1件で、`post-20261102-505bc8` の本文17種類20箇所を訂正した。主な訂正はメディア創生→創成（2箇所）、学部名、ゲチ→ガチ、適正→適性（3箇所）、脚切り→足切り（2箇所）、単位の習得→修得、頭角を表す→現す、勧める等。口調、主張、段落・改行・Markdown構造、タイトル・URL・写真・公開日時を維持した。

元記事全行と修正候補・変更対照を `.local/review/blog-typos-20261102-{original,candidate,changes}.json` へ非公開バックアップ。D1更新は元の本文とupdated_atを条件にした比較更新で競合を防ぎ、1件更新を確認。updated_atは1793627165678。DB再読込で本文一致・body/updated_at以外の全フィールド不変、本番HTTP200のHTMLに修正済み記事全体が一致することを確認。本番への試験投稿・日記修正・Git pushはしていない。

途中で本人が自分で編集できるか質問。管理画面の「記事」→対象記事→本文変更→「公開」で更新できると案内。「保存」は非公開の下書きへ戻す操作であることも説明済み。更新前から開いている編集画面は古いupdated_atを持つため、未保存内容がある場合は失わないようコピーしてから再読込する。本人の質問は修正依頼の撤回ではないため、誤字修正は完了まで進めた。

## 現在の依頼（日記のURL共有カード、本番反映済み）

本人が日記のプレビューがProjectのままではないかと指摘し、質問への回答で管理プレビューではなくURL共有カードを対象と確定。本番 `/diary/` と `/diary/2026-11-02/` は公開日記があり、Twitterbot UA取得で日付入りタイトルはあるが、概要は共通の研究・制作文、画像は共通og-card.png、typeはwebsiteだった。現時点のHTMLにProjectタイトルはなく、共有先キャッシュは直接未確認。

日記ルートへ既存のshareMetadataを接続。公開日記の本文からMarkdownを除いた160文字の概要と、登録写真・本文のサイト内画像・専用日記OG画像の順で選ぶ。日記なしの場合も専用の概要・画像を使用する。日付入りタイトルと日付別canonicalは維持し、公開日記のtypeをarticleとする。`images/diary-og-card.png` は1200x630の明るい紙面風カードで「DIARY」「日記」「日々のこと、音楽、写真。」「山近 晴也」。生成元 tools/create-diary-og-card.mjs。画像に個別の日記本文を埋め込まない。

修正前に概要・画像の試験失敗を確認後、全57試験・ビルド・構文確認成功。実ルートのTwitterbot向けタイトル・概要・専用画像・article型と、下書き404を確認。Blog共有の既存試験も成功。新画像を視認確認済み。今回の変更はローカルのみで、次は画像と共有仕様を提示して今回内容への公開承認を得る。投稿・DBは変更していない。

2026-11-02 JST、本人が「いいよ」と公開承認。`ebac1994f9d02700dc1ea6ea9faad59556f126f9` をmainへpushし、Pages deployment `d89370ac-dd7f-41b2-ae2b-0bbc4e2371ba` 成功。本番 `/diary/` と `/diary/2026-11-02/` をTwitterbot UAで取得し、HTTP200・日付タイトル・本文由来160文字概要・article型・OG/X画像一致を確認。写真なしの現日記では専用画像 `/images/diary-og-card.png` を使用し、画像HTTP200・PNG1200x630を確認。結果 `.local/review/production-diary-sharing-check.json`。実際のX画面の再取得は未確認であり、旧キャッシュ回避の候補 `/diary/2026-11-02/?share=20261102-3` もリダイレクトなし200と新画像指定を確認して案内する。本文・DBは変更していない。公開まで完了。

## 現在の検討（日記の過去分への導線、参考サイトの再共有待ち）

本人が当日分しかすぐ読めないように見える点を指摘し、以前渡した参考サイトを再共有するので、その間に検討するよう依頼。この時点のコードは当日で絞らず公開日記の最新1件を表示し、過去分は「ほかの日記」の閉じたdetailsから選ぶ。前後移動はない。日付一覧は最新365件まで（期間365日ではない）で、それ以前も日付別URLから取得可能。本番HTTP取得では2026-11-02を表示し、ほかの日記の導線も存在していた。

旧静的実装e33010eのdiary/index.htmlには常設の日付navと「新しい日」「前の日」の移動ボタンがあったことをGitの実ファイルで確認。参考サイト自体のURLと現状はまだ特定・再確認していないため、同じ構成だったとは断定しない。暫定案は、日記トップで最近の複数日を続けて読める構成、各日から前後への移動、常設の小さな月別入口。Blogの下から控えめに入る配置という本人の意図は維持する。ここでは実装・本番変更をせず、再共有されたサイトを確認して具体案を決める。

## 現在の依頼（日記の横移動とLatest、本番反映済み）

本人が参考サイト https://cappu.cc/ を再共有し、以前と変わったと説明。現トップのHTTP取得ではプロフィール・Timeline・Certificatesで、日記型の構成は確認できなかった。その後、本人が「横に並べて矢印・矢印キー・スワイプ」「最新にLatest」、さらにGitHubのような黄緑の丸いLatest枠と具体指定。前節の縦並び案は採用せず、この明示仕様を実装。

前後と選択中の日記3枚を横並びにし、最新を最初に表示。右矢印・右キー・左スワイプで古い日記、逆で新しい日記へ200msの横移動後に日付別URLへ遷移する。実リンクによりJSなしでも移動可能。新しい日付の実ページで既存article.jsを初期化するため、URL・共有カード・いいね・コメントは必ず選択した日記へ対応する。左右端は無効、本文入力中・文字選択中のキーは無視、縦スクロール・戻る/進む・動きを減らす設定を維持。Latestは日付横の黄緑の細枠pillで、最新分だけに付ける。隣のパネルはinert/aria-hiddenで読み上げ・フォーカス対象外。管理プレビューには横移動とLatestを付けない。

日付一覧はメタ情報だけ取得し、本文は選択中と前後の最大3件だけ取得する。従来の365件上限を外し古い日付も移動対象にする。専用JS blog-ui/diary.jsを追加し、既存のarticle.jsは変更しない。CSS版20261102g。

全59試験・ビルド・構文確認成功。tools/diary-navigation-check.mjsでEdgeの390px/1280px、実TouchEventからのスワイプ、矢印・キー・端、Latest、縦操作、入力中キー、戻る、reduced motion、JSなしリンク、移動後のいいね/コメントの送信先を確認。CSPでinline-styleを禁止したfixtureでも動作確認。367件の日記fixtureで古い日付の移動と前後だけの本文取得も試験成功。画像 `.local/review/diary-carousel-{390,1280}.png` と `.local/review/diary-latest-badge.png`。本番・投稿DBは変更していない。次は見た目と操作仕様を提示し、今回の変更への承認後にmainへ反映する。

2026-11-02 JST、本人が「いいよ」と承認。`0deae4cf7690f9a026fde8835b1698671e6c842a` をmainへpushし、Pages deployment `cf406031-7eda-4fff-8f3d-c19d9762c3c1` 成功。本番Edgeの390px/1280pxで最新分のLatest、横溢れなし、矢印クリックで別日付へ移動、左キーで最新へ戻る操作を確認。移動先のtwitter:titleが日付と一致し、その日記の反応取得API200を確認。本番への投稿・いいね・コメント書込はしていない。スワイプの入力確認はローカルfixtureのCDP TouchEvent試験によるもので、本人のスマートフォン実機では未確認。画像 `.local/review/production-diary-carousel-{390,1280}.png`、結果 `.local/review/production-diary-carousel-check.json`。公開・検証まで完了。

## 現在の修正（日記の部分更新、本番反映済み）

本人が日記移動のたびにリロードされる点を指摘し、JP/EN切り替えと同様の動作を依頼。旧実装は横アニメーション後にlocation.assignしていた。JP/ENのfetch・DOMParser・pushStateによる差し替え方式を確認し、日記もfetchで日記mainだけを差し替え、ヘッダー・フッター・ページ自体を維持する方式へ修正。URL、title、canonical、OG/Xタグを同時更新する。日付一覧からの移動も部分更新し、popstateも同じ方式で処理する。既存言語切り替えのpopstateと競合しないようhistoryにdiarySwap=true/languageSwap=falseを設定する。

article.jsの既存反応UIをinitArticle(root)として再初期化・破棄できる形へ変更。破棄済みの日記への遅いAPI応答やTurnstile callbackが新しい画面へ混入しないようrootと破棄状態で分離する。Blogは従来どおり自動初期化。日記ごとの入力欄・返信先・開閉状態を保持し、戻ると未送信コメントを復元する。取得失敗時は元の日記を維持して再試行可能。本文・本番DBは変更しない。JS/CSS版20261102h。

tools/diary-navigation-check.mjsに同一windowの識別子を入れ、修正前のリロードによる消失を再現して失敗確認後に実装。修正後は矢印・キー・CDPタッチ・戻る/進むで識別子維持、選択日付のtitle/OG更新、日付別のいいね/コメント送信先、未送信文復元、旧APIの遅延応答遮断、503後の再試行、匿名Turnstile widgetの破棄/再作成、JSなしリンクを確認。全59試験・ビルド・構文確認成功。実ローカルAPIのtools/browser-check.mjsもBlogの公開・写真・いいね・匿名コメント・承認・返信・通知・解除まで成功（4204、publish-check DB、Turnstile表示のみfixture）。同試験に残っていた公開確認ダイアログ用の古いonce handlerが返信確認と二重反応して停止したため、その不要な1行だけ削除した。

現状はローカル修正済みで本番は0deae4cのまま。次は今回の部分更新修正の公開承認を得てmainへ反映し、本番で同一window維持と移動先の対応を確認する。

2026-11-03 JST、本人が「公開して」と承認。`00fe26a1b0f5fe7f5767fd47924d45d5e1cca71d` をmainへpushし、Pages deployment `49cc509b-3dd8-4d2b-9d59-cf844daad058` 成功。本番Edgeの390px/1280pxでwindowへ識別子を置き、矢印クリック・左右キー・戻る/進むの全操作後も識別子が維持され、ページ全体の再読込がないことを確認。移動先の日付、title/twitter:title、その日記の反応取得API200、Latest、横溢れなしも確認。画像 `.local/review/production-diary-partial-{390,1280}.png`、結果 `.local/review/production-diary-partial-check.json`。本番へのいいね・コメント等の書込は行っていない。今回の公開・検証まで完了。

## 現在の依頼（公開/非公開ボタンと日記の上余白、本番反映済み）

本人が公開済みBlog/日記を非公開にしたいと依頼し、主ボタンの公開を非公開へ切り替える案を指定。従来は「保存」が公開中の投稿を下書きへ戻していたが、この分かりにくい操作を変更。公開中は主ボタンが「非公開」（value=draft）、下書きでは「公開」（value=published）。「保存」（value=save）は現在のstatusを維持し、公開後の編集も保存で反映する。非公開時は記事/日記に応じた確認を出し、現在の入力も保存して非公開に戻す。本文・写真・音楽・元の公開日時は残り、再公開できる。バックエンドは既存のCAS付き更新APIを利用し、新しいAPIは追加していない。手順書PUBLISHING.mdも更新。

続いて本人が2026-11-03の日記の暗色スクリーンショットを提示しレイアウト崩れを報告。実ページの計測で写真なしにもmin-height400px/justify-content:flex-endが適用され、短い本文を下へ寄せていた。短文fixtureで余分な上余白244pxを再現後、写真なしに限りmin-height0/上詰めへ変更。写真ありの背景用レイアウトは維持。実際の日記内容に候補CSSを適用した暗色表示でも余分な上余白0を確認。画像 `.local/review/diary-layout-fixed-dark.png`、操作部 `.local/review/unpublish-toggle.png`。JS/CSS版20261103a。

tools/unpublish-browser-check.mjsでBlog/日記の非公開ボタン未存在を失敗確認後に実装し、実ローカルAPI（4205、publish-check DB）で公開状態を維持する保存、非公開キャンセル、非公開後の記事/反応API/写真404、本文・写真・音楽・公開日時維持、再読込後の内容維持と再公開200を確認。tools/diary-text-layout-check.mjsで390px/1280pxの短文上余白なし・本文幅・手動改行保持、写真付きの文字幅維持を確認。公開/更新試験と部分更新の全ブラウザー試験、全59試験・ビルド・構文確認成功。本番への投稿状態変更・pushはしていない。次は2変更の具体内容を提示して公開承認を得る。

2026-11-03 JST、本人が「公開して」と承認。`ab7b248bcdb368f324c429fc5e7a517e3eed43a0` をmainへpushし、Pages deployment `9dd91a2f-83d8-42a1-bcdd-31f2dd2813d3` 成功。本番admin.jsの公開状態に応じた非公開ラベルと保存状態維持の処理、管理画面未認証302を確認。本番日記の390px/1360pxで写真なしmin-height0・余分な上余白0・横溢れなしを確認。画像 `.local/review/production-unpublish-layout-{390,1360}.png`、結果 `.local/review/production-unpublish-layout-check.json`。本人の本番ログイン画面操作や本番投稿の非公開変更は行っていない。今回の修正は公開・配信検証まで完了。

## 現在の修正（管理画面の認証切れからの復旧、公開承認待ち）

2026-11-04、本人が保存のFailed to fetchと、プレビューの読込後に閉じる症状を報告。Chrome連携で本人の管理タブを読み取り、本人がプレビューを押した時の通信をCDPで観測。POST `/api/admin/preview` がCloudflare AccessログインURLへ転送された後にERR_ABORTEDとなることを確認し、認証切れと特定した。編集内容の変更、保存・公開、画面再読込は行っていない。本人には編集中タブを残し、別タブで `/admin/` を開いてログイン後、元の画面で操作を再試行する方法を案内。通信観測は終了済み。非公開本文は検証fixtureや状態資料へ転載していない。

修正版は管理APIの書込前にsessionを更新して管理者認証とCSRFを確認し、認証切れは明示メッセージと別タブの「ログインし直す」リンクを表示する。入力・選択中の投稿を維持し、ログイン後は元の画面を再読込せず再試行できる。一般の通信障害は別のメッセージとし、認証切れと誤判定しない。Accessの保護・期限・認可を変更せず、操作の自動再送もしない。admin.jsからcommon.jsも版番号付きで読み込んで古いキャッシュを回避する。JS/CSS版20261104a。投稿APIや本番DBに変更はない。

tools/admin-auth-recovery-check.mjsで認証失効を再現し、修正前に復旧リンク未表示で失敗を確認。修正後は記事・日記で原稿保持、別タブログイン、更新済みCSRFを使った保存とプレビューの再試行成功、通常の通信障害での入力保持と再試行を確認。全59試験、ビルド・構文確認、実ローカルAPIで公開/非公開/再公開/写真保護、日記の部分更新ブラウザー回帰が成功。ローカルAPI試験は4205・publish-check DB。本番の非公開投稿は変更していない。確認画像はテスト原稿による `.local/review/admin-auth-expired.png`。2026-11-07 JST、本人が「両方反映していいよ」と承認し音楽サムネイル変更とともにmainへ公開済み（下記参照）。

## 現在の依頼（日記の音楽サムネイル、公開承認待ち）

2026-11-06、本人が日記の写真あり/なしのUI差を指摘し、写真なしのときは音楽のサムネイルを表示するよう依頼。実運用の音楽URLはYouTubeのため、YouTube（youtu.be、youtube.com/watch、music.youtube.com、/shorts/）から動画IDを取り出し、`https://i.ytimg.com/vi/{id}/hq720.jpg` を背景へ使う。描画時にURLから導出する方式で、DB・migration・保存APIの変更なし。動画IDが取れないURL（Spotify等）は従来どおり写真なし表示。プレビュー（保存済み・未保存どちらも）は共通のdiaryLeaf経由で自動的に同じ表示になる。

表示は写真日記と同じ presentation（has-photo: 白文字・黒幕・min-height）を再利用し、追加の `has-music-thumb` クラスで背景を #101010 にして、サムネイル取得失敗時も白文字が読める状態を維持。サムネイルimgは loading="lazy"・referrerpolicy="no-referrer"・alt=""。CSPのimg-srcへ `https://i.ytimg.com` を追加（script等は変更なし）。JS/CSS版20261106a。

新規試験2件（サムネイル表示・URL導出）を含む全61試験、ビルド、`node --check dist/_worker.js` 成功。tools/music-thumb-check.mjsでEdgeの390px/1280pxにて、サムネイルがleaf全体を覆うこと、白文字・黒幕の写真と同じ presentation、音楽なし・写真ありの従来表示の維持、横溢れなし、本番と同じimg-srcのCSPでサムネイルが読込违反なしに表示されることを確認。画像 `.local/review/music-thumb-{390,1280}.png`。
2026-11-07 JST、本人が音楽サムネイルと認証切れ復旧修正の「両方反映していいよ」と承認。`2030cde` と `adbbc30` をmainへpush（ab7b248からのfast-forward）。Pagesデプロイ後、本番 `/diary/2026-11-05/` で `diary-leaf has-photo has-music-thumb` とサムネイルimg（naturalWidth 1280）を確認。本番CSPのimg-srcへ `https://i.ytimg.com` 追加済み、Home/Blog 200、`/admin/` はAccessログインへの302、`admin.js?v=20261106a` 200。画像 `.local/review/production-music-thumb-390.png`。本番DB・投稿は変更していない。両変更の公開・検証まで完了。

## 現在の依頼（非公開日記の共有リンク、本番反映済み）

2026-11-09、本人が非公開の2025-11-03の日記を「リンクを共有した人だけが見られる」ようにするよう依頼。本番D1に `diary-2025-11-03`（draft、本文・音楽リンクあり、写真なし）があることを確認済み。仕様はBLOG_DYNAMIC.mdに追記済み。

- migration `0003_share.sql` でpostsへ `share_token` 列を追加（null可、値があるときだけ共有可）。
- Worker: `/diary/<日付>/?key=<トークン>` は、対象日記が非公開かつトークン一致（定数時間比較）のときだけ単票表示。移動・いいね・コメント・日記スクリプトは付けず、`<meta name="robots" content="noindex">` を出す。キーなし・誤キーは従来どおり404で存在を示さない。公開済み日記の表示は変更しない。
- 管理API: `POST/DELETE /api/admin/posts/<id>/share`。POSTは32バイトのbase64urlトークンを生成して保存（再作成で旧リンク無効化）、DELETEは無効化。非公開投稿のみ作成可、管理者認証・CSRF必須。updated_atは変更しない。
- 管理画面: 日記編集欄に「共有リンクを作成」→URL表示・コピー・「無効にする」。日付変更後もURLは自動追従。
- JS/CSS版番号を20261109aへ更新。`tools/preview.mjs` に0003の自動適用（バックアップ付き）を追加。
- 試験: 新規API試験5件を含む全66試験・ビルド・`node --check dist/_worker.js`・npm audit 0件が成功。`tools/diary-share-browser-check.mjs` でローカル実ブラウザー（4206・publish-check DB）の作成→キーなし404→共有URL閲覧・noindex・単票表示→無効化→404→再作成で別トークンまで確認。画像 `.local/review/diary-share-admin.png` と `diary-share-390.png`。検証用にLocalで確認用日記を1件作成したが、本番DB・投稿は変更していない。

未反映。次は、本番D1への0003適用とmainへのpushについて本人の承認を得る。承認後は本番で「キーなし404、管理画面でリンク作成、共有URL閲覧」を確認し、生成した共有URLを本人へ渡す。制限: 写真付き非公開日記の共有では `/media/` が公開済み写真のみ返すため、対象日記（写真なし）には影響しないが写真付きの共有には別途対応が必要。

2026-11-09 JST、本人が「いいよ」と承認。`5da9c6c` をmainへpushし、Pages deployment `211d692f-13b0-4755-b01f-e48b7d8d5c2c` が成功。migration 0003を本番D1へ適用後、管理APIを使わず `wrangler d1 execute` で `diary-2025-11-03` へトークンを設定した（トークンは `.local/share-token-2025-11-03.txt` に保存、Git対象外）。本番検証: キーなし・誤キー404、共有URL 200でnoindex・音楽リンク・単票表示を確認、`/diary/` 一覧に本文の語が出ないことを確認。管理画面の「共有リンクを作成」ボタンからも同じトークンのURLを確認・再発行できる。本番の共有URLは本人へ直接伝えた。写真付き非公開日記の共有は `/media/` の制限で別途対応が必要（上記のとおり）。本番反映・検証まで完了。

## 現在の依頼（共有UIの視認性改善、本番反映済み）

2026-11-09、本人が管理画面の共有ボタンを「わかりにくい」と指摘し、青系で目立たせるよう依頼。サイトのライトモードアクセント `#145fe8`（共通 `--accent`）を使い、共有部分を日付欄の下の独立パネルへ作り直した。薄い青の背景と枠、「限定共有」の小さなラベル、未作成時は青の縁取りピルボタン「共有リンクを作成」、作成後はURL・コピー・無効にするを同じパネル内に表示。ダークモードは共通アクセント（生成り色）へ自動追従。挙動・ID・APIは変更せず表示のみ。JS/CSS版番号20261109b。

全66試験・ビルド成功。ローカル実ブラウザーで作成前・作成済みのライトとダークを確認。画像 `.local/review/share-design-{create,active}-{light,dark}.png` と `diary-share-{create,admin}.png`。今回の変更はローカルのみ。次は表示候補を提示して公開承認を得てmainへ反映する。

2026-11-09 JST、本人が「公開して」と承認。`ff814a4` をmainへpushし、Pages deployment `d5993935-bd48-4261-a1a2-bb8ede2ccadc` が成功。本番で新CSS（`blog.css?v=20261109b`、#share-fields規則あり）と `admin.js?v=20261109b` の200、`/diary/` 200、既存の共有URL 200を確認。既存トークンは変更されず共有URLは引き続き有効。本番反映・検証まで完了。

## 現在の修正（日記の小見出しの色、本番反映済み）

2026-11-09、本人が日記の小見出しが黒くて見にくいと指摘し、ライトモードで白くするよう依頼（ダークモードは現状の白を維持）。原因は共通style.cssのh1〜h3への`color: var(--dark)`直接指定が、日記リーフ（写真・音楽サムネイル背景＋黒幕）の白文字の継承に勝つこと。blog-ui/blog.cssへ`.diary-leaf :is(h1〜h6) { color: inherit }`を追加し、リーフ内の見出しをリーフの文字色に従わせた。写真・サムネイルありは両テーマで白、写真なしは本文色。Blog記事本文の見出しは変更していない。CSS版番号20261109c。

テストとローカル検証は本人の指示（「テストとかしなくていいから早く公開して」）で省略し、今回の変更の確認なし公開を明示許可済み。`376f76e` をmainへpushし、本番`/diary/`が`blog.css?v=20261109c`を参照、配信CSSに追加規則あり、日記ページ200を確認。本番反映まで完了。実表示の見た目確認は本人側で行う。

## 現在の依頼（写真付き共有の対応、本番反映済み）

2026-11-09、本人が「画像も貼って共有できるように」と依頼し、続けて早期公開を指示。BLOG_DYNAMIC.mdに写真共有の仕様を追記のうえ実装。共有表示では写真の背景imgと本文中の `/media/<32桁>.<拡張子>` 画像へ `?key=<トークン>` を付与し、`/media/` は「写真が非公開投稿に使われており、キーがその投稿のトークンと一致」するときだけ写真を返す。キーなし・誤キーは管理者以外404のまま、公開済み投稿の写真は従来どおり。トークン無効化で写真も即時404になる。管理API・DB・UI・版番号は変更なし（CSS版は並行修正の20261109cを維持）。

写真取得の新規試験1件を含む全67試験・ビルド成功。`tools/diary-share-browser-check.mjs` に写真添付→保存→共有表示で背景imgが?key=付きで読めることを確認する工程を追加し成功。画像 `.local/review/diary-share-photo-390.png`。本番の対象日記に写真はなく、本番DB内容は変更していない。

## 現在の依頼（本文中の写真、公開承認待ち）

2026-11-17、本人が「WebsiteのBlogに載せる写真で、画像ファイルを文中に差し込めるように」と依頼し、「現在のヘッダーにする機構はそのままでいい」と指定。登録写真（`posts.photo`）の選択・表示・共有カードの優先順位は変更せず、本文とは別に本文用の写真入力を追加した。

- 管理画面の本文欄の下に「＋ 本文に写真を追加」を置き、複数枚をまとめて選べる。アップロードは既存の `POST /api/admin/photos`（JPEG・PNG・WebP、5MBまで、形式検証、ランダム名でR2保存）を再利用し、成功した写真を本文のカーソル位置へ `![ファイル名由来の代替テキスト](/media/<キー>)` として前後の空行付きで挿入する。挿入後はカーソルを画像記法の直後へ戻す。
- 挿入位置は本文欄の選択範囲を input / keyup / mouseup / touchend / select / blur で保持する。`setBusy` は本文欄を無効化するため、再有効化してから選択範囲を復元して挿入する。
- `/media/<キー>` の公開判定を「公開済み投稿がヘッダー写真として使う」から「公開済み投稿がヘッダー写真または本文中で参照する」へ拡張した。下書き本文だけの参照では管理者以外404、非公開日記は共有トークンが一致するときだけ返す（2026-11-09の共有写真対応と同じ規則）。
- CSSは本文の写真を従来どおり本文幅・高さ38rem以内・中央寄せで表示する。JS/CSS版番号を20261117aへ更新し、`common.js` の版番号は変更していない。
- 試験は管理画面マークアップ・本文写真の描画・危険なURLの拒否（`tests/body-photo.test.mjs`）と、公開判定・共有トークン経由の取得（`tests/blog-security.test.mjs`）を追加。全72試験、`npm run build`、`node --check dist/_worker.js` が成功。
- `tools/body-photo-browser-check.mjs` を追加。隔離DB（4207、publish-check）の実ブラウザーで、本文中のカーソル位置への挿入、登録写真の従来操作、保存、一覧から開き直し、公開、公開記事の `<img>` と `/media/` の200（image/png）まで確認し、404はfaviconのみ、JSエラーなし。画像は `.local/review/body-photo-admin-{1280,390}.png`。

ローカルのみで、push・本番デプロイは未実施。本番 `/admin/` はAccessのログインHTMLを返し、`admin.js?v=20261109b` の旧版を配信しているため今回の変更は本番に存在しない。作業中に本人から「Blogの編集ができなくなった」と報告があったが、本人の指示で原因究明は保留。隔離環境の管理画面では新規作成・保存・開き直し・公開が正常に動作した。次は変更内容と画像を提示し、push・本番反映の承認を得る。

2026-11-17 JST、本人が「公開しちゃって」と承認。`3de8e99` をmainへpush（`3a34904..3de8e99`）。本番で `admin.js?v=20261117a` が16,905 bytesで `insertImage` と `bodySelection` を含み、`blog.css?v=20261117a` に `.body-photo-editor` があることを確認。`/blog/` と既存公開記事 `/blog/post-20261102-505bc8/` は200で新CSS/JS版を参照し、既存の登録写真 `/media/eab83396…png` も200（image/png、23,440 bytes）のまま。`/admin/` と `/api/admin/posts` は従来どおりAccessのログインHTMLで、未認証では管理機能を返さない。GitHub APIではPagesのdeployment IDを取得できなかったため記録しない。本番の投稿・DBは変更しておらず、本文写真の実投稿は本人が管理画面から行う。

## 現在の依頼（日記公開時のX共有タブ、公開承認待ち）

2026-11-17、本人が「日記を投稿したら勝手にツイッターに投稿するようにならない？ Twitter APIは使わず、現在の共有ボタンと同じ挙動で別タブにフォーマットされた状態で表示するように」と依頼。Twitter APIは使わず、管理画面の「Xで共有 ↗」と同じ `https://twitter.com/intent/tweet?text=…&url=…` を別タブで開くだけにした。

- 管理画面の送信処理で、日記を公開する場合（下書き→公開）に限り、公開前に `window.open(共有URL, "_blank")` を実行する。公開後に遷移させるとポップアップ遮断されるため、公開前に最終URLで開く。
- 共有URLは既存の公開ページと同じ形式: text に「YYYY-MM-DDの日記」、url に `https://yamachikaseiya.com/diary/YYYY-MM-DD/`。投稿の可否・文面の編集はX側で行う。
- 記事の公開、保存、非公開では開かない。公開に失敗した場合はタブを閉じる。
- JS版番号を 20261117b へ更新（CSS版番号も同じ）。
- ローカル検証: 日記を新規作成→公開で、別タブが `https://twitter.com/intent/tweet?text=2099-11-07の日記&url=https://yamachikaseiya.com/diary/2099-11-07/` を開くことを確認（opened url を記録）。JSエラーなし。テスト環境ではtwitter.comがHTTPエラーを返すが、これは環境側の制限で本番ブラウザでは共有ボタンと同じ挙動。
- 本番・投稿DBは変更していない。次は内容を提示し、push・本番反映の承認を得る。

2026-11-17 JST、本人が「公開して」と承認。`1a17c6b` をmainへpush（`809b1aa..1a17c6b`）。本番で `admin.js?v=20261117b` が17,931 bytesで `publishingDiary` と `twitter.com/intent/tweet` を含むことを確認。`/blog/` と既存公開記事は200で新CSS版 `20261117b` を参照。本番の投稿・DBは変更しておらず、実際の日記公開時のX共有タブは本人が管理画面から確認する。

## 現在の依頼（管理画面の一覧スクロール、公開承認待ち）

2026-11-17、本人が「公開・下書きの数が増えれば増えるほど管理画面が下へ伸びていくのが嫌なのでスクロールするようにしてほしい」と依頼。記事・日記一覧（`#posts`）だけを縦スクロールさせ、ヘッダーと「＋ 新しく書く」は固定する。

- デスクトップ: `.writing-sidebar #posts` に `max-height: calc(100vh - 13rem)` と `overflow-y: auto`、細いスクロールバー。モバイルは従来の横スクロールを維持。
- CSS版番号を 20261117c へ更新。JSは変更なし。
- ローカル検証: 隔離DBに30件の下書きを作成し、一覧の scrollHeight 3,607px を clientHeight 512px 枠内に収めてスクロールすることを確認。JSエラーなし。スクリーンショット `.local/review/admin-scroll-check.png`。
- 本番・投稿DBは変更していない。次は内容を提示し、push・本番反映の承認を得る。

2026-11-17 JST、本人が「いいよ」と承認。`e37725b` をmainへpush（`c7c209c..e37725b`）。本番で `blog-ui/blog.css?v=20261117c` が22,805 bytesで `writing-sidebar #posts` のスクロール規則を含むことを確認。`/blog/` は200で新CSS版を参照。本番の投稿・DBは変更しておらず、実際の多数投稿時のスクロールは本人が管理画面で確認する。

## 現在の依頼（日記共有カードの画像除外、公開承認待ち）

2026-11-17、本人が「日記に画像を挿入したときに共有したときのカードがその画像にならないようにしてほしい」と依頼。日記の共有カード（OGP/Xカード）の画像選択で、本文中の写真を候補にしないようにした。登録写真があればそれを使い、なければ日記専用OG画像を使う。記事の共有カードは従来どおり本文中のサイト内画像も候補にする。

- `worker/pages.mjs` の `shareMetadata()` で、`post.kind === "diary"` のときは本文の image トークンを無視する。
- `tests/sharing.test.mjs` の日記の期待値を更新（本文画像があっても日記専用OG画像）。
- ローカル検証: `npm test` 72試験すべて成功。本番・投稿DBは変更していない。次は内容を提示し、push・本番反映の承認を得る。

2026-11-17 JST、本人が「公開」と承認。`b2a99db` をmainへpush（`0bf6614..b2a99db`）。本番で `/diary/2026-11-02/` の og:image / twitter:image が `https://yamachikaseiya.com/images/diary-og-card.png` であることを確認。本番の投稿・DBは変更しておらず、本文写真を挿入した日記の共有カードも本文画像を使わない。

## 現在の依頼（LaTeX のインライン描画、本番反映済み）

2026-11-26、本人が「BlogでLaTeX表記が使えるようにしてほしい。というか、`\` から始めたらLaTeXだと判定して組版してほしい」と依頼。判定単位は本人の選択で「コマンド単位でインライン」、作業範囲は「実装から本番公開まで」の事前承認を得た。

- KaTeX 0.19.1 を依存へ追加。`worker/pages.mjs` に markdown-it のインラインルール `latex_math` を追加し、`\` と英字のコマンド名で始まる範囲を数式として描画する。日本語・改行・Markdown 記号（`$`, `*`, `<`, `>`, `[`, `]`, `!`, `&`, `#`）で打ち切るため日本語の文中に混ぜても安全で、`\*` などの既存エスケープは維持する。
- `trust: false`, `strict: "ignore"`, `throwOnError: false` で描画し、`\href{javascript:...}` のような危険な入力は有効化しない。MathML も出力する。
- `tools/build.mjs` が `node_modules/katex/dist` のCSSとフォント（woff/woff2）を `dist/blog-ui/katex/` へコピー。CSPの `font-src` は追加せず `default-src 'self'` のまま（同一オリジン）。
- CSS版番号を20261126aへ更新。管理画面の本文欄placeholderに `\alpha で数式` を追記。
- 新規試験2件を含む全74試験、`npm run check:worker`、npm audit 0件が成功。`tools/latex-browser-check.mjs` で隔離DB（4207、publish-check）の実ブラウザーにより、保存→プレビュー→公開で `\alpha + \beta` / `\frac{1}{2}` / `\sqrt{x^2}` が描画され、日本語と `\*` エスケープが残り、KaTeX CSS 200・フォント適用・390px/1280px で横溢れなし・公開ページとプレビューの本文HTMLが一致することを確認。画像 `.local/review/latex-{desktop,mobile}.png`。

2026-11-26 JST、本人の事前承認に従い `1d3049f` をmainへpush（`5f0f380..1d3049f`）。Pages自動デプロイ後、本番 `/blog/` が `blog.css?v=20261126a` と `katex.min.css?v=20261126a` を参照し、CSS（24,793 bytes）とフォント（KaTeX_Main-Regular.woff2、26,272 bytes、font/woff2）が200で配信されることを確認。`/blog/`、`/diary/`、既存公開記事は200でCSPは変更なし（`font-src` 追加不要）。本番の投稿・DBは変更しておらず、実際の数式入り記事は本人が管理画面から投稿する。公開・検証まで完了。

## 現在の修正（数式の下付き・上付きのズレ、本番反映済み）

2026-11-26、本人が添付画像で下付き文字のズレを指摘。原因は2点。`page()` がテンプレートのインライン style を消す処理を差し込んだ本文にも適用し KaTeX の位置指定（`style="top:-3.063em"` など）を削除していたことと、CSP の `style-src 'self'` が残った style 属性をブラウザでブロックしていたこと。本人の選択で CSP は `style-src-attr 'unsafe-inline'` のみ追加し、`style-src 'self'` と外部CSSは維持した（KaTeX の見た目を維持）。style 除去はテンプレート側・本文差し込み前へ移動。

新規試験2件（KaTeX の style 保持、CSP の範囲）を含む全76試験・ビルド成功。2026-11-26 JST、`2a76c21` をmainへpush。本番でCSP違反コンソールが消え、KaTeX の `top` 指定がブラウザで有効になることを確認。本番の投稿・DBは変更していない。

## 現在の依頼（note埋め込みとBlogの限定共有、公開前）

2026-11-26、本人が「記事の埋め込みを溶かしたい。Noteの埋め込み用のあれを持ってきてもだめ」と依頼し、`<iframe class="note-embed" src="https://note.com/embed/notes/n87f9ce040450" style="..." height="400"></iframe>` と `<script async src="https://note.com/scripts/embed.js">` の貼り付け例を示した。続けて「日記の方についてる限定共有機能をBlogにもつけてほしい」と依頼。本人の選択は、iframeは貼ったものをそのまま有効化、Blog共有は日記と同じ仕様、作業範囲は実装から本番公開まで。

- `worker/pages.mjs` の本文描画を `markdownBody()` に集約。noteiframeは `https://note.com/embed/notes/<ID>` のときだけクリーンなiframeへ復元し、`height` は120〜2000pxの整数だけ採用（既定400）。`<script src="https://note.com/scripts/embed.js">` は本文から削除し、他のiframe・属性・HTMLは従来どおりエスケープする。記事・日記のプレビューと公開、共有カードの説明文で同じ処理を使う。
- CSPの `frame-src` に `https://note.com` を追加。CSS版を20261126b、JS版を20261126bへ更新し、`.article-body/.diary-words iframe.note-embed` を幅 `min(494px, 100%)`・中央寄せ・枠なしで表示。管理画面の本文placeholderにもnoteのiframeを追記。
- Blogの下書きは `/blog/<slug>/?key=<トークン>` で共有可能にした。日記と同じくnoindex、単票表示、反応・コメント・日記リンク・記事スクリプトなし、写真と本文画像はキー付き、誤キー404、再作成で旧リンク無効化、公開記事には作成不可。管理画面の共有欄を記事・日記共通で表示し、URLをkindに応じて生成する。共有カードの画像にもキーを付けるよう `shareMetadata()` を拡張し、日記側にも適用。
- 新規試験8件を含む全84試験、`npm run check:worker`、npm audit 0件が成功。`tools/note-share-browser-check.mjs` を追加し、隔離DB（4207、publish-check）の実ブラウザーで、保存→プレビューのnoteiframe描画・helper script未読込・CSP違反なし・390px横溢れなし→管理画面で共有リンク作成→別コンテキストで共有ページ表示（noindex、反応なし、iframeあり）→無効化で404まで確認。画像 `.local/review/note-share-{preview-desktop,preview-mobile,admin,public}.png`。
2026-11-26 JST、本人の事前承認に従い `86f9725` をmainへpush（`2f4036a..86f9725`）。Pages自動デプロイ後、本番 `/blog/` が `blog.css?v=20261126b` を参照し、配信CSS（23,106 bytes）に `iframe.note-embed` 規則があることを確認。CSPは `frame-src` に `https://note.com` を含み、`style-src-attr 'unsafe-inline'` も維持。`admin.js?v=20261126b` は200（18,018 bytes、Blog用共有URL生成コード入り）、`/blog/`、`/diary/`、既存公開記事は200。本番の投稿・DBは変更しておらず、実際のnote埋め込み入り記事や共有リンクは本人が管理画面から作成する。公開・検証まで完了。

## 現在の依頼（数式下の余白とnote前後の改行、公開前）

2026-11-26、本人が「LaTeXで表記したら下側が空いちゃう」「Noteの埋め込みしたあとの場所も大幅に改行がなされている」と依頼。余白の箇所は本人の選択で「文章中で数式の行の下」。

- 計測すると数式行の段落高さは通常文と同じで、下余白は約5〜6px。KaTeXのボックスが行内で上寄りに配置されるため、`vertical-align: -0.1em` を `:is(.article-body, .diary-words) .katex` に追加して下の隙間を約1px詰めた。
- note iframe が `<p>` で包まれ、段落 margin（1.8rem）と iframe 自身の margin（上下1.5rem/2rem）が重なって前後に約50〜60px空いていた。単独行のiframeは `markdownBody()` で `<div class="note-embed-frame">` に包み、iframeのmarginを0、直前段落のmargin-bottomを0.75rem、frameのmargin-bottomを1.25remに変更。文章中のiframeは従来どおり`<p>`内に置く。
- CSS版・JS版を20261126cへ更新。全84試験、`npm run check:worker`、npm audit 0件が成功。隔離DB（4207）の実ブラウザーで、数式入り文章＋note iframe＋後続文章のプレビューにて、iframe前後の余白が前後とも16pxに収まること、390px/1280pxで横溢れなし、CSP違反なしを確認。画像 `.local/review/spacing-preview-{1280,390}.png`。
2026-11-26 JST、本人が隔離プレビューを確認して「いいね。これで公開しちゃって」と承認。`0b731a1` をmainへpush（`47353aa..0b731a1`）。Pages自動デプロイ後、本番 `/blog/` が `blog.css?v=20261126c` を参照し、配信CSS（23,322 bytes）に `note-embed-frame` と `vertical-align:-.1em` があることを確認。CSPは `frame-src ... https://note.com` と `style-src-attr 'unsafe-inline'` を維持。`admin.js?v=20261126c` は200（18,018 bytes）、`/blog/`、`/diary/`、既存公開記事は200。本番の投稿・DBは変更していない。公開・検証まで完了。

## 現在の依頼（余白を本来の半分へ、公開前）

2026-11-26、本人が「余白がおそらく本来の倍ある」「ローカル環境の状態のほうがマシ」と指摘。調査の結果、ローカルの検証スクリプトが `note.com` を `route.fulfill()` で差し替えていたため、管理画面プレビュー（`window.open()` + `document.write()`）で CSS が 1 枚も読まれず、ブラウザ既定の 16px 余白に見えていたことが判明。本番とローカルの配信ソース自体は一致（Pages デプロイ `b347236`／コード本体 `0b731a1`、配信 CSS と `dist/blog-ui/blog.css` が空白を除き一致）。

- `.article-body p` の `margin-bottom` を `1.8rem`（28.8px）から `1rem`（16px）へ変更。日記 `.diary-words p + p` は既に `1em` のため変更なし。
- `.note-embed-frame` の `margin-bottom` を `1.25rem`（20px）から `1rem`（16px）へ変更。直前段落の `0.75rem`（12px）、iframe の `margin: 0`、`.katex` の `vertical-align: -0.1em` は維持。
- CSS版・JS版を `20261126d` へ更新。全84試験、`npm run check:worker` が成功。ルート差し替えを外した隔離プレビュー（4196）の実ブラウザーで、段落 margin 16px、note 前 12px／後 16px、数式下 3.9px、390px/1280px で横溢れなしを確認。
2026-11-26 JST、本人が「公開していい」と承認。`ffb66c7` をmainへpush（`b347236..ffb66c7`）。Pages自動デプロイ（Production／`ffb66c7`）後、本番 `/blog/` が `blog.css?v=20261126d` を参照し、配信CSS（23,311 bytes）と `dist/blog-ui/blog.css` が空白を除き一致、`margin-bottom: 1rem`／`margin: 0 auto 1rem`／`vertical-align: -0.1em` を確認。`/blog/`、`/diary/`、既存公開記事は200。本番の投稿・DBは変更していない。公開・検証まで完了。

## 現在の依頼（行間を1.6へ、公開完了）

2026-11-26、本人が「だめだね。なんでだと思う？」と指摘。調査の結果、空きの主因は段落 margin ではなく `.article-body` の `line-height: 2.1`（16px × 2.1 = 33.6px/行）だった。ローカルで「マシ」に見えていたのは検証スクリプトの `route.fulfill()` で CSS が 1 枚も読まれず、line-height がブラウザ既定（normal）になっていたため。本人の選択で Blog・日記の両方を 1.6 に変更。

- `.article-body` の `line-height` を `2.1` → `1.6`（25.6px/行）、`.diary-words` を `2.15` → `1.6`（24.32px/行）に変更。
- CSS版・JS版を `20261126e` へ更新。全84試験、`npm run check:worker` が成功。隔離プレビュー（4196）の実ブラウザーで Blog 25.6px／日記 24.32px、390px/1280px で横溢れなしを確認。
- 2026-11-26 JST、本人が「公開していい」と承認。`ec82bd8` をmainへpush（`1ca834e..ec82bd8`）。Pages自動デプロイ（Production／`ec82bd8`）後、本番 `/blog/` が `blog.css?v=20261126e` を参照し、配信CSS（23,311 bytes）と `dist/blog-ui/blog.css` が空白を除き一致、`.article-body` と `.diary-words` の両方で `line-height:1.6` を確認。`/blog/`、`/diary/`、既存公開記事は200。本番の投稿・DBは変更していない。公開・検証まで完了。

## 現在の依頼（数式の上下余白とnoteカード下の空白、公開完了）

2026-11-26、本人が数式の行の下に残る空白と、noteカードの下に「カードと同じくらいの大きさの空白」ができることを指摘。実測で原因を特定した。

- note: 埋め込みカードの実寸は幅494pxで197px、390px/360pxで176px。iframeの `height` は400px固定だったため、カード下に約203pxの空白が残っていた。`markdownBody()` で要求高さを `Math.min(requested, 200)` に制限し、`height="200"` / `style="height:200px"` にそろえた（属性の許可範囲120〜2000は維持）。
- 数式: 数式を含む段落だけ `line-height: 1.6`、`margin-bottom: 0` にし、インライン数式（`p > .katex`）を `display: inline-block` + `margin-top: 0.1em` にして上下の余白をそろえた。表示数式（`.katex-display`）には適用しない。
- 行間は本人が「これいいね」と承認した `.article-body` 2.1 / `.diary-words` 2.15、段落 margin 1.8rem、`.note-embed-frame` の `margin: 0 auto 1.25rem` を維持。
- CSS版・JS版を `20261126m` へ更新。全84試験、`npm run check:worker` が成功。隔離プレビュー（4196）の実ブラウザーで、note iframe 200px／カード197px、数式の上下間隔がほぼ均等、390px/1280pxで横溢れなしを確認。
- 2026-11-26 JST、本人が「いいです！！！ 公開してください！！！」と承認。`06c44c6` をmainへpush（`707ec80..06c44c6`）。Pages自動デプロイ（Production／`06c44c6`、デプロイID `590a3aa6-b8a4-4cac-90f0-45ac61e53d06`）後、本番 `/blog/` が `blog.css?v=20261126m` を参照し、配信CSSと `dist/blog-ui/blog.css` が空白を除き一致。`.article-body` の `line-height: 2.1`、`p > .katex` の `display:inline-block`／`margin-top:0.1em`、`p:has(> .katex)` の `line-height:1.6`／`margin-bottom:0`、`.note-embed-frame` の `margin: 0 auto 1.25rem` を確認。`/blog/`、`/diary/`、既存公開記事、`/blog/privacy/` は200。本番の投稿・DBは変更していない。公開・検証まで完了。

## 現在の依頼（埋め込みコードの全面対応、公開前）

2026-12-09、本人が「BlogがNoteの埋め込みに対応してようが，Twitterの埋め込みには対応してないっぽい」旨を指摘し、続けて「埋め込みのヤツ全部対応できるようにして欲しい」と依頼。対応範囲は、貼り付けられる埋め込みコードと、URLだけを1行に置く形の両方。任意のHTML/スクリプトの無効化は従来どおり維持する。

- `worker/pages.mjs` の `markdownBody()` を汎用化した。note iframeに加え、X投稿埋め込み（blockquote＋widgets.js）、YouTube・Vimeo・Dailymotion・Spotify・SoundCloud・TikTok embed/v2 のiframe、Instagram・TikTok・CodePenの埋め込みコードを、許可したURL・ID・属性だけから再構築する。表示テーマ等の検証済みdata属性と高さは保持し、トラッキング用クエリや想定外の属性（onload等）は落とす。ローダースクリプトは各サービス1回だけ差し込む。
- URLだけの自動埋め込みに対応した。YouTube（watch・youtu.be・shorts・music）、X、Instagram、TikTok、Spotify、SoundCloud、CodePen、Vimeo、DailymotionのURLを単独行に置くと埋め込みになる。文中のURLは従来どおりテキスト/リンクのまま。
- CSP（`worker/index.mjs`）は各サービスのscript-src・frame-src・connect-src・img-srcとTikTok埋め込みCSSの `sf16-website-login.neutral.ttwstatic.com`（style-src）だけを追加した。TikTokとCodePenのローダーが読むチャンクのホスト（`sf16-website-login.neutral.ttwstatic.com`、`public.codepenassets.com`）も含む。`style-src` への `'unsafe-inline'` 追加はしていない。
- X埋め込みのあるページには `<meta name="twitter:widgets:csp" content="on">` を出す。widgets.jsのCSP検出用インラインstyle生成による違反を避けるため（実ブラウザーで違反の発生を確認してから追加）。
- CSSは `.embed-frame`（幅100%・下余白1.25rem）、動画系の `.video-embed-frame`（16:9）、X用 `.twitter-embed-frame`（最大550px）、blockquote等のフォールバック表示を追加。CSS/JS版番号を `20261209a` へ更新し、管理画面の本文placeholderにも対応を追記した。
- 日記の部分更新（fetch＋DOM差し替え）ではインラインのscriptは実行されないため、`blog-ui/diary.js` の `refreshEmbedWidgets()` で、差し替え後にXは `twttr.widgets.load(root)`、Instagramは `instgrm.Embeds.process()`、TikTok/CodePenはローダースクリプトの再読込を行う。
- 共有カードの説明文からは、埋め込みコードと対応サービスの単独行URLを除くよう `shareMetadata()` も更新した。

検証:
- 新規試験を含む全89試験と `npm run check:worker` が成功。Markdown試験に各サービスの貼り付けコード・単独行URL・悪性/なりすましURLの無効化、共有説明文の除外、CSP範囲の試験を追加した。
- `tools/embed-browser-check.mjs` を追加し、実ブラウザー（Edge）でX投稿とYouTube iframeがBlog記事と日記の部分更新後に描画されること、390px/1280pxで横溢れがないこと、CSP違反がないことを確認。画像 `.local/review/embed-blog-{1280,390}.png`、`.local/review/embed-diary-1280.png`。
- Instagramの実reel、TikTok、CodePenは一時検証（`.local/embed-providers-check.mjs`、Git対象外）で変換を確認した。Instagramはiframeまで描画、TikTokはplayer iframeまで生成されたが内容はこの環境で429（rate_limited）、CodePenはiframeまで生成されたがドキュメントは403で、この環境への応答が環境依存のため本番オリジンでの確認が残る。

2026-12-09 JST、本人が「公開して」と承認。埋め込み変更だけを `a346e4a` の上に載せた `ee36bdc` をmainへpush（`a346e4a..ee36bdc`）。作業ブランチにあったStrata管理パネルの未公開変更11件とmigration 0004はこの公開には含めていない。Pages自動デプロイ後、本番 `/blog/` が `blog.css?v=20261209a` を参照し、配信CSSに `.video-embed-frame` と `.twitter-embed-frame` があること、CSPに各サービスのscript/frame等のホストが含まれること、`/blog/`・`/diary/`・既存公開記事が200、`/admin/` がAccessログインへの302であることを確認。本番の投稿・DBは変更しておらず、実際の埋め込み入り記事は本人が管理画面から作成する。公開・検証まで完了。

## 現在の依頼（YouTubeエラー153の修正、公開前）

2026-12-09、本人が本番のYouTube埋め込みで「動画プレーヤーの設定エラー エラー153」の画面を提示。原因はサイト全体の `Referrer-Policy: no-referrer` でYouTubeプレーヤーが参照元を受け取れないことだった（ローカル検証fixtureは同ヘッダーを付けていなかったため再現しなかった）。

- 生成する全iframe（note、YouTube、Vimeo、Dailymotion、Spotify、SoundCloud、TikTok embed/v2）に `referrerpolicy="strict-origin-when-cross-origin"` を追加した。サイト全体の `no-referrer` は維持する。
- 試験に属性確認を追加し、`tools/embed-browser-check.mjs` のfixtureにも本番と同じ `Referrer-Policy: no-referrer` を付けて再検証した。YouTubeのサムネイルと再生ボタンが表示されエラー153が出ないこと、CSP違反なしを確認。画像 `.local/review/embed-blog-390.png`。
2026-12-09 JST、`f11ae1a` をmainへpush（`7b4b9cc..f11ae1a`）。Pages Production deployment `68f2771e-e50a-42b9-8518-89bb353c4713`（source `f11ae1a`）で配信されることを確認。本番の投稿・DBは変更していない。公開・検証まで完了。
